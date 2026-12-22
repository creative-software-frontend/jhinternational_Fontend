import { afterEach, describe, expect, it, vi } from "vitest"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

async function loadLiveDataApis() {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", "development")
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "live")
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test/api/v1")

  const [brands, filters] = await Promise.all([
    import("@/lib/api/brand.api"),
    import("@/lib/api/filter.api"),
  ])
  return { brands, filters }
}

describe("live data endpoints", () => {
  it("does not replace a missing brands response with static brands", async () => {
    const { brands } = await loadLiveDataApis()
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Not Found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    )

    await expect(brands.getBrands()).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    })
  })

  it("does not replace missing live filters with mock filters", async () => {
    const { filters } = await loadLiveDataApis()
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Not Found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    )

    await expect(filters.getFilters("monitors")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    })
  })
})
