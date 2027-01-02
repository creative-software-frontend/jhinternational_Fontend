#!/usr/bin/env node
/**
 * Read-only Playwright visual & health audit for JH International.
 *
 * Captures Desktop (1440x900) + Mobile (390x844) full-page screenshots for
 * every static storefront route discovered from app/**\/page.tsx, plus live
 * dynamic links auto-discovered from rendered same-origin HTML, and runs four
 * isolated read-only Desktop smoke flows.
 *
 * Strictly read-only: no checkout/order/auth/contact/career form submissions,
 * no crawling of external origins, and no logging of cookies, tokens, .env*
 * contents, or personal data.
 */
import { chromium } from "@playwright/test"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import process from "node:process"

const DEFAULT_BASE_URL = "https://www.jhinternationalbd.com"
const REPORT_DIRNAME = "audit-report"
const SCREENSHOTS_DIRNAME = "screenshots"
const STATIC_ROUTES_GLOB = ["app/**/page.tsx", "app/page.tsx"]
const VIEW_ONLY_ROUTES = new Set([
  "/checkout",
  "/order-success",
  "/track-order",
  "/favorites",
  "/compare",
])
const EXCLUDED_PRINT_ROUTES = new Set([
  "/pc-builder/print",
  "/cc-builder/print",
])
const SENSITIVE_PARAM = /^(token|auth|authorization|key|apikey|api_key|secret|password|passwd|otp|session|sid|phone|email|mobile|code|coupon|cvv|card)$/i
const SLOW_RESPONSE_MS = 1500

function config() {
  const rawBaseUrl = process.env.AUDIT_BASE_URL || DEFAULT_BASE_URL
  let parsed
  try {
    parsed = new URL(rawBaseUrl)
  } catch {
    throw new Error(`Invalid AUDIT_BASE_URL: "${redactSensitive(rawBaseUrl)}"`)
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("AUDIT_BASE_URL must use http: or https:")
  }
  if (parsed.username || parsed.password) {
    throw new Error("AUDIT_BASE_URL must not contain credentials")
  }
  const baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "")

  const reportDir = path.resolve(process.cwd(), REPORT_DIRNAME)
  const rawConcurrency = Number(process.env.AUDIT_CONCURRENCY || "3")
  const auditConcurrency = Math.max(
    1,
    Math.min(6, Number.isFinite(rawConcurrency) ? Math.floor(rawConcurrency) : 3)
  )
  return {
    baseUrl,
    origin: parsed.origin,
    reportDir,
    screenshotsDir: path.join(reportDir, SCREENSHOTS_DIRNAME),
desktop: { width: 1440, height: 900 },
    mobile: { width: 390, height: 844 },
    settleMs: 800,
    postScrollSettleMs: 250,
    navigationTimeoutMs: 45_000,
    slowResponseMs: SLOW_RESPONSE_MS,
    scrollStepRatio: 0.8,
    maxScrollSteps: 20,
    auditConcurrency,
    mobile: { width: 390, height: 844 },
    settleMs: 1100,
    postScrollSettleMs: 450,
    navigationTimeoutMs: 45_000,
    slowResponseMs: SLOW_RESPONSE_MS,
    scrollStepRatio: 0.8,
    maxScrollSteps: 30,
    auditConcurrency,
    onlySmoke: process.env.AUDIT_ONLY_SMOKE === "1",
    skipSmoke: process.env.AUDIT_SKIP_SMOKE === "1",
    noFailExit: process.env.AUDIT_NO_FAIL_EXIT === "1",
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function redactSensitive(text) {
  return String(text ?? "")
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer [redacted]")
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[email]")
    .replace(/(\b(?:token|auth|key|secret|password|otp|session)\b\s*[:=]\s*)[^\s&,"';]+/gi, "$1[redacted]")
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[jwt]")
}

function safeUrl(rawUrl) {
  const text = String(rawUrl ?? "").trim()
  if (!text || text.startsWith("data:")) return text ? "[data URI]" : ""
  try {
    const url = new URL(text, "http://relative.local")
    if (url.username || url.password) url.username = url.password = "[redacted]"
    for (const key of Array.from(url.searchParams.keys())) {
      if (SENSITIVE_PARAM.test(key)) url.searchParams.set(key, "[redacted]")
    }
    const result = `${url.origin === "http://relative.local" ? "" : url.origin}${url.pathname}${url.search}${url.hash}`
    return redactSensitive(result).slice(0, 400)
  } catch {
    return redactSensitive(text).slice(0, 400)
  }
}

function truncate(text, max = 400) {
  const value = redactSensitive(text)
  return value.length > max ? `${value.slice(0, max)}…` : value
}

function slugifyRoute(pathname) {
  const clean = String(pathname).replace(/^\/+|\/+$/g, "")
  const slug = clean
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/g, "-")
    .replace(/\.{2,}/g, "-")
    .replace(/^\-+|\-+$/g, "")
    .replace(/\/+/g, "--")
  return slug || "root"
}

function screenshotPath(cfg, routePath, viewportName) {
  const fileName = `${slugifyRoute(routePath)}-${viewportName}.png`
  const fullPath = path.resolve(cfg.screenshotsDir, fileName)
  if (!fullPath.startsWith(`${cfg.screenshotsDir}${path.sep}`)) {
    throw new Error(`Unsafe screenshot path for route: ${routePath}`)
  }
  return { fullPath, relative: `${SCREENSHOTS_DIRNAME}/${fileName}` }
}

function sameOriginUrl(href, origin) {
  try {
    const url = new URL(href, origin)
    if (url.origin !== origin) return null
    if (url.protocol !== "http:" && url.protocol !== "https:") return null
    return url
  } catch {
    return null
  }
}

function discoverRoutes() {
  let files
  try {
    const output = execFileSync("git", ["ls-files", ...STATIC_ROUTES_GLOB], {
      encoding: "utf8",
    })
    files = output.split(/\r?\n/).filter(Boolean)
  } catch (error) {
    throw new Error(
      `Unable to discover routes via git ls-files: ${error?.message || error}`
    )
  }

  const routes = []
  const seen = new Set()
  for (const file of files) {
    if (!file.startsWith("app/") || !file.endsWith("/page.tsx")) continue
    let routePath = file.slice("app".length, -"/page.tsx".length)
    if (!routePath) routePath = "/"
    if (!routePath.startsWith("/")) routePath = `/${routePath}`
    // Dynamic route segments are covered via live link discovery instead.
    if (routePath.includes("[")) continue
    if (EXCLUDED_PRINT_ROUTES.has(routePath)) continue
    if (seen.has(routePath)) continue
    seen.add(routePath)
    routes.push({
      path: routePath,
      kind: VIEW_ONLY_ROUTES.has(routePath) ? "view-only" : "static",
      viewOnly: VIEW_ONLY_ROUTES.has(routePath),
    })
  }
  routes.sort((a, b) => a.path.localeCompare(b.path))
  return routes
}

function issue(severity, type, message, extra = {}) {
  return { severity, type, message: truncate(message), ...extra }
}

function worstStatus(statuses) {
  if (statuses.some((s) => s === "fail" || s === "failed")) return "failed"
  if (statuses.some((s) => s === "warn" || s === "warnings")) return "warnings"
  return "passed"
}

function attachListeners(page, cfg, options = {}) {
  const result = {
    issues: [],
    httpStatus: null,
    documentSeen: false,
    timings: { ttfbMs: null, domContentLoadedMs: null, totalMs: null },
    startedAt: Date.now(),
  }
  const requestStarts = new Map()
  const slowReported = new Set()
  const consoleSeen = new Set()

  page.on("request", (request) => {
    requestStarts.set(request, Date.now())
  })

  page.on("response", (response) => {
    const request = response.request()
    const started = requestStarts.get(request)
    requestStarts.delete(request)
    const url = safeUrl(request.url())
    const method = request.method()
    const status = response.status()
    const resourceType = request.resourceType()
    const durationMs = started === undefined ? null : Date.now() - started

    if (resourceType === "document" && request.isNavigationRequest()) {
      if (!result.documentSeen || status >= 400) {
        result.documentSeen = true
        result.httpStatus = status
        result.timings.ttfbMs =
          durationMs === null ? result.timings.ttfbMs : durationMs
      }
      if (status >= 400 && !(options.expect404 && status === 404)) {
        result.issues.push(
          issue("fail", "status", `Document ${method} returned HTTP ${status}`, {
            url,
            method,
            status,
            resourceType,
          })
        )
      }
    } else if (status >= 400) {
      const sameOrigin = sameOriginUrl(request.url(), cfg.origin) !== null
      result.issues.push(
        issue(
          sameOrigin ? "fail" : "warn",
          "network",
          `${method} ${status} (${resourceType}) ${durationMs ?? "?"}ms ${url}`,
          { url, method, status, resourceType }
        )
      )
    }

    if (
      durationMs !== null &&
      durationMs > cfg.slowResponseMs &&
      status < 400 &&
      (resourceType === "document" ||
        resourceType === "fetch" ||
        resourceType === "xhr")
    ) {
      const key = `${method} ${url}`
      if (!slowReported.has(key)) {
        slowReported.add(key)
        result.issues.push(
          issue("warn", "timing", `Slow ${resourceType} ${durationMs}ms: ${method} ${url}`, {
            url,
            method,
            status,
            resourceType,
            durationMs,
          })
        )
      }
    }
  })

  page.on("requestfailed", (request) => {
    requestStarts.delete(request)
    const errorText = String(request.failure()?.errorText || "unknown error")
    // Intentionally aborted prefetches / navigations are harmless noise.
    if (/ERR_ABORTED/i.test(errorText)) return
    const url = safeUrl(request.url())
    const sameOrigin = sameOriginUrl(request.url(), cfg.origin) !== null
    result.issues.push(
      issue(
        sameOrigin ? "fail" : "warn",
        "network",
        `requestfailed (${request.resourceType()}) ${errorText}: ${request.method()} ${url}`,
        {
          url,
          method: request.method(),
          status: null,
          resourceType: request.resourceType(),
          errorText: truncate(errorText, 160),
        }
      )
    )
  })

  page.on("console", (message) => {
    if (message.type() !== "error") return
    const text = truncate(message.text(), 600)
    const key = text
    if (consoleSeen.has(key)) return
    consoleSeen.add(key)
    const location = message.location()
    result.issues.push(
      issue("fail", "console", `console.error: ${text}`, {
        location: location?.url ? `${safeUrl(location.url)}:${location.lineNumber || 0}` : undefined,
      })
    )
  })

  page.on("pageerror", (error) => {
    result.issues.push(
      issue("fail", "pageerror", `Uncaught pageerror: ${error?.message || error}`)
    )
  })

  return result
}

async function readNavigationTimings(page) {
  try {
    return await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0]
      if (!nav) return { ttfbMs: null, domContentLoadedMs: null }
      return {
        ttfbMs: nav.responseStart >= 0 ? Math.round(nav.responseStart) : null,
        domContentLoadedMs:
          nav.domContentLoadedEventEnd >= 0
            ? Math.round(nav.domContentLoadedEventEnd)
            : null,
      }
    })
  } catch {
    return { ttfbMs: null, domContentLoadedMs: null }
  }
}

async function autoScroll(page, cfg) {
  const viewportHeight = page.viewportSize()?.height || cfg.mobile.height
  const stepPx = Math.max(
    250,
    Math.round(viewportHeight * cfg.scrollStepRatio)
  )
  let stagnant = 0
  let previousHeight = 0
  for (let step = 0; step < cfg.maxScrollSteps; step += 1) {
    const state = await page.evaluate((stepSize) => {
      window.scrollBy(0, stepSize)
      return {
        scrollY: window.scrollY,
        height: Math.max(
          document.documentElement.scrollHeight,
          document.body?.scrollHeight || 0
        ),
      }
    }, stepPx)
    await page.waitForTimeout(140)
    if (state.height <= previousHeight && state.scrollY + viewportHeight >= state.height) {
      stagnant += 1
      if (stagnant >= 2) break
    } else {
      stagnant = 0
    }
    previousHeight = state.height
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(200)
}

async function waitForPendingImages(page, timeoutMs = 5000) {
  const deadline = Date.now() + Math.max(0, timeoutMs)
  while (Date.now() < deadline) {
    const pending = await page.evaluate(() =>
      Array.from(document.images)
        .filter((img) => !img.complete)
        .map((img) => ({
          src: img.currentSrc || img.getAttribute("src") || "",
        }))
    )
    if (pending.length === 0) return
    const remaining = Math.max(0, deadline - Date.now())
    if (remaining === 0) return
    await page.evaluate((ms) => {
      const imgs = Array.from(document.images).filter((img) => !img.complete)
      if (imgs.length === 0) return
      return Promise.race([
        Promise.all(
          imgs.map(
            (img) =>
              new Promise((resolve) => {
                const done = () => resolve()
                img.addEventListener("load", done, { once: true })
                img.addEventListener("error", done, { once: true })
                // If it finished between the snapshot and listeners, resolve.
                if (img.complete) done()
              })
          )
        ),
        new Promise((resolve) => setTimeout(resolve, ms)),
      ])
    }, remaining)
    // Re-check on next loop iteration in case lazy images started later.
  }
}

function collectDomIssues(page) {
  return page.evaluate(() => {
    const allImages = Array.from(document.images)
    const broken = allImages.filter((img) => img.complete && img.naturalWidth === 0)
    const unloadedLazy = allImages.filter((img) => !img.complete).length
    const images = broken
      .map((img) => ({
        src: img.getAttribute("src") || img.currentSrc || "",
        alt: img.getAttribute("alt") || "",
      }))
      .slice(0, 10)
    const imageCount = broken.length

    const doc = document.documentElement
    const overflowPx = Math.max(0, Math.round(doc.scrollWidth - doc.clientWidth))
    const hasOverflow = doc.scrollWidth > doc.clientWidth + 1

    const seenLoaders = new Set()
    const stuckLoaders = Array.from(document.querySelectorAll('[role="status"]'))
      .filter((el) => {
        const label = `${el.textContent || ""} ${el.getAttribute("aria-label") || ""}`.toLowerCase()
        if (!label.includes("loading")) return false
        const style = window.getComputedStyle(el)
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          Number(style.opacity) === 0
        ) {
          return false
        }
        const rect = el.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0
      })
      .map((el) =>
        (el.textContent || el.getAttribute("aria-label") || "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 160)
      )
      .filter((text) => {
        if (!text || seenLoaders.has(text)) return false
        seenLoaders.add(text)
        return true
      })
      .slice(0, 3)

    return { images, imageCount, unloadedLazy, overflowPx, hasOverflow, stuckLoaders }
  })
}

async function auditViewport(browser, cfg, route, viewportName) {
  const context = await browser.newContext({
    viewport: cfg[viewportName],
    deviceScaleFactor: 1,
  })
  try {
    const page = await context.newPage()
    const state = attachListeners(page, cfg, {
      expect404: route.kind === "soft-404-probe",
    })
    const url = `${cfg.baseUrl}${route.path}`
    try {
      await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: cfg.navigationTimeoutMs,
      })
      await page.waitForTimeout(cfg.settleMs)
      await autoScroll(page, cfg)
      await waitForPendingImages(page, 2500)
      await page.waitForTimeout(cfg.postScrollSettleMs)

      const navTimings = await readNavigationTimings(page)
      if (navTimings.ttfbMs !== null) state.timings.ttfbMs = navTimings.ttfbMs
      state.timings.domContentLoadedMs = navTimings.domContentLoadedMs

      const dom = await collectDomIssues(page)
      for (const img of dom.images) {
        state.issues.push(
          issue("fail", "image", `Broken <img> src="${safeUrl(img.src)}" alt="${truncate(img.alt, 160)}"`, {
            src: safeUrl(img.src),
            alt: truncate(img.alt, 160),
          })
        )
      }
      if (dom.hasOverflow) {
        state.issues.push(
          issue("fail", "overflow", `Horizontal overflow by ${dom.overflowPx}px`, {
            overflowPx: dom.overflowPx,
          })
        )
      }
      for (const loader of dom.stuckLoaders) {
        state.issues.push(
          issue("fail", "loader", `Stuck loading indicator: "${truncate(loader, 160)}"`)
        )
      }

      if (route.kind === "soft-404-probe" && state.httpStatus === 404) {
        // Chromium logs a console.error for the expected 404 document itself.
        state.issues = state.issues.filter(
          (i) => !(i.type === "console" && /status of 404/i.test(i.message))
        )
      }
      if (route.kind === "soft-404-probe") {
        if (state.httpStatus === 200) {
          state.issues.push(
            issue(
              "warn",
              "soft-404",
              "Invalid product slug returned HTTP 200 instead of 404 (soft-404)"
            )
          )
        } else if (state.httpStatus !== 404) {
          state.issues.push(
            issue("warn", "status", `Invalid product probe returned HTTP ${state.httpStatus}`)
          )
        }
      }

      const { fullPath, relative } = screenshotPath(cfg, route.path, viewportName)
      await page.screenshot({
        path: fullPath,
        fullPage: true,
        animations: "disabled",
        timeout: cfg.navigationTimeoutMs,
      })
      state.timings.totalMs = Date.now() - state.startedAt
      return {
        status: worstStatus(state.issues.map((i) => i.severity)),
        httpStatus: state.httpStatus,
        screenshot: relative,
        timings: state.timings,
        brokenImages: dom.imageCount,
        overflowPx: dom.hasOverflow ? dom.overflowPx : 0,
        issues: state.issues,
      }
    } catch (error) {
      state.issues.push(
        issue("fail", "exception", `Audit failed: ${error?.message || error}`)
      )
      state.timings.totalMs = Date.now() - state.startedAt
      return {
        status: "failed",
        httpStatus: state.httpStatus,
        screenshot: null,
        timings: state.timings,
        brokenImages: 0,
        overflowPx: 0,
        issues: state.issues,
      }
    }
  } finally {
    await context.close().catch(() => undefined)
  }
}

async function discoverLiveLinks(browser, cfg) {
  const found = {
    "/product/": null,
    "/category/": null,
    "/brands/": null,
  }
  const context = await browser.newContext({ viewport: cfg.desktop })
  const collect = async (page) => {
    const hrefs = await page.$$eval("a[href]", (anchors) =>
      anchors.map((a) => a.getAttribute("href") || "")
    )
    for (const href of hrefs) {
      if (!href || href.startsWith("#")) continue
      const url = sameOriginUrl(href, cfg.origin)
      if (!url) continue
      const pathname = url.pathname
      if (pathname.includes("__audit-")) continue
      for (const prefix of Object.keys(found)) {
        if (found[prefix]) continue
        if (!pathname.startsWith(prefix)) continue
        const rest = pathname.slice(prefix.length)
        if (!rest || /\s/.test(rest)) continue
        if (prefix === "/product/" && rest.includes("/")) continue
        if (prefix === "/brands/" && rest.includes("/")) continue
        found[prefix] = pathname
      }
    }
  }
  try {
    const page = await context.newPage()
    for (const seed of ["/", "/category", "/brands"]) {
      if (Object.values(found).every(Boolean)) break
      try {
        await page.goto(`${cfg.baseUrl}${seed}`, {
          waitUntil: "domcontentloaded",
          timeout: cfg.navigationTimeoutMs,
        })
        await page.waitForTimeout(cfg.settleMs)
        await collect(page)
      } catch {
        // Discovery is best-effort; audited routes still report errors.
      }
    }
  } finally {
    await context.close().catch(() => undefined)
  }
  return found
}

async function settleSmokePage(page, cfg) {
  await page.waitForTimeout(cfg.settleMs)
  await autoScroll(page, cfg)
  await page.waitForTimeout(cfg.postScrollSettleMs)
}

async function hasStuckLoader(page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('[role="status"]')).some((el) => {
      const label = `${el.textContent || ""} ${el.getAttribute("aria-label") || ""}`.toLowerCase()
      if (!label.includes("loading")) return false
      const style = window.getComputedStyle(el)
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
        return false
      }
      const rect = el.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    })
  )
}

async function runSmokeFlow(browser, name, cfg, fn) {
  const context = await browser.newContext({
    viewport: cfg.desktop,
    deviceScaleFactor: 1,
  })
  const flow = {
    name,
    status: "passed",
    url: null,
    screenshot: null,
    notes: [],
    issues: [],
  }
  let state
  try {
    const page = await context.newPage()
    state = attachListeners(page, cfg)
    await fn(page, flow, state)
    if (hasHardFailures(state.issues)) {
      flow.status = "failed"
    } else if (state.issues.some((i) => i.severity === "warn")) {
      flow.status = "warnings"
    }
    flow.issues = state.issues
    flow.url = page.url() ? safeUrl(page.url()) : null
  } catch (error) {
    flow.status = "failed"
    flow.issues = [...(state?.issues || []), issue("fail", "exception", `Smoke flow crashed: ${error?.message || error}`)]
  } finally {
    await context.close().catch(() => undefined)
  }
  return flow
}

function hasHardFailures(issues) {
  return issues.some((i) => i.severity === "fail")
}

async function saveSmokeScreenshot(page, cfg, name, flow) {
  const fileName = `smoke-${slugifyRoute(name)}.png`
  const fullPath = path.resolve(cfg.screenshotsDir, fileName)
  if (!fullPath.startsWith(`${cfg.screenshotsDir}${path.sep}`)) {
    throw new Error(`Unsafe screenshot path for smoke flow: ${name}`)
  }
  await page.screenshot({
    path: fullPath,
    fullPage: true,
    animations: "disabled",
    timeout: cfg.navigationTimeoutMs,
  })
  flow.screenshot = `${SCREENSHOTS_DIRNAME}/${fileName}`
}

async function runSmokeFlows(browser, cfg, liveProductPath, liveCategoryPath) {
  const flows = []

  // 1. MegaMenu hover -> click a subcategory/brand link.
  flows.push(
    await runSmokeFlow(browser, "mega-menu-navigation", cfg, async (page, flow, state) => {
      await page.goto(`${cfg.baseUrl}/`, {
        waitUntil: "domcontentloaded",
        timeout: cfg.navigationTimeoutMs,
      })
      await page.waitForTimeout(cfg.settleMs)
      const navLinks = page.locator('header a[href^="/category"]')
      const count = Math.min(await navLinks.count(), 10)
      const beforeUrl = page.url()
      let clicked = false
      for (let i = 0; i < count; i += 1) {
        const navLink = navLinks.nth(i)
        await navLink.hover({ timeout: 3000 }).catch(() => undefined)
        await page.waitForTimeout(350)
        const submenu = page.locator('header div[class*="top-full"] a[href]:visible')
        const submenuCount = await submenu.count()
        for (let j = 0; j < submenuCount; j += 1) {
          const candidate = submenu.nth(j)
          const href = await candidate.getAttribute("href").catch(() => null)
          if (!href) continue
          const target = sameOriginUrl(href, cfg.origin)
          if (!target || target.pathname === new URL(beforeUrl).pathname) continue
          await candidate.click({ timeout: 5000 })
          clicked = true
          flow.notes.push(`Hovered nav and clicked ${safeUrl(href)}`)
          break
        }
        if (clicked) break
      }
      if (!clicked) {
        state.issues.push(issue("warn", "smoke", "No mega-menu subcategory/brand link was available to click"))
        flow.notes.push("No mega-menu submenu link found")
        return
      }
      await page.waitForTimeout(cfg.settleMs)
      await settleSmokePage(page, cfg)
      if (page.url() === beforeUrl) {
        state.issues.push(issue("fail", "smoke", "MegaMenu click did not change the URL"))
      }
      if (await hasStuckLoader(page)) {
        state.issues.push(issue("fail", "loader", "Stuck loading indicator after MegaMenu navigation"))
      }
      await saveSmokeScreenshot(page, cfg, flow.name, flow)
    })
  )

  // 2. Category page -> toggle first available filter checkbox.
  flows.push(
    await runSmokeFlow(browser, "category-filter", cfg, async (page, flow, state) => {
      const targetPath = liveCategoryPath || "/category"
      await page.goto(`${cfg.baseUrl}${targetPath}`, {
        waitUntil: "domcontentloaded",
        timeout: cfg.navigationTimeoutMs,
      })
      await settleSmokePage(page, cfg)
      const checkbox = page.locator('input[type="checkbox"]:visible').first()
      if ((await checkbox.count()) === 0) {
        state.issues.push(issue("warn", "smoke", `No visible filter checkbox found on ${targetPath}`))
        flow.notes.push("Filter checkbox not present")
        return
      }
      const beforeUrl = page.url()
      await checkbox.check({ timeout: 5000 }).catch(async () => {
        await checkbox.click({ timeout: 5000 })
      })
      await page.waitForTimeout(1000)
      await settleSmokePage(page, cfg)
      const changed = page.url() !== beforeUrl
      flow.notes.push(changed ? "URL updated after filter toggle" : "Grid settled in place after filter toggle")
      if (await hasStuckLoader(page)) {
        state.issues.push(issue("fail", "loader", "Stuck loading indicator after filter toggle"))
      }
      await saveSmokeScreenshot(page, cfg, flow.name, flow)
    })
  )

  // 3. Header search -> fill "laptop" and submit (read-only GET search).
  flows.push(
    await runSmokeFlow(browser, "header-search", cfg, async (page, flow, state) => {
      await page.goto(`${cfg.baseUrl}/`, {
        waitUntil: "domcontentloaded",
        timeout: cfg.navigationTimeoutMs,
      })
      await page.waitForTimeout(cfg.settleMs)
      const input = page.locator('form[role="search"] input[name="q"]:visible').first()
      if ((await input.count()) === 0) {
        state.issues.push(issue("fail", "smoke", "Header search input not found or not visible"))
        return
      }
      await input.fill("laptop")
      await input.press("Enter")
      await page.waitForURL(
        (url) => url.pathname === "/search" && url.searchParams.get("q") === "laptop",
        { timeout: cfg.navigationTimeoutMs }
      )
      await settleSmokePage(page, cfg)
      if (await hasStuckLoader(page)) {
        state.issues.push(issue("fail", "loader", "Stuck loading indicator on /search?q=laptop"))
      }
      flow.notes.push("Submitted read-only GET search for laptop")
      await saveSmokeScreenshot(page, cfg, flow.name, flow)
    })
  )

  // 4. Live product detail -> Add to Cart (no checkout / no backend writes).
  flows.push(
    await runSmokeFlow(browser, "product-add-to-cart", cfg, async (page, flow, state) => {
      if (!liveProductPath) {
        state.issues.push(issue("warn", "smoke", "No live product link discovered; skipped Add to Cart flow"))
        return
      }
      await page.goto(`${cfg.baseUrl}${liveProductPath}`, {
        waitUntil: "domcontentloaded",
        timeout: cfg.navigationTimeoutMs,
      })
      await settleSmokePage(page, cfg)
      const button = page.getByRole("button", { name: /add to cart/i }).first()
      if ((await button.count()) === 0 || !(await button.isEnabled().catch(() => false))) {
        state.issues.push(issue("warn", "smoke", "Add to Cart button unavailable or disabled; skipped"))
        return
      }
      await button.click({ timeout: 5000 })
      const cartDrawer = page.locator('[data-slot="sheet-content"]:visible').first()
      try {
        await cartDrawer.waitFor({ state: "visible", timeout: 6000 })
      } catch {
        state.issues.push(issue("fail", "smoke", "Cart drawer/sidebar did not open after Add to Cart"))
        return
      }
      await page.waitForTimeout(500)
      if (await hasStuckLoader(page)) {
        state.issues.push(issue("fail", "loader", "Stuck loading indicator in cart drawer"))
      }
      flow.notes.push("Added to local cart and opened cart drawer (no checkout)")
      await saveSmokeScreenshot(page, cfg, flow.name, flow)
    })
  )

  return flows
}

function renderHtmlReport(cfg, report) {
  const { summary, routes, smokeFlows } = report
  const kpis = [
    ["Routes audited", summary.routesAudited],
    ["Passed", summary.passed],
    ["Warnings", summary.warnings],
    ["Failed", summary.failed],
    ["Broken images", summary.brokenImages],
    ["Console errors", summary.consoleErrors],
    ["Smoke flows", `${summary.smokeFlows.passed}/${summary.smokeFlows.total}`],
  ]

  const issueList = (title, items) => {
    if (!items.length) return ""
    return `
        <details class="issues">
          <summary>${escapeHtml(title)} <span class="count">${items.length}</span></summary>
          <ul>
            ${items
              .map(
                (item) => `<li class="issue ${escapeHtml(item.severity)}">
              <span class="tag">${escapeHtml(item.severity.toUpperCase())}</span>
              <span class="tag">${escapeHtml(item.type)}</span>
              <span class="msg">${escapeHtml(item.message)}</span>
              ${item.method ? `<span class="meta">${escapeHtml(item.method)}</span>` : ""}
              ${item.status ? `<span class="meta">HTTP ${escapeHtml(item.status)}</span>` : ""}
              ${item.resourceType ? `<span class="meta">${escapeHtml(item.resourceType)}</span>` : ""}
              ${item.overflowPx ? `<span class="meta">+${escapeHtml(item.overflowPx)}px</span>` : ""}
              ${item.alt ? `<span class="meta">alt: ${escapeHtml(item.alt)}</span>` : ""}
            </li>`
              )
              .join("\n")}
          </ul>
        </details>`
  }

  const viewportPreview = (vp, result) => {
    const img = result?.screenshot
      ? `<button type="button" class="zoom" data-caption="${escapeHtml(`${vp} — ${result.screenshot}`)}">
           <img src="${escapeHtml(result.screenshot)}" alt="${escapeHtml(`${vp} screenshot`)}" loading="lazy" />
         </button>`
      : `<div class="missing">Screenshot unavailable</div>`
    const timings = result?.timings || {}
    return `<div class="shot">
      <div class="shot-head"><strong>${escapeHtml(vp)}</strong>
        <span class="badge ${escapeHtml(result?.status || "failed")}">${escapeHtml(result?.status || "failed")}</span>
        <span class="meta">${escapeHtml(result?.httpStatus ?? "—")}</span>
      </div>
      ${img}
      <div class="meta timings">TTFB ${escapeHtml(timings.ttfbMs ?? "—")}ms · DCL ${escapeHtml(timings.domContentLoadedMs ?? "—")}ms · total ${escapeHtml(timings.totalMs ?? "—")}ms</div>
    </div>`
  }

  const routeCards = routes
    .map((route) => {
      const allIssues = [
        ...(route.viewports.desktop?.issues || []).map((i) => ({ ...i, viewport: "Desktop" })),
        ...(route.viewports.mobile?.issues || []).map((i) => ({ ...i, viewport: "Mobile" })),
      ]
      const statusIssues = allIssues.filter((i) => i.type === "status" || i.type === "soft-404")
      const timingIssues = allIssues.filter((i) => i.type === "timing")
      const errorIssues = allIssues.filter((i) => i.type === "console" || i.type === "pageerror" || i.type === "exception")
      const networkIssues = allIssues.filter((i) => i.type === "network")
      const imageIssues = allIssues.filter((i) => i.type === "image")
      const overflowIssues = allIssues.filter((i) => i.type === "overflow")
      const otherIssues = allIssues.filter(
        (i) => !["status", "soft-404", "timing", "console", "pageerror", "exception", "network", "image", "overflow"].includes(i.type)
      )
      return `<article class="card" data-status="${escapeHtml(route.overall)}">
      <header class="card-head">
        <div>
          <h2>${escapeHtml(route.path)}</h2>
          <div class="meta">${escapeHtml(route.kind)}${route.viewOnly ? " · view-only, zero submissions" : ""}</div>
        </div>
        <span class="badge ${escapeHtml(route.overall)}">${escapeHtml(route.overall)}</span>
      </header>
      <div class="shots">
        ${viewportPreview("Desktop", route.viewports.desktop)}
        ${viewportPreview("Mobile", route.viewports.mobile)}
      </div>
      ${issueList("Status", statusIssues)}
      ${issueList("Timing", timingIssues)}
      ${issueList("Console & page errors", errorIssues)}
      ${issueList("Failed requests", networkIssues)}
      ${issueList("Broken images", imageIssues)}
      ${issueList("Horizontal overflow", overflowIssues)}
      ${issueList("Other issues", otherIssues)}
    </article>`
    })
    .join("\n")

  const smokeCards = smokeFlows
    .map(
      (flow) => `<article class="card smoke" data-status="${escapeHtml(flow.status)}">
      <header class="card-head">
        <div>
          <h2>${escapeHtml(flow.name)}</h2>
          <div class="meta">${escapeHtml(flow.notes.join(" · ") || "Read-only smoke flow")}</div>
        </div>
        <span class="badge ${escapeHtml(flow.status)}">${escapeHtml(flow.status)}</span>
      </header>
      ${flow.screenshot ? `<div class="shots"><div class="shot"><button type="button" class="zoom" data-caption="${escapeHtml(flow.name)}"><img src="${escapeHtml(flow.screenshot)}" alt="${escapeHtml(flow.name)}" loading="lazy" /></button></div></div>` : ""}
      ${issueList("Flow issues", flow.issues)}
    </article>`
    )
    .join("\n")

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Visual &amp; Health Audit — ${escapeHtml(cfg.baseUrl)}</title>
<style>
  :root { --bg:#f6f7f9; --panel:#fff; --text:#161a20; --muted:#5a6472; --border:#dce1e8; --ok:#137a42; --warn:#a35a00; --fail:#b42318; --accent:#2455b2; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#101318; --panel:#191e26; --text:#e8edf4; --muted:#9aa6b7; --border:#2d3541; --ok:#4ade80; --warn:#fbbf24; --fail:#f87171; --accent:#7aa7ff; }
  }
  * { box-sizing:border-box }
  body { margin:0; background:var(--bg); color:var(--text); font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif; }
  main { max-width:1500px; margin:0 auto; padding:24px 20px 64px; }
  h1 { margin:0 0 4px; font-size:24px; }
  h2 { margin:0; font-size:16px; word-break:break-all; }
  .meta { color:var(--muted); font-size:12px; }
  .kpis { display:flex; flex-wrap:wrap; gap:10px; margin:18px 0; }
  .kpi { background:var(--panel); border:1px solid var(--border); border-radius:10px; padding:10px 14px; min-width:120px; }
  .kpi strong { display:block; font-size:22px; }
  .kpi span { color:var(--muted); font-size:12px; }
  .filters { display:flex; gap:8px; flex-wrap:wrap; margin:16px 0 22px; }
  .filters button, .zoom { font:inherit; cursor:pointer; border:1px solid var(--border); background:var(--panel); color:var(--text); border-radius:8px; padding:7px 14px; }
  .filters button.active { background:var(--accent); color:#fff; border-color:var(--accent); }
  .card { background:var(--panel); border:1px solid var(--border); border-radius:12px; padding:16px; margin:0 0 18px; }
  .card-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:12px; }
  .badge { display:inline-block; padding:2px 9px; border-radius:999px; font-size:12px; font-weight:700; text-transform:uppercase; white-space:nowrap; }
  .badge.passed { background:color-mix(in srgb, var(--ok) 16%, transparent); color:var(--ok); }
  .badge.warnings { background:color-mix(in srgb, var(--warn) 16%, transparent); color:var(--warn); }
  .badge.failed { background:color-mix(in srgb, var(--fail) 16%, transparent); color:var(--fail); }
  .shots { display:grid; grid-template-columns:repeat(auto-fit,minmax(320px,1fr)); gap:14px; }
  .shot { min-width:0; }
  .shot-head { display:flex; align-items:center; gap:8px; margin-bottom:6px; }
  .zoom { display:block; width:100%; padding:0; overflow:hidden; border-radius:8px; background:var(--bg); }
  .zoom img { display:block; width:100%; max-height:520px; object-fit:contain; object-position:top; }
  .missing { padding:40px 12px; border:1px dashed var(--border); border-radius:8px; text-align:center; color:var(--muted); }
  .timings { margin-top:6px; }
  details.issues { margin-top:10px; border-top:1px solid var(--border); padding-top:8px; }
  details.issues summary { cursor:pointer; font-weight:600; }
  .count { color:var(--muted); font-weight:400; }
  ul { list-style:none; margin:8px 0 0; padding:0; display:grid; gap:6px; }
  .issue { display:flex; flex-wrap:wrap; align-items:baseline; gap:6px; font-size:12px; }
  .tag { border-radius:4px; padding:1px 6px; font-weight:700; font-size:10px; letter-spacing:.03em; }
  .issue.fail .tag:first-child { background:color-mix(in srgb, var(--fail) 16%, transparent); color:var(--fail); }
  .issue.warn .tag:first-child { background:color-mix(in srgb, var(--warn) 16%, transparent); color:var(--warn); }
  .tag:nth-child(2), .meta { color:var(--muted); }
  .msg { word-break:break-word; }
  .lightbox { position:fixed; inset:0; z-index:99; background:rgba(0,0,0,.85); display:none; padding:24px; overflow:auto; }
  .lightbox.open { display:block; }
  .lightbox img { display:block; margin:0 auto; max-width:96vw; height:auto; border-radius:6px; }
  .lightbox-bar { display:flex; justify-content:space-between; align-items:center; color:#fff; gap:12px; margin-bottom:12px; }
  .lightbox-bar button { font:inherit; cursor:pointer; padding:6px 14px; border-radius:8px; border:1px solid #666; background:#222; color:#fff; }
  .hidden { display:none !important; }
</style>
</head>
<body>
<main>
  <h1>Visual &amp; Health Audit</h1>
  <div class="meta">Target: ${escapeHtml(cfg.baseUrl)} · Generated: ${escapeHtml(report.generatedAt)} · Desktop ${cfg.desktop.width}×${cfg.desktop.height} / Mobile ${cfg.mobile.width}×${cfg.mobile.height}</div>
  <section class="kpis">
    ${kpis.map(([label, value]) => `<div class="kpi"><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></div>`).join("\n    ")}
  </section>
  <div class="filters">
    <button type="button" data-filter="all" class="active">All</button>
    <button type="button" data-filter="failed">Failed</button>
    <button type="button" data-filter="warnings">Warnings</button>
    <button type="button" data-filter="passed">Passed</button>
  </div>
  <section id="routes">${routeCards}</section>
  ${smokeFlows.length ? `<h1 style="margin-top:32px">Read-only Smoke Flows</h1><section id="smokes">${smokeCards}</section>` : ""}
</main>
<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Screenshot zoom">
  <div class="lightbox-bar"><span id="lightbox-caption"></span><button type="button" id="lightbox-close">Close</button></div>
  <img id="lightbox-img" alt="Full page screenshot" />
</div>
<script>
(function () {
  var buttons = document.querySelectorAll('.filters button');
  var cards = document.querySelectorAll('.card');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-filter');
      buttons.forEach(function (b) { b.classList.toggle('active', b === btn); });
      cards.forEach(function (card) {
        card.classList.toggle('hidden', filter !== 'all' && card.getAttribute('data-status') !== filter);
      });
    });
  });
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var caption = document.getElementById('lightbox-caption');
  document.querySelectorAll('.zoom').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var img = btn.querySelector('img');
      lightboxImg.src = img ? img.getAttribute('src') : '';
      lightboxImg.alt = img ? img.getAttribute('alt') : 'Screenshot';
      caption.textContent = btn.getAttribute('data-caption') || '';
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  });
  function close() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  }
  document.getElementById('lightbox-close').addEventListener('click', close);
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();
</script>
</body>
</html>
`
}

function pad(value, width) {
  const text = String(value)
  return text.length >= width ? text : text + " ".repeat(width - text.length)
}

function printTerminalSummary(cfg, report) {
  const s = report.summary
  console.log(`\nVisual & Health Audit — ${cfg.baseUrl}`)
  console.log(
    `Routes: ${s.routesAudited} | Passed: ${s.passed} | Warnings: ${s.warnings} | Failed: ${s.failed} | Broken images: ${s.brokenImages} | Console errors: ${s.consoleErrors} | Smoke flows: ${s.smokeFlows.passed}/${s.smokeFlows.total}`
  )
  console.log("")
  const rows = report.routes.map((r) => {
    const d = r.viewports.desktop
    const m = r.viewports.mobile
    return [
      r.path,
      r.overall,
      d?.status || "failed",
      m?.status || "failed",
      `${d?.httpStatus ?? "—"}/${m?.httpStatus ?? "—"}`,
      `${d?.brokenImages ?? 0}/${m?.brokenImages ?? 0}`,
      `${d?.overflowPx ?? 0}/${m?.overflowPx ?? 0}`,
      `${d?.timings.totalMs ?? "—"}/${m?.timings.totalMs ?? "—"}`,
    ]
  })
  const headers = ["ROUTE", "STATUS", "DESKTOP", "MOBILE", "HTTP D/M", "IMG D/M", "OVERFLOW D/M", "TOTAL ms D/M"]
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => r[i].length), 0)
  )
  console.log(`| ${headers.map((h, i) => pad(h, widths[i])).join(" | ")} |`)
  console.log(`| ${widths.map((w) => "-".repeat(w)).join(" | ")} |`)
  for (const row of rows) {
    console.log(`| ${row.map((v, i) => pad(v, widths[i])).join(" | ")} |`)
  }
  if (report.smokeFlows.length) {
    console.log("")
    console.log("Smoke flows:")
    for (const flow of report.smokeFlows) {
      console.log(`  ${pad(flow.status.toUpperCase(), 8)} ${flow.name}${flow.notes.length ? ` — ${truncate(flow.notes.join("; "), 120)}` : ""}`)
    }
  }
  console.log(`\nReport: ${path.join(cfg.reportDir, "index.html")}`)
  console.log(`JSON:   ${path.join(cfg.reportDir, "report.json")}`)
}

async function main() {
  const cfg = config()
  const staticRoutes = discoverRoutes()
  const routes = [...staticRoutes]

  let browser
  try {
    browser = await chromium.launch({ headless: true })
    const live = await discoverLiveLinks(browser, cfg)
    if (live["/product/"]) {
      routes.push({ path: live["/product/"], kind: "live-discovered", viewOnly: false })
    }
    if (live["/category/"]) {
      routes.push({ path: live["/category/"], kind: "live-discovered", viewOnly: false })
    }
    if (live["/brands/"]) {
      routes.push({ path: live["/brands/"], kind: "live-discovered", viewOnly: false })
    }
    routes.push({
      path: "/product/__audit-nonexistent-slug__",
      kind: "soft-404-probe",
      viewOnly: false,
    })

    fs.mkdirSync(cfg.screenshotsDir, { recursive: true })

    const smokeFlows = cfg.skipSmoke
      ? []
      : await runSmokeFlows(
          browser,
          cfg,
          live["/product/"],
          live["/category/"] || "/category"
        )

    const auditedRoutes = cfg.onlySmoke ? [] : routes
    const auditResults = Array(auditedRoutes.length).fill(null)
    let nextRouteIndex = 0
    const workerCount = Math.min(cfg.auditConcurrency, auditedRoutes.length || 1)
    const workers = Array.from({ length: workerCount }, async () => {
      while (nextRouteIndex < auditedRoutes.length) {
        const index = nextRouteIndex
        nextRouteIndex += 1
        const route = auditedRoutes[index]
        try {
          route.viewports = {
            desktop: await auditViewport(browser, cfg, route, "desktop"),
            mobile: await auditViewport(browser, cfg, route, "mobile"),
          }
        } catch (error) {
          route.viewports = {
            desktop: {
              status: "failed",
              httpStatus: null,
              screenshot: null,
              timings: { ttfbMs: null, domContentLoadedMs: null, totalMs: null },
              brokenImages: 0,
              overflowPx: 0,
              issues: [
                issue("fail", "exception", `Route audit crashed: ${error?.message || error}`),
              ],
            },
            mobile: {
              status: "failed",
              httpStatus: null,
              screenshot: null,
              timings: { ttfbMs: null, domContentLoadedMs: null, totalMs: null },
              brokenImages: 0,
              overflowPx: 0,
              issues: [
                issue("fail", "exception", `Route audit crashed: ${error?.message || error}`),
              ],
            },
          }
        }
        route.overall = worstStatus([
          route.viewports.desktop.status,
          route.viewports.mobile.status,
        ])
        auditResults[index] = route
      }
    })
    await Promise.all(workers)
    for (let i = 0; i < auditedRoutes.length; i += 1) {
      if (!auditResults[i]) {
        // Defensive: should not happen, but keep deterministic ordering.
        auditedRoutes[i].viewports = auditedRoutes[i].viewports || {
          desktop: {
            status: "failed",
            httpStatus: null,
            screenshot: null,
            timings: { ttfbMs: null, domContentLoadedMs: null, totalMs: null },
            brokenImages: 0,
            overflowPx: 0,
            issues: [issue("fail", "exception", "Route audit did not produce a result")],
          },
          mobile: {
            status: "failed",
            httpStatus: null,
            screenshot: null,
            timings: { ttfbMs: null, domContentLoadedMs: null, totalMs: null },
            brokenImages: 0,
            overflowPx: 0,
            issues: [issue("fail", "exception", "Route audit did not produce a result")],
          },
        }
        auditedRoutes[i].overall = worstStatus([
          auditedRoutes[i].viewports.desktop.status,
          auditedRoutes[i].viewports.mobile.status,
        ])
      }
    }

    const allIssues = auditedRoutes.flatMap((r) => [
      ...(r.viewports.desktop?.issues || []),
      ...(r.viewports.mobile?.issues || []),
    ])
    const summary = {
      routesAudited: auditedRoutes.length,
      passed: auditedRoutes.filter((r) => r.overall === "passed").length,
      warnings: auditedRoutes.filter((r) => r.overall === "warnings").length,
      failed: auditedRoutes.filter((r) => r.overall === "failed").length,
      brokenImages: auditedRoutes.reduce(
        (sum, r) =>
          sum +
          (r.viewports.desktop?.brokenImages || 0) +
          (r.viewports.mobile?.brokenImages || 0),
        0
      ),
      consoleErrors: allIssues.filter((i) => i.type === "console" || i.type === "pageerror").length,
      smokeFlows: {
        total: smokeFlows.length,
        passed: smokeFlows.filter((f) => f.status === "passed").length,
        warnings: smokeFlows.filter((f) => f.status === "warnings").length,
        failed: smokeFlows.filter((f) => f.status === "failed").length,
      },
    }

    const report = {
      generatedAt: new Date().toISOString(),
      baseUrl: cfg.baseUrl,
      viewports: { desktop: cfg.desktop, mobile: cfg.mobile },
      summary,
      routes: auditedRoutes,
      smokeFlows,
    }
    fs.writeFileSync(
      path.join(cfg.reportDir, "report.json"),
      `${JSON.stringify(report, null, 2)}\n`,
      "utf8"
    )
    fs.writeFileSync(
      path.join(cfg.reportDir, "index.html"),
      renderHtmlReport(cfg, report),
      "utf8"
    )
    printTerminalSummary(cfg, report)

    const hardFails =
      summary.failed + summary.smokeFlows.failed > 0
    if (hardFails && !cfg.noFailExit) process.exitCode = 1
  } catch (error) {
    console.error(`Audit aborted: ${truncate(error?.message || error)}`)
    process.exitCode = 1
  } finally {
    await browser?.close().catch(() => undefined)
  }
}

await main()
