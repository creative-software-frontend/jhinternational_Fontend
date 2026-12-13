import { STORAGE_KEYS } from "@/lib/storageKeys"

/**
 * Base URL for the backend API.
 * Trailing slashes are stripped so paths can be joined predictably.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ?? ""

export const isApiConfigured = (): boolean => Boolean(API_BASE_URL)

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage?: boolean
  hasPrevPage?: boolean
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  meta?: PaginationMeta
}

export class ApiError extends Error {
  status: number
  errors?: Record<string, string[]>

  constructor(
    status: number,
    message: string,
    errors?: Record<string, string[]>
  ) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.errors = errors
  }
}

type QueryValue = string | number | boolean | undefined

export type ApiFetchOptions = RequestInit & {
  query?: Record<string, QueryValue>
  requiresAuth?: boolean
}

interface ApiErrorBody {
  message?: string
  errors?: Record<string, string[]>
}

function buildQueryString(query?: Record<string, QueryValue>): string {
  if (!query) return ""

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue
    params.set(key, String(value))
  }

  const serialized = params.toString()
  return serialized ? `?${serialized}` : ""
}

function readAuthToken(): string | null {
  if (typeof window === "undefined") return null

  try {
    return window.localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
  } catch {
    return null
  }
}

function resolveUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path

  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return `${API_BASE_URL}${normalizedPath}`
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * Typed fetch wrapper for the JH International v1 API.
 *
 * - Joins `path` with `NEXT_PUBLIC_API_BASE_URL`
 * - Serializes `query` parameters (undefined values are skipped)
 * - Adds `Content-Type: application/json` when a body is present
 * - Adds `Authorization: Bearer <token>` when `requiresAuth` is true and a
 *   token exists in the browser's localStorage
 * - Throws a typed `ApiError` for non-2xx responses
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiResponse<T>> {
  const { query, requiresAuth = false, headers, body, ...rest } = options

  const requestHeaders = new Headers(headers)
  requestHeaders.set("Accept", "application/json")

  if (
    body !== undefined &&
    body !== null &&
    !requestHeaders.has("Content-Type")
  ) {
    requestHeaders.set("Content-Type", "application/json")
  }

  if (requiresAuth) {
    const token = readAuthToken()
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`)
    }
  }

  const response = await fetch(
    `${resolveUrl(path)}${buildQueryString(query)}`,
    {
      ...rest,
      body,
      headers: requestHeaders,
    }
  )

  const payload = await parseResponseBody(response)

  if (!response.ok) {
    const errorBody = (payload ?? {}) as ApiErrorBody
    throw new ApiError(
      response.status,
      errorBody.message || response.statusText || "Request failed",
      errorBody.errors
    )
  }

  if (payload === null) {
    throw new ApiError(response.status, "Empty response body from API")
  }

  return payload as ApiResponse<T>
}
