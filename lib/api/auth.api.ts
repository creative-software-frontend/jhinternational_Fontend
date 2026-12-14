import { ApiError, apiFetch, isMockMode } from "./client"

export type OtpMode = "login" | "register"
export type OtpMethod = "mobile" | "email"

export interface SendOtpPayload {
  method: OtpMethod
  identifier: string
  mode: OtpMode
  fullName?: string
}

export interface SendOtpResponse {
  expiresInSeconds: number
  message: string
}

export interface VerifyOtpPayload {
  identifier: string
  otp: string
  fullName?: string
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

interface ApiSendOtpData {
  requestId?: string
  expiresIn?: number
  expiresInSeconds?: number
  maskedIdentifier?: string
  message?: string
}

interface ApiVerifyOtpData {
  token?: string
  accessToken?: string
  user: AuthUser
}

interface ApiLogoutData {
  loggedOut: boolean
}

function createMockUserId(): string {
  return `usr_${Math.random().toString(36).slice(2, 11)}`
}

/**
 * Requests an OTP for the supplied mobile number or email address.
 * In mock mode this resolves immediately with a friendly demo notice.
 */
export async function sendOtp(
  payload: SendOtpPayload
): Promise<SendOtpResponse> {
  if (isMockMode()) {
    return {
      expiresInSeconds: 120,
      message: "Demo OTP ready (enter any 4 digits).",
    }
  }

  let response;
  try {
    response = await apiFetch<ApiSendOtpData>("/auth/otp/send", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new ApiError(
        501,
        "OTP authentication endpoint is not available on the server yet. Please contact support or try again later."
      )
    }
    throw error
  }
  const data = response.data

  return {
    expiresInSeconds: data.expiresInSeconds ?? data.expiresIn ?? 120,
    message:
      data.message ??
      `OTP sent to ${data.maskedIdentifier ?? payload.identifier}.`,
  }
}

/**
 * Verifies an OTP and returns the authenticated session.
 * Mock mode accepts any four digits and issues a deterministic demo session.
 */
export async function verifyOtp(
  payload: VerifyOtpPayload
): Promise<VerifyOtpResponse> {
  if (isMockMode()) {
    return {
      user: {
        id: createMockUserId(),
        name: payload.fullName?.trim() || "Customer",
        identifier: payload.identifier,
      },
      accessToken: "mock-jwt-token",
    }
  }

  let response;
  try {
    response = await apiFetch<ApiVerifyOtpData>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new ApiError(
        501,
        "OTP authentication endpoint is not available on the server yet. Please contact support or try again later."
      )
    }
    throw error
  }
  const data = response.data
  const accessToken = data.accessToken ?? data.token

  if (!accessToken) {
    throw new ApiError(500, "Authentication token missing from API response.")
  }

  return {
    user: data.user,
    accessToken,
  }
}

/**
 * Returns the currently authenticated user when an API base URL is configured.
 * Mock mode has no server session, so it returns `null`.
 */
export async function getMe(): Promise<AuthUser | null> {
  if (isMockMode()) return null

  const response = await apiFetch<AuthUser>("/auth/me", { requiresAuth: true })
  return response.data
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
  })
}
