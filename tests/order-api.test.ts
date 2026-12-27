import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { STORAGE_KEYS } from "@/lib/storageKeys"

describe("formatBdt", () => {
  it("formats BDT values using the existing formatter", async () => {
    const { formatBdt } = await import("@/lib/utils/format")
    expect(formatBdt(0)).toBe("0৳")
    expect(formatBdt(1234)).toBe("1,234৳")
    expect(formatBdt(161500)).toBe("1,61,500৳")
  })
})

describe("validateCoupon (live mode)", () => {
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

  it("does not call fetch and returns an error when subtotal is missing", async () => {
    const { validateCoupon } = await import("@/lib/api/order.api")

    const result = await validateCoupon({
      code: "SAVE10",
      items: [{ productId: 1, quantity: 1 }],
    })

    expect(result).toEqual({
      valid: false,
      code: "SAVE10",
      discountAmount: 0,
      message: "Cart subtotal is required to validate a coupon.",
    })
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it("does not call fetch when subtotal is zero or negative", async () => {
    const { validateCoupon } = await import("@/lib/api/order.api")

    const zero = await validateCoupon({
      code: "SAVE10",
      items: [],
      subtotal: 0,
    })
    const negative = await validateCoupon({
      code: "SAVE10",
      items: [],
      subtotal: -1,
    })

    expect(zero.valid).toBe(false)
    expect(negative.valid).toBe(false)
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it("sends the explicit subtotal and never derives 0 from mock product lookup", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      text: async () =>
        JSON.stringify({
          success: true,
          data: {
            code: "SAVE10",
            discountAmount: 500,
            message: "Coupon applied",
          },
        }),
    } as Response)
    global.fetch = fetchMock

    const { validateCoupon } = await import("@/lib/api/order.api")

    const result = await validateCoupon({
      code: "save10",
      // These IDs do not exist in mock catalog; old logic would compute subtotal 0.
      items: [{ productId: "live-only-id", quantity: 2 }],
      subtotal: 5000,
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(options.method).toBe("POST")
    expect(options.body).toBe(
      JSON.stringify({ code: "SAVE10", subtotal: 5000 })
    )
    expect(result).toMatchObject({
      valid: true,
      code: "SAVE10",
      discountAmount: 500,
    })
  })
})

describe("createOrder (live mode)", () => {
  const originalDataMode = process.env.NEXT_PUBLIC_DATA_MODE
  const originalApiBase = process.env.NEXT_PUBLIC_API_BASE_URL
  const originalFetch = global.fetch

  const payload = {
    customer_name: "Test Customer",
    customer_phone: "01712345678",
    delivery_area: "Dhaka",
    delivery_address: "House 1, Road 2",
    items: [{ product_id: "live-only-id", qty: 1 }],
  }

  const orderResponse = {
    success: true,
    data: {
      order_number: "JH-12345",
      order_date: "2026-01-01",
      order_status: "confirmed",
      customer_name: "Test Customer",
      customer_phone: "01712345678",
      delivery_area: "Dhaka",
      delivery_address: "House 1, Road 2",
      items: [],
      subtotal: 1500,
      delivery_charge: 0,
      total_amount: 1500,
    },
  }

  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>

  function stubAuthToken(token: string | null) {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) =>
          key === STORAGE_KEYS.AUTH_TOKEN ? token : null,
        setItem: () => undefined,
        removeItem: () => undefined,
      },
    })
  }

  beforeEach(() => {
    vi.resetModules()
    process.env.NEXT_PUBLIC_DATA_MODE = "live"
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.com/api/v1"
    fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      text: async () => JSON.stringify(orderResponse),
    } as Response)
    global.fetch = fetchMock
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
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it("sends Authorization: Bearer <token> when the customer is logged in", async () => {
    stubAuthToken("signed-in-token")
    const { createOrder } = await import("@/lib/api/order.api")

    const result = await createOrder(payload)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe("https://api.example.com/api/v1/orders")
    expect(options.method).toBe("POST")
    const headers = new Headers(options.headers)
    expect(headers.get("Authorization")).toBe("Bearer signed-in-token")
    expect(result.orderNumber).toBe("JH-12345")
  })

  it("posts to /orders without Authorization for guest checkout", async () => {
    stubAuthToken(null)
    const { createOrder } = await import("@/lib/api/order.api")

    const result = await createOrder(payload)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe("https://api.example.com/api/v1/orders")
    expect(options.method).toBe("POST")
    const headers = new Headers(options.headers)
    expect(headers.has("Authorization")).toBe(false)
    expect(result.orderNumber).toBe("JH-12345")
  })
})
