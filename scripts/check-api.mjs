#!/usr/bin/env node
/**
 * Zero-dependency API contract probe for JH International.
 *
 * Reads NEXT_PUBLIC_API_BASE_URL from process.env, then .env.local / .env,
 * without ever printing env file contents or the raw base URL. Only the
 * target hostname and path are displayed.
 *
 * GET endpoints are read-only. POST endpoints are probed with an empty {}
 * body strictly to observe 422 validation field names; no valid payloads
 * are sent and no data is mutated.
 */
import fs from "node:fs"
import path from "node:path"
import process from "node:process"

const ENV_KEY = "NEXT_PUBLIC_API_BASE_URL"
const ENV_FILES = [".env.local", ".env"]
const TIMEOUT_MS = 8000

function readBaseUrlFromFile(fileName) {
  try {
    const filePath = path.resolve(process.cwd(), fileName)
    if (!fs.existsSync(filePath)) return undefined

    const text = fs.readFileSync(filePath, "utf8")
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(
        /^\s*(?:export\s+)?NEXT_PUBLIC_API_BASE_URL\s*=\s*(.*?)\s*$/
      )
      if (!match) continue

      let value = match[1]
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      value = value.replace(/\s+#.*$/, "").trim()
      if (value) return value
    }
  } catch {
    // Unreadable or missing files are ignored; env vars take precedence.
  }
  return undefined
}

function resolveBaseUrl() {
  const fromEnv = process.env[ENV_KEY]
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim()
  for (const fileName of ENV_FILES) {
    const value = readBaseUrlFromFile(fileName)
    if (value) return value
  }
  return undefined
}

function describeTarget(rawBaseUrl) {
  try {
    const url = new URL(rawBaseUrl)
    const credentials = url.username || url.password ? "[redacted]@" : ""
    const pathname = url.pathname.replace(/\/+$/, "")
    return `${credentials}${url.host}${pathname || "/"}`
  } catch {
    return "[host hidden: invalid base URL]"
  }
}

function joinUrl(baseUrl, endpoint) {
  return `${baseUrl.replace(/\/+$/, "")}/${endpoint.replace(/^\/+/, "")}`
}

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function findErrors(payload, depth = 0) {
  if (!isRecord(payload) || depth > 3) return null
  if (isRecord(payload.errors)) return payload.errors
  for (const key of ["data", "result", "response", "payload"]) {
    const nested = findErrors(payload[key], depth + 1)
    if (nested) return nested
  }
  return null
}

function findProductList(payload, depth = 0) {
  if (Array.isArray(payload)) return payload.filter(isRecord)
  if (!isRecord(payload) || depth > 4) return []
  for (const key of ["data", "products", "items", "results", "rows"]) {
    const found = findProductList(payload[key], depth + 1)
    if (found.length > 0) return found
  }
  return []
}

function describeSearch(payload) {
  const stack = [payload]
  const seen = new Set()
  while (stack.length > 0) {
    const node = stack.pop()
    if (!isRecord(node) || seen.has(node)) continue
    seen.add(node)
    for (const key of ["query", "q", "keyword", "search"]) {
      if (typeof node[key] === "string" && node[key].trim()) {
        return `query echo: ${node[key]}`
      }
    }
    for (const key of ["data", "result", "meta"]) {
      if (isRecord(node[key])) stack.push(node[key])
    }
  }
  return "no query echo"
}

function pad(value, width) {
  const text = String(value)
  return text.length >= width ? text : text + " ".repeat(width - text.length)
}

async function main() {
  const baseUrl = resolveBaseUrl()
  if (!baseUrl) {
    console.log(`No ${ENV_KEY} configured.`)
    console.log(
      `Set it in the environment or add ${ENV_KEY}=https://<host>/api/v1 to .env.local, then run npm run check:api again.`
    )
    return
  }

  console.log(`Target: ${describeTarget(baseUrl)}`)
  console.log(
    "GET: read-only with Accept: application/json | POST: empty {} body only (validation probe, no writes)"
  )
  console.log("")

  const rows = []

  async function probe(method, endpoint, expectedStatuses, annotate) {
    const notes = []
    let status = "ERR"
    let payload = null

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const response = await fetch(joinUrl(baseUrl, endpoint), {
        method,
        headers: {
          Accept: "application/json",
          ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
        },
        ...(method === "POST" ? { body: "{}" } : {}),
        signal: controller.signal,
      })
      status = response.status
      if (expectedStatuses && !expectedStatuses.includes(status)) {
        notes.push(`expected ${expectedStatuses.join("/")}`)
      }

      try {
        payload = await response.json()
      } catch {
        // Non-JSON responses are still reported via their status.
      }

      const errors = findErrors(payload)
      if (errors) {
        const keys = Object.keys(errors).slice(0, 12)
        if (keys.length > 0) {
          notes.push(`${status === 422 ? "422" : "error"} fields: ${keys.join(", ")}`)
        }
      }
      if (annotate) {
        const extra = annotate(payload)
        if (extra) notes.push(extra)
      }
    } catch (error) {
      notes.push(error?.name === "AbortError" ? "timeout" : "network error")
    } finally {
      clearTimeout(timeout)
    }

    rows.push({ method, endpoint, status, notes: notes.join("; ") })
    return { status, payload }
  }

  const get = (endpoint, expectedStatuses, annotate) =>
    probe("GET", endpoint, expectedStatuses, annotate)
  const post = (endpoint) => probe("POST", endpoint, [422])

  const productsResponse = await get("/products?per_page=10", [200])
  await get("/products/featured", [200])
  await get("/products/latest", [200])
  await get("/products/exclusive-deals", [200])

  const firstProduct = findProductList(productsResponse.payload).find(
    (product) => typeof product.slug === "string" && product.slug.trim()
  )
  if (firstProduct) {
    const slug = encodeURIComponent(firstProduct.slug.trim())
    await get(`/products/${slug}`, [200])
    await get(`/products/${slug}/related`, [200])
  } else {
    rows.push({
      method: "GET",
      endpoint: "/products/{slug}[/related]",
      status: "SKIP",
      notes: "no slug in /products response",
    })
  }

  await get("/product-categories?with_counts=1", [200])
  await get("/brands?with_counts=1", [200])
  await get("/filters", [200])
  await get("/search?q=intel", [200, 404], describeSearch)
  await get("/blogs", [200])
  await get("/blogs/categories", [200])
  await get("/company-settings", [200])
  await get("/builders/pc/categories", [200])
  await get("/builders/cc/categories", [200])
  await get("/builders/pc/components", [200])
  await get("/builders/cc/components", [200])
  await get("/orders/track/TEST-000?phone=01700000000", [200])
  await get("/orders", [401, 404, 405])

  await post("/auth/otp/request")
  await post("/auth/otp/verify")
  await post("/coupons/validate")
  await post("/contact")
  await post("/builders/pc/compatibility")

  const endpointWidth = Math.max(
    ...rows.map((row) => row.endpoint.length),
    "ENDPOINT".length
  )
  console.log(
    `| ${pad("METHOD", 6)} | ${pad("ENDPOINT", endpointWidth)} | ${pad("STATUS", 6)} | NOTES |`
  )
  console.log(
    `| ${"-".repeat(6)} | ${"-".repeat(endpointWidth)} | ${"-".repeat(6)} | ----- |`
  )
  for (const row of rows) {
    const notes = row.notes.replace(/\|/g, "\\|") || "-"
    console.log(
      `| ${pad(row.method, 6)} | ${pad(row.endpoint, endpointWidth)} | ${pad(row.status, 6)} | ${notes} |`
    )
  }

  const getCount = rows.filter((row) => row.method === "GET").length
  const postCount = rows.length - getCount
  console.log("")
  console.log(`Probed ${rows.length} endpoints (${getCount} GET, ${postCount} POST).`)
}

await main()
