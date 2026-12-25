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

/**
 * client.ts captures NEXT_PUBLIC_* values at module scope, so each scenario
 * needs a fresh module instance with the environment stubbed first.
 */
async function loadJobApi(env: ApiEnv) {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", env.NODE_ENV)
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", env.NEXT_PUBLIC_DATA_MODE)
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", env.NEXT_PUBLIC_API_BASE_URL)
  return import("@/lib/api/job.api")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("adaptLiveJobList", () => {
  it("returns [] for empty, null, non-array and title-less payloads", async () => {
    const { adaptLiveJobList } = await loadJobApi(LIVE_ENV)

    expect(adaptLiveJobList([])).toEqual([])
    expect(adaptLiveJobList(null)).toEqual([])
    expect(adaptLiveJobList("jobs")).toEqual([])
    expect(adaptLiveJobList({ data: [] })).toEqual([])
    expect(adaptLiveJobList({ data: { title: "Not a list" } })).toEqual([])
    expect(
      adaptLiveJobList([
        null,
        "not-an-object",
        42,
        {},
        { title: "   " },
        { title: null },
        { department: "Sales" },
      ])
    ).toEqual([])
  })

  it("normalizes valid jobs including snake_case aliases", async () => {
    const { adaptLiveJobList } = await loadJobApi(LIVE_ENV)

    expect(
      adaptLiveJobList({
        data: [
          {
            id: 7,
            title: "  Network Engineer ",
            slug: " network-engineer ",
            department: "  IT ",
            location: "  Dhaka ",
            employment_type: "  Full-time ",
            experience: "  2+ years ",
            short_description: "  Maintain networks  ",
            application_deadline: "  2026-12-31 ",
          },
          {
            title: "Designer",
            slug: "designer",
            type: "Contract",
            description: "UI work",
            deadline: "2027-01-10",
          },
        ],
      })
    ).toEqual([
      {
        id: 7,
        slug: "network-engineer",
        title: "Network Engineer",
        department: "IT",
        location: "Dhaka",
        type: "Full-time",
        experience: "2+ years",
        description: "Maintain networks",
        deadline: "2026-12-31",
      },
      {
        id: "designer",
        slug: "designer",
        title: "Designer",
        type: "Contract",
        description: "UI work",
        deadline: "2027-01-10",
      },
    ])
  })

  it("derives an index-based id only for titled items without id/slug", async () => {
    const { adaptLiveJobList } = await loadJobApi(LIVE_ENV)

    expect(adaptLiveJobList([{ title: "First" }, { title: "Second" }])).toEqual(
      [
        { id: "0", title: "First" },
        { id: "1", title: "Second" },
      ]
    )
  })
})

describe("getJobs", () => {
  it("calls /jobs in live mode and returns normalized jobs", async () => {
    const { getJobs } = await loadJobApi(LIVE_ENV)
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          message: "Job posts retrieved successfully",
          data: [{ id: 1, title: "Developer" }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    )

    await expect(getJobs()).resolves.toEqual([{ id: 1, title: "Developer" }])
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/jobs",
      expect.objectContaining({ cache: "no-store" })
    )
  })

  it("propagates network errors without returning fake jobs", async () => {
    const { getJobs } = await loadJobApi(LIVE_ENV)
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"))

    await expect(getJobs()).rejects.toThrow("network down")
  })

  it("propagates non-2xx ApiError without returning fake jobs", async () => {
    const { getJobs } = await loadJobApi(LIVE_ENV)
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Server Error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })
    )

    await expect(getJobs()).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
    })
  })

  it("returns [] in mock mode without fetching", async () => {
    const { getJobs } = await loadJobApi({
      ...LIVE_ENV,
      NEXT_PUBLIC_DATA_MODE: "mock",
    })
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(getJobs()).resolves.toEqual([])
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
