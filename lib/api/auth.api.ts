import { ApiError, apiFetch, getAuthToken, isMockMode } from "./client"

export type OtpMode = "login" | "register"
export type OtpMethod = "mobile" | "email"

export interface SendOtpPayload {
  method: OtpMethod
  identifier: string
  mode: OtpMode
  fullName?: string
}

export interface RequestOtpResponse {
  expiresInSeconds: number
  message: string
}

export interface VerifyOtpPayload {
  phone: string
  otp: string
}

export interface AuthUser {
  id: string
  name: string
  identifier: string
  role?: string
}

export interface VerifyOtpResponse {
  user: AuthUser
  accessToken: string
}

interface ApiLogoutData {
  loggedOut: boolean
}

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/
const OTP_REGEX = /^\d{4,8}$/
const DEFAULT_OTP_EXPIRES_SECONDS = 60

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function asTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function pickString(
  record: Record<string, unknown> | null,
  keys: string[]
): string | null {
  if (!record) return null
  for (const key of keys) {
    const value = asTrimmedString(record[key])
    if (value) return value
  }
  return null
}

function pickNumber(
  record: Record<string, unknown> | null,
  keys: string[]
): number | null {
  if (!record) return null
  for (const key of keys) {
    const value = record[key]
    if (typeof value === "number" && Number.isFinite(value)) return value
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value)
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return null
}

function normalizeExpiresInSeconds(value: number | null): number {
  if (value === null || value <= 0) return DEFAULT_OTP_EXPIRES_SECONDS
  return Math.round(value)
}

function getFieldErrorMessage(error: ApiError, field: string): string | null {
  const fieldError = error.errors?.[field]?.[0]
  if (typeof fieldError === "string" && fieldError.trim())
    return fieldError.trim()
  if (typeof error.message === "string" && error.message.trim())
    return error.message.trim()
  return null
}

export function normalizeBdPhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, "").trim()
  if (!cleaned) return null

  let candidate = cleaned
  if (candidate.startsWith("+880")) {
    candidate = `0${candidate.slice(4)}`
  } else if (candidate.startsWith("880")) {
    candidate = `0${candidate.slice(3)}`
  }

  return BD_PHONE_REGEX.test(candidate) ? candidate : null
}

function requireValidBdPhone(phone: string): string {
  const normalized = normalizeBdPhone(phone)
  if (!normalized) {
    throw new ApiError(
      422,
      "Please enter a valid 11-digit Bangladesh mobile number (e.g. 017XXXXXXXX)."
    )
  }
  return normalized
}

function requireValidOtp(otp: string): string {
  const trimmed = otp.trim()
  if (!OTP_REGEX.test(trimmed)) {
    throw new ApiError(422, "Please enter a valid OTP code (4 to 8 digits).")
  }
  return trimmed
}

function extractAuthUser(
  value: unknown,
  fallbackIdentifier: string
): AuthUser | null {
  const record = isRecord(value) ? value : null
  if (!record) return null

  const nestedUser = isRecord(record.user) ? record.user : null
  const source = nestedUser ?? record
  const hasUserShape =
    nestedUser !== null ||
    "id" in source ||
    "name" in source ||
    "phone" in source ||
    "email" in source ||
    "identifier" in source

  if (!hasUserShape) return null

  const idValue = source.id
  let id: string | null = null
  if (typeof idValue === "string" && idValue.trim()) {
    id = idValue.trim()
  } else if (typeof idValue === "number" && Number.isFinite(idValue)) {
    id = String(idValue)
  }

  const nameValue = source.name
  const name = typeof nameValue === "string" ? nameValue.trim() : ""
  const identifier =
    pickString(source, ["phone", "identifier", "email"]) ?? fallbackIdentifier
  const role = pickString(source, ["role"]) ?? undefined

  return {
    id: id ?? fallbackIdentifier,
    name,
    identifier,
    ...(role ? { role } : {}),
  }
}

function extractAccessToken(
  root: Record<string, unknown> | null,
  data: Record<string, unknown> | null
): string | null {
  return (
    pickString(data, ["access_token", "accessToken", "token"]) ??
    pickString(root, ["access_token", "accessToken", "token"])
  )
}

/**
 * Requests a phone OTP from the live backend.
 * In mock mode this resolves immediately with a friendly demo notice.
 */
export async function requestOtp(phone: string): Promise<RequestOtpResponse> {
  const normalized = requireValidBdPhone(phone)

  if (isMockMode()) {
    return {
      expiresInSeconds: DEFAULT_OTP_EXPIRES_SECONDS,
      message: "Demo OTP ready (enter any 4–8 digits).",
    }
  }

  const response = await apiFetch<unknown>("/auth/otp/request", {
    method: "POST",
    cache: "no-store",
    body: JSON.stringify({ phone: normalized }),
  })

  const root = isRecord(response) ? response : null
  const data = isRecord(root?.data) ? root.data : null
  const expiresInSeconds = normalizeExpiresInSeconds(
    pickNumber(data, [
      "expires_in_seconds",
      "expiresInSeconds",
      "expires_in",
      "expiresIn",
    ]) ??
      pickNumber(root, [
        "expires_in_seconds",
        "expiresInSeconds",
        "expires_in",
        "expiresIn",
      ])
  )
  const message =
    pickString(data, ["message"]) ??
    pickString(root, ["message"]) ??
    "OTP sent to your mobile number."

  return { expiresInSeconds, message }
}

function toVerifyOtpError(error: unknown): unknown {
  if (error instanceof ApiError) {
    const otpMessage = getFieldErrorMessage(error, "otp")
    if (error.status === 422 && otpMessage) {
      return new ApiError(error.status, otpMessage, error.errors)
    }
  }
  return error
}

/**
 * Verifies a phone OTP and returns the authenticated session.
 * Mock mode accepts any 4-8 digits and issues a deterministic demo session.
 */
export async function verifyOtp(
  payload: VerifyOtpPayload
): Promise<VerifyOtpResponse> {
  const normalized = requireValidBdPhone(payload.phone)
  const otp = requireValidOtp(payload.otp)

  if (isMockMode()) {
    return {
      user: {
        id: "mock-user",
        name: "",
        identifier: normalized,
      },
      accessToken: "mock-otp-token",
    }
  }

  let response: unknown
  try {
    response = await apiFetch<unknown>("/auth/otp/verify", {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({ phone: normalized, otp }),
    })
  } catch (error) {
    throw toVerifyOtpError(error)
  }

  const root = isRecord(response) ? response : null
  const data = isRecord(root?.data) ? root.data : null
  const accessToken = extractAccessToken(root, data)

  if (!accessToken) {
    throw new ApiError(500, "Authentication token missing from API response.")
  }

  const user = extractAuthUser(data, normalized) ??
    extractAuthUser(root, normalized) ?? {
      id: normalized,
      name: "",
      identifier: normalized,
    }

  return {
    user,
    accessToken,
  }
}

/**
 * Returns the currently authenticated user when an API base URL is configured.
 * Mock mode has no server session, so it returns `null`.
 */
export async function getMe(): Promise<AuthUser | null> {
  if (isMockMode()) return null

  const response = await apiFetch<unknown>("/auth/me", {
    requiresAuth: true,
    cache: "no-store",
  })

  const root = isRecord(response) ? response : null
  const data = isRecord(root?.data) ? root.data : null
  const user = extractAuthUser(data, "") ?? extractAuthUser(root, "")
  return user
}

/**
 * Updates the authenticated user's display name.
 * Mock mode returns `null` (caller updates local state) to keep local auth flow clean.
 */
export async function updateProfileName(
  name: string
): Promise<AuthUser | null> {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new ApiError(422, "Please enter your full name.")
  }
  if (trimmed.length > 100) {
    throw new ApiError(422, "Name must be 100 characters or fewer.")
  }

  if (isMockMode()) return null

  const token = getAuthToken()
  if (!token) {
    throw new ApiError(401, "Please sign in to update your profile.")
  }

  const response = await apiFetch<unknown>("/auth/me", {
    method: "PATCH",
    requiresAuth: true,
    cache: "no-store",
    body: JSON.stringify({ name: trimmed }),
  })

  const root = isRecord(response) ? response : null
  const data = isRecord(root?.data) ? root.data : null
  return extractAuthUser(data, "") ?? extractAuthUser(root, "")
}

/**
 * Invalidates the server session when an API base URL is configured.
 * Mock mode is a safe no-op because the local AuthContext clears storage.
 */
export async function logout(): Promise<void> {
  if (isMockMode()) return

  await apiFetch<ApiLogoutData>("/auth/logout", {
    method: "POST",
    requiresAuth: true,
    cache: "no-store",
  })
}
