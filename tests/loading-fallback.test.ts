import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LOADING_VARIANT } from "@/lib/config/loading"
import {
  isInternalNavigationClick,
  type NavigationClick,
} from "@/components/loaders/TopProgressBar"

type ClickInput = {
  href?: string | null
  button?: number
  defaultPrevented?: boolean
  metaKey?: boolean
  ctrlKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
  target?: string | null
  download?: boolean
}

function makeClick(input: ClickInput): NavigationClick {
  const anchor = {
    getAttribute(name: string): string | null {
      if (name === "href") return input.href ?? null
      if (name === "target") return input.target ?? null
      return null
    },
    hasAttribute(name: string): boolean {
      return name === "download" && Boolean(input.download)
    },
  }
  return {
    button: input.button ?? 0,
    defaultPrevented: input.defaultPrevented ?? false,
    metaKey: input.metaKey ?? false,
    ctrlKey: input.ctrlKey ?? false,
    shiftKey: input.shiftKey ?? false,
    altKey: input.altKey ?? false,
    target: { closest: (selector: string) => (selector === "a" ? anchor : null) },
  }
}

describe("loading variant switch", () => {
  it("exposes a single reversible variant flag", () => {
    expect(["loader", "skeleton"]).toContain(LOADING_VARIANT)
  })
})

describe("progress bar internal navigation guard", () => {
  let previousWindowDescriptor: PropertyDescriptor | undefined

  beforeAll(() => {
    previousWindowDescriptor = Object.getOwnPropertyDescriptor(
      globalThis,
      "window"
    )
    Object.defineProperty(globalThis, "window", {
      value: {
        location: new URL("https://example.com/category/laptops?sort=price"),
      },
      configurable: true,
      writable: true,
    })
  })

  afterAll(() => {
    if (previousWindowDescriptor) {
      Object.defineProperty(globalThis, "window", previousWindowDescriptor)
    } else {
      Reflect.deleteProperty(globalThis, "window")
    }
  })

  it("starts for internal route and search changes", () => {
    expect(isInternalNavigationClick(makeClick({ href: "/brands" }))).toBe(true)
    expect(
      isInternalNavigationClick(makeClick({ href: "?sort=featured" }))
    ).toBe(true)
    expect(
      isInternalNavigationClick(makeClick({ href: "/brands", target: "_self" }))
    ).toBe(true)
  })

  it("skips external, non-http, download, and modifier clicks", () => {
    expect(
      isInternalNavigationClick(makeClick({ href: "https://other.com/" }))
    ).toBe(false)
    expect(isInternalNavigationClick(makeClick({ href: "mailto:a@b.com" }))).toBe(
      false
    )
    expect(isInternalNavigationClick(makeClick({ href: "tel:+12345" }))).toBe(
      false
    )
    expect(
      isInternalNavigationClick(makeClick({ href: "javascript:void(0)" }))
    ).toBe(false)
    expect(
      isInternalNavigationClick(makeClick({ href: "/brands", download: true }))
    ).toBe(false)
    expect(
      isInternalNavigationClick(makeClick({ href: "/brands", target: "_blank" }))
    ).toBe(false)
    expect(isInternalNavigationClick(makeClick({ href: "/brands", metaKey: true }))).toBe(false)
    expect(isInternalNavigationClick(makeClick({ href: "/brands", ctrlKey: true }))).toBe(false)
    expect(isInternalNavigationClick(makeClick({ href: "/brands", shiftKey: true }))).toBe(false)
    expect(isInternalNavigationClick(makeClick({ href: "/brands", altKey: true }))).toBe(false)
    expect(isInternalNavigationClick(makeClick({ href: "/brands", button: 1 }))).toBe(false)
    expect(
      isInternalNavigationClick(
        makeClick({ href: "/brands", defaultPrevented: true })
      )
    ).toBe(false)
  })

  it("skips exact same URL and hash-only changes", () => {
    expect(
      isInternalNavigationClick(
        makeClick({ href: "/category/laptops?sort=price" })
      )
    ).toBe(false)
    expect(
      isInternalNavigationClick(
        makeClick({ href: "/category/laptops?sort=price#specs" })
      )
    ).toBe(false)
  })
})
