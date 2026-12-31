"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { LOADING_VARIANT } from "@/lib/config/loading"

const SAFETY_TIMEOUT_MS = 12_000
const COMPLETE_FADE_MS = 220

type ProgressPhase = "idle" | "loading" | "completing"

type NavigationAnchor = {
  getAttribute(name: string): string | null
  hasAttribute(name: string): boolean
}

type NavigationClickTarget = {
  closest(selector: string): NavigationAnchor | null
}

export type NavigationClick = {
  defaultPrevented: boolean
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  target: unknown
}

function isNavigationTarget(value: unknown): value is NavigationClickTarget {
  return (
    typeof value === "object" &&
    value !== null &&
    "closest" in value &&
    typeof value.closest === "function"
  )
}

export function isInternalNavigationClick(event: NavigationClick): boolean {
  if (event.defaultPrevented || event.button !== 0) return false
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false
  }

  if (!isNavigationTarget(event.target)) return false
  const anchor = event.target.closest("a")
  if (!anchor || anchor.hasAttribute("download")) return false

  const anchorTarget = anchor.getAttribute("target")
  if (anchorTarget && anchorTarget.toLowerCase() !== "_self") return false

  const href = anchor.getAttribute("href")
  if (!href) return false

  let destination: URL
  let current: URL
  try {
    destination = new URL(href, window.location.href)
    current = new URL(window.location.href)
  } catch {
    return false
  }

  if (destination.origin !== current.origin) return false
  if (destination.protocol !== "http:" && destination.protocol !== "https:") {
    return false
  }

  // Excludes exact same URL and hash-only changes on the same path + search.
  return (
    `${destination.pathname}${destination.search}` !==
    `${current.pathname}${current.search}`
  )
}

export default function TopProgressBar() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchKey = searchParams.toString()

  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(false)
  const phaseRef = useRef<ProgressPhase>("idle")
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer))
    timersRef.current.clear()
  }, [])

  const schedule = useCallback((callback: () => void, delay: number) => {
    const timer = setTimeout(() => {
      timersRef.current.delete(timer)
      callback()
    }, delay)
    timersRef.current.add(timer)
  }, [])

  const complete = useCallback(() => {
    if (phaseRef.current === "idle") return
    clearTimers()
    phaseRef.current = "completing"
    setProgress(100)
    schedule(() => {
      setVisible(false)
      setProgress(0)
      phaseRef.current = "idle"
    }, COMPLETE_FADE_MS)
  }, [clearTimers, schedule])

  const start = useCallback(() => {
    clearTimers()
    phaseRef.current = "loading"
    setVisible(true)
    setProgress(15)
    schedule(() => setProgress(65), 120)
    schedule(() => setProgress(88), 700)
    schedule(() => complete(), SAFETY_TIMEOUT_MS)
  }, [clearTimers, complete, schedule])

  useEffect(() => {
    if (LOADING_VARIANT !== "loader") return

    const onClick = (event: MouseEvent) => {
      if (isInternalNavigationClick(event)) {
        start()
      }
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [start])

  useEffect(() => {
    if (LOADING_VARIANT !== "loader") return

    complete()
  }, [pathname, searchKey, complete])

  useEffect(() => clearTimers, [clearTimers])

  if (LOADING_VARIANT !== "loader") return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
    >
      <div
        className="h-full origin-left bg-primary transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none"
        style={{
          transform: `scaleX(${progress / 100})`,
          opacity: visible ? 1 : 0,
        }}
      />
    </div>
  )
}
