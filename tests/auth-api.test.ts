import { afterEach, describe, expect, it, vi } from "vitest"

type GuardEnv = {
  NODE_ENV?: string
  NEXT_PUBLIC_DATA_MODE?: string
  NEXT_PUBLIC_API_BASE_URL?: string
}

async function loadAuthApi(env: GuardEnv) {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", env.NODE_ENV)
  vi.stubEnv("NEXT_PUBLIC_DATA_MODE", env.NEXT_PUBLIC_DATA_MODE)
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", env.NEXT_PUBLIC_API_BASE_URL)
  return import("@/lib/api/auth.api")
}

function liveEnv(): GuardEnv {
  return {
    NODE_ENV: "development",
    NEXT_PUBLIC_DATA_MODE: "live",
    NEXT_PUBLIC_API_BASE_URL: "https://api.example.test/api/v1",
  }
}

function mockEnv(): GuardEnv {
  return {
    NODE_ENV: "development",
    NEXT_PUBLIC_DATA_MODE: "mock",
    NEXT_PUBLIC_API_BASE_URL: undefined,
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

function stubAuthToken(token: string | null) {
  const localStorage = {
    getItem: () => token,
    setItem: () => undefined,
    removeItem: () => undefined,
  }
  vi.stubGlobal("window", { localStorage })
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("normalizeBdPhone", () => {
  it("normalizes valid BD phone formats", async () => {
    const { normalizeBdPhone } = await loadAuthApi(liveEnv())

    expect(normalizeBdPhone("01712345678")).toBe("01712345678")
    expect(normalizeBdPhone("+8801712345678")).toBe("01712345678")
    expect(normalizeBdPhone("8801712345678")).toBe("01712345678")
    expect(normalizeBdPhone(" 017-1234 5678 ")).toBe("01712345678")
    expect(normalizeBdPhone("(+880) 1712-345678")).toBe("01712345678")
  })

  it("rejects invalid phone values", async () => {
    const { normalizeBdPhone } = await loadAuthApi(liveEnv())

    expect(normalizeBdPhone("")).toBeNull()
    expect(normalizeBdPhone("01234567890")).toBeNull()
    expect(normalizeBdPhone("0171234567")).toBeNull()
    expect(normalizeBdPhone("017123456789")).toBeNull()
    expect(normalizeBdPhone("not-a-phone")).toBeNull()
    expect(normalizeBdPhone("+8811712345678")).toBeNull()
  })
})

describe("requestOtp", () => {
  it("rejects invalid phone locally without fetch", async () => {
    const { requestOtp } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(requestOtp("123")).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("posts to /auth/otp/request and parses response", async () => {
    const { requestOtp } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        message: "OTP sent.",
        data: { expires_in_seconds: 120 },
      })
    )

    const result = await requestOtp("+8801712345678")

    expect(result).toEqual({
      expiresInSeconds: 120,
      message: "OTP sent.",
    })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/auth/otp/request")
    expect(init.method).toBe("POST")
    expect(init.cache).toBe("no-store")
    expect(JSON.parse(String(init.body))).toEqual({ phone: "01712345678" })
  })

  it("parses alternative expires/message shapes and clamps invalid expiry", async () => {
    const { requestOtp } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ data: { expiresIn: 0, message: "  Code sent  " } })
    )

    await expect(requestOtp("01712345678")).resolves.toEqual({
      expiresInSeconds: 60,
      message: "Code sent",
    })
  })

  it("propagates 422 and 429 API errors", async () => {
    const { requestOtp } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ message: "The phone field format is invalid." }, 422)
    )
    await expect(requestOtp("01712345678")).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "The phone field format is invalid.",
    })

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ message: "Too many requests" }, 429)
    )
    await expect(requestOtp("01712345678")).rejects.toMatchObject({
      name: "ApiError",
      status: 429,
      message: "Too many requests",
    })
  })

  it("returns mock response in mock mode", async () => {
    const { requestOtp } = await loadAuthApi(mockEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(requestOtp("01712345678")).resolves.toEqual({
      expiresInSeconds: 60,
      message: "Demo OTP ready (enter any 4–8 digits).",
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe("verifyOtp", () => {
  it("rejects invalid phone or OTP locally without fetch", async () => {
    const { verifyOtp } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(
      verifyOtp({ phone: "bad", otp: "1234" })
    ).rejects.toMatchObject({
      status: 422,
    })
    await expect(
      verifyOtp({ phone: "01712345678", otp: "12ab" })
    ).rejects.toMatchObject({
      status: 422,
    })
    await expect(
      verifyOtp({ phone: "01712345678", otp: "123" })
    ).rejects.toMatchObject({
      status: 422,
    })
    await expect(
      verifyOtp({ phone: "01712345678", otp: "123456789" })
    ).rejects.toMatchObject({
      status: 422,
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("posts to /auth/otp/verify and parses token/user shape", async () => {
    const { verifyOtp } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        token: "jwt-1",
        user: { id: 99, name: "Rasel", phone: "01712345678" },
      })
    )

    const result = await verifyOtp({ phone: "01712345678", otp: "123456" })

    expect(result).toEqual({
      accessToken: "jwt-1",
      user: { id: "99", name: "Rasel", identifier: "01712345678" },
    })
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/auth/otp/verify")
    expect(init.method).toBe("POST")
    expect(init.cache).toBe("no-store")
    expect(JSON.parse(String(init.body))).toEqual({
      phone: "01712345678",
      otp: "123456",
    })
  })

  it("parses access_token and nested data.accessToken shapes", async () => {
    const { verifyOtp } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({
        access_token: "jwt-2",
        user: { id: "u2", name: "", email: "u@example.com" },
      })
    )
    await expect(
      verifyOtp({ phone: "01712345678", otp: "1234" })
    ).resolves.toEqual({
      accessToken: "jwt-2",
      user: { id: "u2", name: "", identifier: "u@example.com" },
    })

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({
        data: {
          accessToken: "jwt-3",
          user: { id: 3, name: "Name", identifier: "01712345678" },
        },
      })
    )
    await expect(
      verifyOtp({ phone: "01712345678", otp: "12345678" })
    ).resolves.toEqual({
      accessToken: "jwt-3",
      user: { id: "3", name: "Name", identifier: "01712345678" },
    })
  })

  it("preserves empty name and falls back identifier to normalized phone", async () => {
    const { verifyOtp } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        data: {
          token: "jwt-4",
          user: { id: 4, name: "   " },
        },
      })
    )

    await expect(
      verifyOtp({ phone: "+8801712345678", otp: "9999" })
    ).resolves.toEqual({
      accessToken: "jwt-4",
      user: { id: "4", name: "", identifier: "01712345678" },
    })
  })

  it("throws 500 when token is missing", async () => {
    const { verifyOtp } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ data: { user: { id: 1, name: "A" } } })
    )

    await expect(
      verifyOtp({ phone: "01712345678", otp: "1234" })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: "Authentication token missing from API response.",
    })
  })

  it("propagates backend 422", async () => {
    const { verifyOtp } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          message: "The otp field is required.",
          errors: { otp: ["The otp field is required."] },
        },
        422
      )
    )

    await expect(
      verifyOtp({ phone: "01712345678", otp: "1234" })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "The otp field is required.",
    })
  })

  it("returns mock session in mock mode", async () => {
    const { verifyOtp } = await loadAuthApi(mockEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(
      verifyOtp({ phone: "01712345678", otp: "1234" })
    ).resolves.toEqual({
      accessToken: "mock-otp-token",
      user: {
        id: "mock-user",
        name: "",
        identifier: "01712345678",
      },
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe("updateProfileName", () => {
  it("rejects empty or too-long names locally", async () => {
    const { updateProfileName } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(updateProfileName("   ")).rejects.toMatchObject({
      status: 422,
    })
    await expect(updateProfileName("a".repeat(101))).rejects.toMatchObject({
      status: 422,
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("throws 401 without fetch when token is missing", async () => {
    const { updateProfileName } = await loadAuthApi(liveEnv())
    stubAuthToken(null)
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(updateProfileName("Rasel")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("patches /auth/me and parses user shapes", async () => {
    const { updateProfileName } = await loadAuthApi(liveEnv())
    stubAuthToken("test-token")
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({ data: { id: 7, name: "Rasel", phone: "01712345678" } })
    )
    await expect(updateProfileName("  Rasel  ")).resolves.toEqual({
      id: "7",
      name: "Rasel",
      identifier: "01712345678",
    })

    let [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/auth/me")
    expect(init.method).toBe("PATCH")
    expect(init.cache).toBe("no-store")
    const headers = new Headers(init.headers)
    expect(headers.get("Authorization")).toBe("Bearer test-token")
    expect(JSON.parse(String(init.body))).toEqual({ name: "Rasel" })

    fetchSpy.mockResolvedValueOnce(
      jsonResponse({
        user: { id: "u8", name: "Rasel", identifier: "01712345678" },
      })
    )
    await expect(updateProfileName("Rasel")).resolves.toEqual({
      id: "u8",
      name: "Rasel",
      identifier: "01712345678",
    })

    fetchSpy.mockResolvedValueOnce(jsonResponse({ message: "Updated" }))
    await expect(updateProfileName("Rasel")).resolves.toBeNull()

    ;[url, init] = fetchSpy.mock.calls[2] as [string, RequestInit]
    expect(String(url)).toContain("/auth/me")
  })

  it("returns null in mock mode", async () => {
    const { updateProfileName } = await loadAuthApi(mockEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(updateProfileName("Rasel")).resolves.toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe("normalizeEmail", () => {
  it("trims and lowercases valid email addresses", async () => {
    const { normalizeEmail } = await loadAuthApi(liveEnv())

    expect(normalizeEmail("  User.Name@Example.COM ")).toBe(
      "user.name@example.com"
    )
    expect(normalizeEmail("a+b@sub.domain.co")).toBe("a+b@sub.domain.co")
  })

  it("rejects invalid email addresses", async () => {
    const { normalizeEmail } = await loadAuthApi(liveEnv())

    expect(normalizeEmail("")).toBeNull()
    expect(normalizeEmail("   ")).toBeNull()
    expect(normalizeEmail("not-an-email")).toBeNull()
    expect(normalizeEmail("user@localhost")).toBeNull()
    expect(normalizeEmail("user @example.com")).toBeNull()
    expect(normalizeEmail(`${"a".repeat(250)}@example.com`)).toBeNull()
  })
})

describe("loginWithEmail", () => {
  it("rejects invalid email or empty password locally without fetch", async () => {
    const { loginWithEmail } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(
      loginWithEmail({ email: "not-an-email", password: "password123" })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "Please enter a valid email address.",
    })
    await expect(
      loginWithEmail({ email: "user@example.com", password: "   " })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "Please enter your password.",
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("posts to /auth/email/login with expected fields and headers", async () => {
    const { loginWithEmail } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        access_token: "jwt-login",
        user: { id: 12, name: "Rasel", email: "user@example.com" },
      })
    )

    const result = await loginWithEmail({
      email: "  User@Example.com ",
      password: "short-existing-password",
    })

    expect(result).toEqual({
      accessToken: "jwt-login",
      user: {
        id: "12",
        name: "Rasel",
        identifier: "user@example.com",
      },
    })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/auth/email/login")
    expect(init.method).toBe("POST")
    expect(init.cache).toBe("no-store")
    const headers = new Headers(init.headers)
    expect(headers.get("Accept")).toBe("application/json")
    expect(headers.get("Content-Type")).toBe("application/json")
    expect(headers.get("Authorization")).toBeNull()
    expect(JSON.parse(String(init.body))).toEqual({
      email: "user@example.com",
      password: "short-existing-password",
    })
  })

  it("parses nested data.accessToken and data.user response shapes", async () => {
    const { loginWithEmail } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        data: {
          accessToken: "jwt-nested",
          user: { id: "u-7", name: "  ", identifier: "someone@example.com" },
        },
      })
    )

    await expect(
      loginWithEmail({ email: "other@example.com", password: "secret123" })
    ).resolves.toEqual({
      accessToken: "jwt-nested",
      user: {
        id: "u-7",
        name: "",
        identifier: "someone@example.com",
      },
    })
  })

  it("maps 422 field errors", async () => {
    const { loginWithEmail } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          message: "The provided credentials are incorrect.",
          errors: { email: ["The provided credentials are incorrect."] },
        },
        422
      )
    )

    await expect(
      loginWithEmail({ email: "user@example.com", password: "wrongpass" })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "The provided credentials are incorrect.",
      errors: { email: ["The provided credentials are incorrect."] },
    })
  })

  it("throws 500 when token is missing", async () => {
    const { loginWithEmail } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ user: { id: 1, name: "A", email: "user@example.com" } })
    )

    await expect(
      loginWithEmail({ email: "user@example.com", password: "password123" })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: "Authentication token missing from API response.",
    })
  })

  it("returns a mock session without fetch in mock mode", async () => {
    const { loginWithEmail } = await loadAuthApi(mockEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(
      loginWithEmail({ email: " Demo@Example.com ", password: "any" })
    ).resolves.toEqual({
      accessToken: "mock-email-token",
      user: { id: "mock-user", name: "", identifier: "demo@example.com" },
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe("registerWithEmail", () => {
  it("rejects invalid name, email, short password, or mismatched confirmation without fetch", async () => {
    const { registerWithEmail } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")
    const valid = {
      name: "Rasel",
      email: "user@example.com",
      password: "password123",
      passwordConfirmation: "password123",
    }

    await expect(
      registerWithEmail({ ...valid, name: "  " })
    ).rejects.toMatchObject({ status: 422 })
    await expect(
      registerWithEmail({ ...valid, name: "a".repeat(101) })
    ).rejects.toMatchObject({ status: 422 })
    await expect(
      registerWithEmail({ ...valid, email: "bad-email" })
    ).rejects.toMatchObject({ status: 422 })
    await expect(
      registerWithEmail({ ...valid, password: "1234567" })
    ).rejects.toMatchObject({
      status: 422,
      message: "Password must be at least 8 characters.",
    })
    await expect(
      registerWithEmail({ ...valid, passwordConfirmation: "different123" })
    ).rejects.toMatchObject({
      status: 422,
      message: "Passwords do not match.",
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("posts to /auth/email/register with password_confirmation and parses response", async () => {
    const { registerWithEmail } = await loadAuthApi(liveEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        data: {
          token: "jwt-register",
          user: { id: 25, name: "Rasel", email: "user@example.com" },
        },
      })
    )

    const result = await registerWithEmail({
      name: "  Rasel  ",
      email: "  User@Example.com ",
      password: "password123",
      passwordConfirmation: "password123",
    })

    expect(result).toEqual({
      accessToken: "jwt-register",
      user: { id: "25", name: "Rasel", identifier: "user@example.com" },
    })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit]
    expect(String(url)).toContain("/auth/email/register")
    expect(init.method).toBe("POST")
    expect(init.cache).toBe("no-store")
    const headers = new Headers(init.headers)
    expect(headers.get("Accept")).toBe("application/json")
    expect(headers.get("Content-Type")).toBe("application/json")
    expect(headers.get("Authorization")).toBeNull()
    expect(JSON.parse(String(init.body))).toEqual({
      name: "Rasel",
      email: "user@example.com",
      password: "password123",
      password_confirmation: "password123",
    })
  })

  it("maps 422 field errors", async () => {
    const { registerWithEmail } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse(
        {
          message: "The email has already been taken. (and 1 more error)",
          errors: {
            email: ["The email has already been taken."],
            password: ["The password field confirmation does not match."],
          },
        },
        422
      )
    )

    await expect(
      registerWithEmail({
        name: "Rasel",
        email: "user@example.com",
        password: "password123",
        passwordConfirmation: "password123",
      })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 422,
      message: "The email has already been taken.",
      errors: {
        email: ["The email has already been taken."],
        password: ["The password field confirmation does not match."],
      },
    })
  })

  it("throws 500 when token is missing", async () => {
    const { registerWithEmail } = await loadAuthApi(liveEnv())
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ user: { id: 1, name: "A", email: "user@example.com" } })
    )

    await expect(
      registerWithEmail({
        name: "Rasel",
        email: "user@example.com",
        password: "password123",
        passwordConfirmation: "password123",
      })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 500,
      message: "Authentication token missing from API response.",
    })
  })

  it("returns a mock session with the provided name without fetch", async () => {
    const { registerWithEmail } = await loadAuthApi(mockEnv())
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    await expect(
      registerWithEmail({
        name: "  Rasel  ",
        email: " Demo@Example.com ",
        password: "password123",
        passwordConfirmation: "password123",
      })
    ).resolves.toEqual({
      accessToken: "mock-email-token",
      user: {
        id: "mock-user",
        name: "Rasel",
        identifier: "demo@example.com",
      },
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
