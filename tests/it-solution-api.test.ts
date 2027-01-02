import { afterEach, describe, expect, it, vi } from "vitest"

interface ApiEnv {
  NODE_ENV: string
  NEXT_PUBLIC_DATA_MODE?: string
  NEXT_PUBLIC_API_BASE_URL: string
}

const LIVE_ENV: ApiEnv = {
  NODE_ENV: "development",
  NEXT_PUBLIC_DATA_MODE: "live",
  NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
}

const MOCK_ENV: ApiEnv = {
  ...LIVE_ENV,
  NEXT_PUBLIC_DATA_MODE: "mock",
}

/**
 * client.ts captures NEXT_PUBLIC_* values at module scope, so each scenario
 * needs a fresh module instance with the environment stubbed first.
 */
async function loadItSolutionApi(env: ApiEnv) {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", env.NODE_ENV)
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", env.NEXT_PUBLIC_DATA_MODE)
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", env.NEXT_PUBLIC_API_BASE_URL)
  return import("@/lib/api/it-solution.api")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("adaptItSolutions", () => {
  it("filters inactive services, strips blank items, maps icons and sorts by sort_order", async () => {
    const { adaptItSolutions } = await loadItSolutionApi(LIVE_ENV)

    const result = adaptItSolutions({
      success: true,
      message: "ok",
      data: {
        eyebrow: "  Support  ",
        title: "  IT Services  ",
        subtitle: "   ",
        cta_label: " Contact Us ",
        cta_url: " /contact ",
        services: [
          {
            id: 1,
            slug: "late",
            title: "Late Service",
            summary: null,
            icon: "not-an-icon",
            sort_order: 20,
            is_active: true,
            items: ["  Fixed item  ", "   ", 42, null],
          },
          {
            id: 2,
            slug: "hidden",
            title: "Inactive Service",
            summary: null,
            icon: "laptop",
            sort_order: 1,
            is_active: false,
            items: ["Should not appear"],
          },
          {
            id: 3,
            slug: "first-a",
            title: "First A",
            summary: "  Summary A  ",
            icon: "LAPTOP",
            sort_order: 2,
            is_active: true,
            items: "not-an-array",
          },
          {
            id: 4,
            slug: "first-b",
            title: "First B",
            summary: null,
            icon: "network",
            sort_order: 2,
            is_active: true,
            items: ["Only item"],
          },
          {
            id: 5,
            slug: "unsorted",
            title: "Unsorted",
            summary: null,
            icon: null,
            sort_order: null,
            is_active: null,
            items: [],
          },
          null,
          "bad entry",
          { title: "   " },
        ],
      },
    })

    expect(result.status).toBe("ready")
    expect(result.eyebrow).toBe("Support")
    expect(result.title).toBe("IT Services")
    expect(result.subtitle).toBeNull()
    expect(result.ctaLabel).toBe("Contact Us")
    expect(result.ctaUrl).toBe("/contact")
    expect(result.services.map((service) => service.title)).toEqual([
      "First A",
      "First B",
      "Late Service",
      "Unsorted",
    ])
    expect(result.services[0]).toMatchObject({
      icon: "laptop",
      summary: "Summary A",
      items: [],
    })
    expect(result.services[1].icon).toBe("network")
    expect(result.services[2]).toMatchObject({
      icon: "wrench",
      items: ["Fixed item"],
    })
    expect(result.services[3].icon).toBe("wrench")
  })

  it("deduplicates duplicate and blank slugs into unique non-empty slugs", async () => {
    const { adaptItSolutions } = await loadItSolutionApi(LIVE_ENV)

    const result = adaptItSolutions({
      services: [
        { title: "Networking", slug: "networking", items: [] },
        { title: "Networking", slug: "networking", items: [] },
        { title: "Networking", slug: "   ", items: [] },
        { title: "!!!", slug: null, items: [] },
      ],
    })

    const slugs = result.services.map((service) => service.slug)
    expect(slugs).toEqual([
      "networking",
      "networking-2",
      "networking-3",
      "service",
    ])
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(slugs.every((slug) => slug.length > 0)).toBe(true)
  })

  it("returns empty for null, array, and malformed inputs", async () => {
    const { adaptItSolutions } = await loadItSolutionApi(LIVE_ENV)

    const empty = {
      eyebrow: null,
      title: null,
      subtitle: null,
      ctaLabel: null,
      ctaUrl: null,
      services: [],
      status: "empty",
    }

    expect(adaptItSolutions(null)).toEqual(empty)
    expect(adaptItSolutions(undefined)).toEqual(empty)
    expect(adaptItSolutions([])).toEqual(empty)
    expect(adaptItSolutions("invalid")).toEqual(empty)
    expect(adaptItSolutions(42)).toEqual(empty)
    expect(adaptItSolutions({ services: [] })).toEqual(empty)
    expect(adaptItSolutions({ data: null })).toEqual(empty)
    expect(
      adaptItSolutions({
        services: [{ title: "Inactive Only", is_active: false, items: [] }],
      })
    ).toEqual(empty)
  })
})

describe("isSafeCtaUrl", () => {
  it("allows safe relative paths and allowlisted schemes", async () => {
    const { isSafeCtaUrl } = await loadItSolutionApi(LIVE_ENV)

    expect(isSafeCtaUrl("/contact")).toBe("/contact")
    expect(isSafeCtaUrl("/contact?service=Networking")).toBe(
      "/contact?service=Networking"
    )
    expect(isSafeCtaUrl("https://example.com/support")).toBe(
      "https://example.com/support"
    )
    expect(isSafeCtaUrl("http://example.com")).toBe("http://example.com")
    expect(isSafeCtaUrl("tel:+8801711976179")).toBe("tel:+8801711976179")
    expect(isSafeCtaUrl("mailto:info@example.com")).toBe(
      "mailto:info@example.com"
    )
  })

  it("rejects protocol-relative, dangerous schemes, whitespace, and empty values", async () => {
    const { isSafeCtaUrl } = await loadItSolutionApi(LIVE_ENV)

    expect(isSafeCtaUrl("//evil.com")).toBeNull()
    expect(isSafeCtaUrl("javascript:alert(1)")).toBeNull()
    expect(isSafeCtaUrl("data:text/html,<script>alert(1)</script>")).toBeNull()
    expect(isSafeCtaUrl("https://example.com/a b")).toBeNull()
    expect(isSafeCtaUrl("/contact\nLocation: https://evil.com")).toBeNull()
    expect(isSafeCtaUrl("/contact\t")).toBeNull()
    expect(isSafeCtaUrl("https://user:pass@example.com")).toBeNull()
    expect(isSafeCtaUrl("/contact\\@evil.com")).toBeNull()
    expect(isSafeCtaUrl("")).toBeNull()
    expect(isSafeCtaUrl("   ")).toBeNull()
    expect(isSafeCtaUrl(null)).toBeNull()
    expect(isSafeCtaUrl(undefined)).toBeNull()
    expect(isSafeCtaUrl(123)).toBeNull()
  })
})

describe("getItSolutions", () => {
  it("returns the 8 preview services in mock mode without fetching", async () => {
    const { getItSolutions } = await loadItSolutionApi(MOCK_ENV)
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    const result = await getItSolutions()

    expect(result.status).toBe("ready")
    expect(result.services).toHaveLength(8)
    expect(result.services.map((service) => service.title)).toEqual([
      "Desktop & Laptop Servicing",
      "Networking",
      "Data Recovery",
      "CCTV & Security System",
      "PBX & IP Phone",
      "Printer Servicing",
      "Multifunction Photocopier Servicing",
      "Online & Offline IPS & UPS",
    ])
    expect(result.services[7].items).toEqual([])
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("returns status empty on 404 without falling back to mock data", async () => {
    const { getItSolutions } = await loadItSolutionApi(LIVE_ENV)
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Not Found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    )

    await expect(getItSolutions()).resolves.toMatchObject({
      status: "empty",
      services: [],
    })
    expect(warnSpy).not.toHaveBeenCalled()
  })

  it("returns status unavailable on 500 without falling back to mock data", async () => {
    const { getItSolutions } = await loadItSolutionApi(LIVE_ENV)
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Server Error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    )

    await expect(getItSolutions()).resolves.toMatchObject({
      status: "unavailable",
      services: [],
    })
    expect(warnSpy).toHaveBeenCalledWith(
      "[it-solution] Failed to load IT solutions:",
      expect.anything()
    )
  })

  it("returns status unavailable on network error without falling back to mock data", async () => {
    const { getItSolutions } = await loadItSolutionApi(LIVE_ENV)
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"))

    await expect(getItSolutions()).resolves.toMatchObject({
      status: "unavailable",
      services: [],
    })
    expect(warnSpy).toHaveBeenCalledTimes(1)
  })

  it("returns status ready for a valid live payload", async () => {
    const { getItSolutions } = await loadItSolutionApi(LIVE_ENV)
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          message: "IT solutions retrieved",
          data: {
            eyebrow: "  Tech Support  ",
            title: "  IT Solutions  ",
            subtitle: "Expert setup and repair",
            cta_label: "Get Help",
            cta_url: "/contact",
            services: [
              {
                id: 12,
                slug: "networking",
                title: "Networking",
                summary: "Office networks",
                icon: "network",
                sort_order: 1,
                is_active: true,
                items: ["Access point setup", "  "],
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )

    await expect(getItSolutions()).resolves.toEqual({
      eyebrow: "Tech Support",
      title: "IT Solutions",
      subtitle: "Expert setup and repair",
      ctaLabel: "Get Help",
      ctaUrl: "/contact",
      status: "ready",
      services: [
        {
          id: 12,
          slug: "networking",
          title: "Networking",
          summary: "Office networks",
          icon: "network",
          sortOrder: 1,
          items: ["Access point setup"],
        },
      ],
    })
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/it-solutions",
      expect.objectContaining({ next: { revalidate: 60 } })
    )
  })
})
