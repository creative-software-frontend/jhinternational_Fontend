import { afterEach, describe, expect, it, vi } from "vitest"
import { bestSellers } from "@/lib/data/products.data"

type GuardEnv = {
  NODE_ENV?: string
  NEXT_PUBLIC_DATA_MODE?: string
  NEXT_PUBLIC_API_BASE_URL?: string
}

/** client.ts captures env at module scope, so load a fresh copy per scenario. */
async function loadProductApi(env: GuardEnv) {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", env.NODE_ENV)
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", env.NEXT_PUBLIC_DATA_MODE)
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", env.NEXT_PUBLIC_API_BASE_URL)
  return import("@/lib/api/product.api")
}

function liveEnv(): GuardEnv {
  return {
    NODE_ENV: "development",
    NEXT_PUBLIC_DATA_MODE: "live",
    NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
  }
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("queryProducts live category fetch", () => {
  it("returns [] when /product-categories/{slug}/products responds 404", async () => {
    const { queryProducts } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ message: "Not Found" }, 404))

    await expect(
      queryProducts({ categorySlug: ["processors"] })
    ).resolves.toEqual([])
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain(
      "/product-categories/processors/products"
    )
  })

  it("rethrows non-404 ApiError from the category endpoint", async () => {
    const { queryProducts } = await loadProductApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ message: "Server error" }, 500)
    )

    await expect(
      queryProducts({ categorySlug: ["processors"] })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: "Server error",
    })
  })

  it("rethrows network errors from the category endpoint", async () => {
    const { queryProducts } = await loadProductApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockRejectedValue(
      new TypeError("network down")
    )

    await expect(
      queryProducts({ categorySlug: ["processors"] })
    ).rejects.toThrow("network down")
  })
})

describe("queryProducts live collection routing", () => {
  it("serializes dynamic category spec filters as spec[key][] array params", async () => {
    const { queryProducts } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ data: [] }, 200))

    await expect(
      queryProducts({
        categorySlug: ["storage"],
        filters: {
          storage: ["32GB", "64GB"],
          brand: ["Samsung"],
          availability: ["inStock"],
        },
      })
    ).resolves.toEqual([])

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const calledUrl = String(fetchSpy.mock.calls[0]?.[0])
    expect(calledUrl).toContain("/product-categories/storage/products?")
    expect(calledUrl).toContain("spec%5Bstorage%5D%5B%5D=32GB")
    expect(calledUrl).toContain("spec%5Bstorage%5D%5B%5D=64GB")
    expect(calledUrl).toContain("brand=Samsung")
    expect(calledUrl).toContain("availability=inStock")
    expect(calledUrl).not.toContain("storage=32GB%2C64GB")
  })

  it("routes newArrivals to /products/latest and does not send section query param", async () => {
    const { queryProducts } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ data: [] }, 200))

    await expect(queryProducts({ section: "newArrivals" })).resolves.toEqual([])

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const calledUrl = String(fetchSpy.mock.calls[0]?.[0])
    expect(calledUrl).toContain("/products/latest?")
    expect(calledUrl).not.toContain("section=")
    expect(calledUrl).toContain("per_page=36")
  })

  it("routes featured to /products/featured and preserves filters without section query param", async () => {
    const { queryProducts } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ data: [] }, 200))

    await expect(
      queryProducts({
        section: "featured",
        q: "ssd",
        minPrice: 1000,
        maxPrice: 5000,
        availability: ["inStock"],
        sort: "priceLowToHigh",
        filters: { brand: ["Samsung"] },
      })
    ).resolves.toEqual([])

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const calledUrl = String(fetchSpy.mock.calls[0]?.[0])
    expect(calledUrl).toContain("/products/featured?")
    expect(calledUrl).not.toContain("section=")
    expect(calledUrl).toContain("search=ssd")
    expect(calledUrl).toContain("min_price=1000")
    expect(calledUrl).toContain("max_price=5000")
    expect(calledUrl).toContain("availability=inStock")
    expect(calledUrl).toContain("sort=priceLowToHigh")
    expect(calledUrl).toContain("brand=Samsung")
  })

  it("routes bestSellers to /products/best-sellers and preserves filters", async () => {
    const { queryProducts } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ data: [] }, 200))

    await expect(
      queryProducts({
        section: "bestSellers",
        q: "ssd",
        filters: { brand: ["Samsung"] },
      })
    ).resolves.toEqual([])

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const calledUrl = String(fetchSpy.mock.calls[0]?.[0])
    expect(calledUrl).toContain("/products/best-sellers?")
    expect(calledUrl).not.toContain("section=")
    expect(calledUrl).toContain("per_page=36")
    expect(calledUrl).toContain("search=ssd")
    expect(calledUrl).toContain("brand=Samsung")
    expect(
      (
        (fetchSpy.mock.calls[0]?.[1] ?? {}) as {
          next?: { revalidate?: number }
        }
      ).next
    ).toEqual({ revalidate: 60 })
  })
})

describe("live product API cache directives", () => {
  function fetchInit(
    fetchSpy: { mock: { calls: unknown[][] } },
    index = 0
  ): RequestInit & { next?: { revalidate?: number | false } } {
    return (fetchSpy.mock.calls[index]?.[1] ?? {}) as RequestInit & {
      next?: { revalidate?: number | false }
    }
  }

  it("caches homepage product collections for 60 seconds", async () => {
    const api = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ data: [] }, 200))
      )

    await api.getLatestProducts()
    expect(fetchInit(fetchSpy, 0).next).toEqual({ revalidate: 60 })

    await api.getFeaturedProducts()
    expect(fetchInit(fetchSpy, 1).next).toEqual({ revalidate: 60 })

    await api.getExclusiveDealProducts()
    expect(fetchInit(fetchSpy, 2).next).toEqual({ revalidate: 60 })

    await api.getBestSellerProducts()
    expect(fetchInit(fetchSpy, 3).next).toEqual({ revalidate: 60 })
  })

  it("fetches at most 6 best sellers from /products/best-sellers", async () => {
    const { getBestSellerProducts } = await loadProductApi(liveEnv())
    const items = Array.from({ length: 8 }, (_, index) => ({
      id: index + 1,
      name: `Best Seller ${index + 1}`,
      price: 100 + index,
      is_best_seller: true,
    }))
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ data: items, meta: { total: 8 } }, 200))

    const products = await getBestSellerProducts()

    expect(products).toHaveLength(6)
    expect(products.map((p) => p.sections)).toEqual(
      Array.from({ length: 6 }, () => ["bestSellers"])
    )
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain(
      "/products/best-sellers?per_page=6"
    )
  })

  it("returns bestSellers.slice(0, 6) in mock mode", async () => {
    const { getBestSellerProducts } = await loadProductApi({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "mock",
      NEXT_PUBLIC_API_BASE_URL: undefined,
    })

    await expect(getBestSellerProducts()).resolves.toEqual(
      bestSellers.slice(0, 6)
    )
  })

  it("caches single product lookups for 30 seconds and preserves 404 -> undefined", async () => {
    const { getProductBySlugOrId } = await loadProductApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    fetchSpy.mockResolvedValueOnce(
      jsonResponse(
        {
          data: {
            id: 1,
            name: "HP M22F Monitor",
            slug: "hp-m22f",
            price: 20000,
            image: "https://cdn.example.test/p.jpg",
          },
        },
        200
      )
    )
    const product = await getProductBySlugOrId("hp-m22f")
    expect(product?.slug).toBe("hp-m22f")
    expect(fetchInit(fetchSpy, 0).next).toEqual({ revalidate: 30 })

    fetchSpy.mockResolvedValueOnce(jsonResponse({ message: "Not Found" }, 404))
    await expect(
      getProductBySlugOrId("missing-product")
    ).resolves.toBeUndefined()
  })

  it("does not memoize across separate calls outside a React render", async () => {
    const { getProductBySlugOrId } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        jsonResponse(
          {
            data: {
              id: 1,
              name: "First Response",
              slug: "same-slug",
              price: 100,
              image: "https://cdn.example.test/a.jpg",
            },
          },
          200
        )
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            data: {
              id: 2,
              name: "Second Response",
              slug: "same-slug",
              price: 200,
              image: "https://cdn.example.test/b.jpg",
            },
          },
          200
        )
      )

    const first = await getProductBySlugOrId("same-slug")
    const second = await getProductBySlugOrId("same-slug")

    expect(first?.title).toBe("First Response")
    expect(second?.title).toBe("Second Response")
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it("does not cache arbitrary user search terms", async () => {
    const { searchProducts } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ data: [] }, 200))
      )

    await searchProducts("intel")
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(fetchInit(fetchSpy, 0).next?.revalidate).toBeUndefined()

    await searchProducts("a")
    expect(fetchSpy).toHaveBeenCalledTimes(2)
    expect(fetchInit(fetchSpy, 1).next?.revalidate).toBeUndefined()
  })
})

describe("live product FAQs and reviews", () => {
  it("getProductFaqs uses live endpoint with revalidate 30 and returns empty on 404", async () => {
    const { getProductFaqs } = await loadProductApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ data: [{ id: 1, question: "Q?", answer: "A." }] }, 200)
    )
    await expect(getProductFaqs("my-slug")).resolves.toEqual([
      { id: 1, question: "Q?", answer: "A." },
    ])
    const init0 = (fetchSpy.mock.calls[0]?.[1] ?? {}) as RequestInit & {
      next?: { revalidate?: number }
    }
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain(
      "/products/my-slug/faqs"
    )
    expect(init0.next).toEqual({ revalidate: 30 })

    fetchSpy.mockResolvedValueOnce(jsonResponse({ message: "Not Found" }, 404))
    await expect(getProductFaqs("missing")).resolves.toEqual([])
  })

  it("getProductFaqs rethrows 500", async () => {
    const { getProductFaqs } = await loadProductApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ message: "Boom" }, 500)
    )
    await expect(getProductFaqs("x")).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
    })
  })

  it("getProductReviews uses live endpoint with revalidate 30, page query, and 404 fallback", async () => {
    const { getProductReviews } = await loadProductApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    fetchSpy.mockResolvedValueOnce(
      jsonResponse(
        {
          summary: { average: 5, count: 1, breakdown: [{ star: 5, total: 1 }] },
          data: [
            {
              name: "Test User",
              rating: 5,
              comment: "Nice",
              date: "2026-12-24",
            },
          ],
          meta: { current_page: 1, last_page: 2 },
        },
        200
      )
    )

    const page1 = await getProductReviews("my-slug")
    expect(page1.summary?.average).toBe(5)
    expect(page1.summary?.count).toBe(1)
    expect(page1.reviews[0].author).toBe("Test User")
    expect(page1.lastPage).toBe(2)

    const init0 = (fetchSpy.mock.calls[0]?.[1] ?? {}) as RequestInit & {
      next?: { revalidate?: number }
    }
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain(
      "/products/my-slug/reviews"
    )
    expect(String(fetchSpy.mock.calls[0]?.[0])).not.toContain("page=")
    expect(init0.next).toEqual({ revalidate: 30 })

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ data: [], meta: { current_page: 2, last_page: 2 } }, 200)
    )
    await getProductReviews("my-slug", 2)
    expect(String(fetchSpy.mock.calls[1]?.[0])).toContain("page=2")

    fetchSpy.mockResolvedValueOnce(jsonResponse({ message: "Not Found" }, 404))
    await expect(getProductReviews("missing")).resolves.toEqual({
      reviews: [],
      currentPage: 1,
      lastPage: 1,
    })
  })

  it("getProductReviews rethrows 500", async () => {
    const { getProductReviews } = await loadProductApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ message: "Boom" }, 500)
    )
    await expect(getProductReviews("x")).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
    })
  })

  it("returns mock FAQ/review data in mock mode", async () => {
    vi.resetModules()
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "mock")
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined)
    const { getProductFaqs, getProductReviews } =
      await import("@/lib/api/product.api")

    const faqs = await getProductFaqs("hp-15s-fq5786tu-core-i3-12th-gen-laptop")
    expect(Array.isArray(faqs)).toBe(true)

    const reviews = await getProductReviews(
      "hp-15s-fq5786tu-core-i3-12th-gen-laptop"
    )
    expect(reviews.currentPage).toBe(1)
    expect(Array.isArray(reviews.reviews)).toBe(true)
  })
})

describe("submitProductFaq / submitProductReview", () => {
  it("throws 401 without fetch when auth token is missing (FAQ)", async () => {
    const { submitProductFaq } = await loadProductApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")
    await expect(submitProductFaq("slug", "Hello?")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("throws 401 without fetch when auth token is missing (review)", async () => {
    const { submitProductReview } = await loadProductApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")
    await expect(
      submitProductReview("slug", { rating: 5, comment: "Nice" })
    ).rejects.toMatchObject({ name: "ApiError", status: 401 })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("posts FAQ with auth header, no-store, and trimmed payload", async () => {
    const localStorage = {
      getItem: () => "test-token",
      setItem: () => undefined,
      removeItem: () => undefined,
    }
    vi.stubGlobal("window", { localStorage })
    const { submitProductFaq } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ message: "  Submitted!  " }, 200))

    const res = await submitProductFaq("my-slug", "  Is this real?  ")
    expect(res.message).toBe("Submitted!")

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/products/my-slug/faqs")
    expect(init.method).toBe("POST")
    expect(init.cache).toBe("no-store")
    const headers = new Headers(init.headers)
    expect(headers.get("Authorization")).toBe("Bearer test-token")
    expect(JSON.parse(String(init.body))).toEqual({ question: "Is this real?" })
  })

  it("posts review with auth header, no-store, and payload", async () => {
    const localStorage = {
      getItem: () => "test-token",
      setItem: () => undefined,
      removeItem: () => undefined,
    }
    vi.stubGlobal("window", { localStorage })
    const { submitProductReview } = await loadProductApi(liveEnv())
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ message: "Thanks" }, 200))

    const res = await submitProductReview("my-slug", {
      rating: 5,
      comment: "  Great product  ",
    })
    expect(res.message).toBe("Thanks")

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/products/my-slug/reviews")
    expect(init.method).toBe("POST")
    expect(init.cache).toBe("no-store")
    const headers = new Headers(init.headers)
    expect(headers.get("Authorization")).toBe("Bearer test-token")
    expect(JSON.parse(String(init.body))).toEqual({
      rating: 5,
      comment: "Great product",
    })
  })

  it("propagates 422/403 API error messages", async () => {
    const localStorage = {
      getItem: () => "test-token",
      setItem: () => undefined,
      removeItem: () => undefined,
    }
    vi.stubGlobal("window", { localStorage })
    const { submitProductReview, submitProductFaq } =
      await loadProductApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ message: "Not eligible" }, 403)
    )
    await expect(
      submitProductReview("slug", { rating: 5, comment: "Hi" })
    ).rejects.toMatchObject({ status: 403, message: "Not eligible" })

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ message: "Invalid question" }, 422)
    )
    await expect(submitProductFaq("slug", "ok")).rejects.toMatchObject({
      status: 422,
      message: "Invalid question",
    })
  })

  it("validates inputs locally", async () => {
    const { submitProductFaq, submitProductReview } =
      await loadProductApi(liveEnv())
    await expect(submitProductFaq("slug", "   ")).rejects.toMatchObject({
      status: 422,
    })
    await expect(
      submitProductReview("slug", { rating: 6, comment: "x" })
    ).rejects.toMatchObject({ status: 422 })
    await expect(
      submitProductReview("slug", { rating: 5, comment: "   " })
    ).rejects.toMatchObject({ status: 422 })
  })

  it("returns mock success messages in mock mode", async () => {
    vi.resetModules()
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "mock")
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined)
    const { submitProductFaq, submitProductReview } =
      await import("@/lib/api/product.api")

    await expect(submitProductFaq("slug", "Q?")).resolves.toMatchObject({
      message: expect.stringMatching(/submitted/i),
    })
    await expect(
      submitProductReview("slug", { rating: 5, comment: "ok" })
    ).resolves.toMatchObject({
      message: expect.stringMatching(/approval/i),
    })
  })
})
