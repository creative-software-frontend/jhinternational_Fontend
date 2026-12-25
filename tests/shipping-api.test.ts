import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

describe("shipping API (live mode)", () => {
  const originalDataMode = process.env.NEXT_PUBLIC_DATA_MODE
  const originalApiBase = process.env.NEXT_PUBLIC_API_BASE_URL
  const originalFetch = global.fetch

  beforeEach(() => {
    vi.resetModules()
    process.env.NEXT_PUBLIC_DATA_MODE = "live"
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.com/api/v1"
    global.fetch = vi.fn()
  })

  afterEach(() => {
    if (originalDataMode === undefined) {
      delete process.env.NEXT_PUBLIC_DATA_MODE
    } else {
      process.env.NEXT_PUBLIC_DATA_MODE = originalDataMode
    }

    if (originalApiBase === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = originalApiBase
    }

    global.fetch = originalFetch
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it("parses live shipping methods envelope, maps zones/cities, and reads meta.free_above", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      text: async () =>
        JSON.stringify({
          success: true,
          message: "Shipping methods retrieved successfully",
          data: [
            {
              id: 16,
              name: "Inside Dhaka (মূল শহর)",
              fee: 80,
              base_fee: 80,
              free_delivery: false,
              districts: ["Dhaka"],
              is_fallback: false,
            },
            {
              id: 17,
              name: "Sub-Dhaka / ঢাকার সাব-জোন",
              fee: 120,
              base_fee: 120,
              free_delivery: false,
              districts: [
                "Gazipur",
                "Savar",
                "Narayanganj",
                "Keraniganj",
                "Tongi",
              ],
              is_fallback: false,
            },
            {
              id: 18,
              name: "Outside Dhaka / আউটসাইড ঢাকা",
              fee: 150,
              base_fee: 150,
              free_delivery: false,
              districts: [],
              is_fallback: true,
            },
          ],
          meta: { free_above: 3000 },
        }),
    } as Response)
    global.fetch = fetchMock

    const { getShippingZones } = await import("@/lib/api/order.api")
    const result = await getShippingZones()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.source).toBe("live")
    expect(result.freeShippingThreshold).toBe(3000)
    expect(result.methods).toHaveLength(3)

    const narayanganj = result.cities.find((c) => c.name === "Narayanganj")
    expect(narayanganj?.shippingZone).toBe("sub-dhaka")
    expect(narayanganj?.areas).toEqual([
      "Chashara",
      "Fatullah",
      "Siddhirganj",
      "Rupganj",
      "Araihazar",
    ])

    const savar = result.cities.find((c) => c.name === "Savar")
    expect(savar?.shippingZone).toBe("sub-dhaka")
    expect(savar?.areas).toEqual([])

    const gazipur = result.cities.find((c) => c.name === "Gazipur")
    expect(gazipur?.shippingZone).toBe("sub-dhaka")
    expect(gazipur?.areas).toEqual([])

    const keraniganj = result.cities.find((c) => c.name === "Keraniganj")
    const tongi = result.cities.find((c) => c.name === "Tongi")
    expect(keraniganj?.areas).toEqual([])
    expect(tongi?.areas).toEqual([])

    const chattogram = result.cities.find((c) => c.name === "Chattogram")
    expect(chattogram?.shippingZone).toBe("outside-dhaka")
    expect(chattogram?.areas.length).toBeGreaterThan(0)
  })

  it("does not fall back to hardcoded rates when live fetch fails", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network down"))
    const { getShippingZones } = await import("@/lib/api/order.api")

    await expect(getShippingZones()).rejects.toThrow("network down")
  })

  it("does not fall back to hardcoded rates when live API returns zero valid methods", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      text: async () =>
        JSON.stringify({
          success: true,
          data: [],
          meta: { free_above: 3000 },
        }),
    } as Response)
    global.fetch = fetchMock

    const { getShippingZones } = await import("@/lib/api/order.api")
    await expect(getShippingZones()).rejects.toThrow(/unavailable/i)
  })
})

describe("shipping helpers", () => {
  it("resolveShippingMethodForCity matches Dhaka/Sub-Dhaka/fallback case-insensitively", async () => {
    const { resolveShippingMethodForCity } = await import("@/lib/api/order.api")
    const methods = [
      {
        id: 16,
        name: "Inside Dhaka",
        fee: 80,
        baseFee: 80,
        freeDelivery: false,
        districts: ["Dhaka"],
        isFallback: false,
      },
      {
        id: 17,
        name: "Sub-Dhaka",
        fee: 120,
        baseFee: 120,
        freeDelivery: false,
        districts: ["Gazipur", "Savar", "Narayanganj", "Keraniganj", "Tongi"],
        isFallback: false,
      },
      {
        id: 18,
        name: "Outside Dhaka",
        fee: 150,
        baseFee: 150,
        freeDelivery: false,
        districts: [],
        isFallback: true,
      },
    ]

    expect(resolveShippingMethodForCity("dhaka", methods)?.id).toBe(16)
    expect(resolveShippingMethodForCity("NARAYANGANJ", methods)?.id).toBe(17)
    expect(resolveShippingMethodForCity("savar", methods)?.id).toBe(17)
    expect(resolveShippingMethodForCity("Chattogram", methods)?.id).toBe(18)
    expect(resolveShippingMethodForCity("Cumilla", methods)?.id).toBe(18)
  })

  it("calculateShippingFee handles free-above threshold, paid fee, freeDelivery, and null method", async () => {
    const { calculateShippingFee } = await import("@/lib/api/order.api")
    const method = {
      id: 16,
      name: "Inside Dhaka",
      fee: 80,
      baseFee: 80,
      freeDelivery: false,
      districts: ["Dhaka"],
      isFallback: false,
    }

    expect(
      calculateShippingFee({
        method,
        subtotal: 2500,
        freeShippingThreshold: 3000,
      })
    ).toBe(80)
    expect(
      calculateShippingFee({
        method,
        subtotal: 3000,
        freeShippingThreshold: 3000,
      })
    ).toBe(0)
    expect(
      calculateShippingFee({
        method,
        subtotal: 3500,
        freeShippingThreshold: 3000,
      })
    ).toBe(0)
    expect(
      calculateShippingFee({
        method: { ...method, freeDelivery: true },
        subtotal: 100,
        freeShippingThreshold: 3000,
      })
    ).toBe(0)
    expect(
      calculateShippingFee({
        method: null,
        subtotal: 5000,
        freeShippingThreshold: 3000,
      })
    ).toBeNull()
  })
})
