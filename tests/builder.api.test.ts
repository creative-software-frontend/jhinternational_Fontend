import { afterEach, describe, expect, it, vi } from "vitest"

type GuardEnv = {
  NODE_ENV?: string
  NEXT_PUBLIC_DATA_MODE?: string
  NEXT_PUBLIC_API_BASE_URL?: string
}

async function loadModules(env: GuardEnv) {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", env.NODE_ENV)
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", env.NEXT_PUBLIC_DATA_MODE)
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", env.NEXT_PUBLIC_API_BASE_URL)
  const builder = await import("@/lib/api/builder.api")
  const pcHook = await import("@/hooks/usePcBuilderState")
  return { builder, pcHook }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("builder.api", () => {
  it("does not substitute local categories for an empty live response", async () => {
    const { builder } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )

    const categories = await builder.getBuilderCategories("pc")
    expect(categories).toEqual([])
  })

  it("propagates a missing live builder categories endpoint", async () => {
    const { builder } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Not Found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    )

    await expect(builder.getBuilderCategories("cc")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    })
  })

  it("getBuilderComponents returns [] on 422 and 404", async () => {
    const { builder } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    const fetchSpy = vi.spyOn(globalThis, "fetch")
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Unprocessable" }), {
        status: 422,
        headers: { "Content-Type": "application/json" },
      })
    )
    const first = await builder.getBuilderComponents("pc", "processors")
    expect(first).toEqual([])

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Not Found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    )
    const second = await builder.getBuilderComponents("pc", "processors")
    expect(second).toEqual([])
  })

  it("getBuilderComponents returns [] for non-product payloads", async () => {
    const { builder } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            { slug: "oren-valdez", name: "Oren Valdez", products_count: 1 },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )

    const products = await builder.getBuilderComponents("pc", "processors")
    expect(products).toEqual([])
  })

  it("checkPcCompatibility handles unwrapped response shape and filters invalid IDs", async () => {
    const { builder } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          compatible: true,
          errors: [],
          warnings: ["Check PSU headroom"],
          estimated_watt: 320,
          total_price: 45000,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )

    const result = await builder.checkPcCompatibility([
      1,
      2.5,
      0,
      -1,
      Number.NaN,
      42,
    ])

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const init = fetchSpy.mock.calls[0]?.[1] as RequestInit
    expect(init.method).toBe("POST")
    expect(init.body).toBe(JSON.stringify({ components: [1, 42] }))
    expect(result).toEqual({
      compatible: true,
      errors: [],
      warnings: ["Check PSU headroom"],
      estimated_watt: 320,
      total_price: 45000,
    })
  })

  it("checkPcCompatibility handles wrapped data response shape", async () => {
    const { builder } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            compatible: false,
            errors: ["Socket mismatch"],
            warnings: [],
            estimated_watt: 500,
            total_price: 90000,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )

    const result = await builder.checkPcCompatibility([10, 20])
    expect(result.compatible).toBe(false)
    expect(result.errors).toEqual(["Socket mismatch"])
    expect(result.estimated_watt).toBe(500)
  })

  it("checkPcCompatibility returns safe empty result when no valid IDs exist", async () => {
    const { builder } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    const fetchSpy = vi.spyOn(globalThis, "fetch")
    const result = await builder.checkPcCompatibility([0, -2, 1.2, Number.NaN])

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(result).toEqual({
      compatible: true,
      errors: [],
      warnings: [],
      estimated_watt: 0,
      total_price: 0,
    })
  })
})

describe("builder state helpers", () => {
  it("parseBuilderBuild accepts only plain objects and calculateBuilderWattage handles 0-item case", async () => {
    const { pcHook } = await loadModules({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "live",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    expect(pcHook.parseBuilderBuild("[]")).toEqual({})
    expect(pcHook.parseBuilderBuild("null")).toEqual({})
    expect(pcHook.parseBuilderBuild('"text"')).toEqual({})
    expect(pcHook.parseBuilderBuild("{bad json")).toEqual({})

    const parsed = pcHook.parseBuilderBuild(
      JSON.stringify({
        processors: {
          id: 1,
          title: "CPU",
          price: 100,
          image: "/x.png",
          spec: "s",
          wattage: 65,
        },
      })
    )
    expect(parsed.processors?.title).toBe("CPU")

    expect(pcHook.calculateBuilderWattage({})).toBe(0)
    expect(
      pcHook.calculateBuilderWattage({
        a: { wattage: 65 },
        b: { wattage: 35 },
      })
    ).toBe(175)
  })
})
