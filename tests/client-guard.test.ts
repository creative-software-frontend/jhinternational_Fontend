import { afterEach, describe, expect, it, vi } from "vitest"

type GuardEnv = {
  NODE_ENV?: string
  NEXT_PUBLIC_DATA_MODE?: string
  NEXT_PUBLIC_API_BASE_URL?: string
}

/**
 * client.ts captures NEXT_PUBLIC_* values at module scope, so each scenario
 * needs a fresh module instance with the environment stubbed first.
 */
async function loadClientWithEnv(env: GuardEnv) {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", env.NODE_ENV)
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", env.NEXT_PUBLIC_DATA_MODE)
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", env.NEXT_PUBLIC_API_BASE_URL)
  return import("@/lib/api/client")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("isMockMode production guard", () => {
  it("throws explicitly when mock data is requested in production", async () => {
    const client = await loadClientWithEnv({
      NODE_ENV: "production",
      NEXT_PUBLIC_DATA_MODE: "mock",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    expect(() => client.isMockMode()).toThrowError(
      "NEXT_PUBLIC_DATA_MODE=mock is forbidden in production. Use the live API."
    )
  })

  it("defaults to live mode in development", async () => {
    const client = await loadClientWithEnv({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: undefined,
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    expect(client.isMockMode()).toBe(false)
    expect(client.isApiConfigured()).toBe(true)
  })

  it("enables mock mode in development only when explicitly requested", async () => {
    const client = await loadClientWithEnv({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: "MOCK",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
    })

    expect(client.isMockMode()).toBe(true)
    expect(client.isApiConfigured()).toBe(false)
  })
})

describe("apiFetch configuration guard", () => {
  it("throws ApiError(500) without fetching when NEXT_PUBLIC_API_BASE_URL is empty", async () => {
    const client = await loadClientWithEnv({
      NODE_ENV: "development",
      NEXT_PUBLIC_DATA_MODE: undefined,
      NEXT_PUBLIC_API_BASE_URL: undefined,
    })
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(client.apiFetch("/products")).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: expect.stringContaining(
        "NEXT_PUBLIC_API_BASE_URL is not configured"
      ),
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
