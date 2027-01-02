import { ApiError, apiFetch, isMockMode } from "./client"

export const IT_SOLUTION_ICON_KEYS = [
  "laptop",
  "network",
  "database",
  "video",
  "phone",
  "printer",
  "copy",
  "zap",
  "shield",
  "wrench",
] as const

export type ItSolutionIconKey = (typeof IT_SOLUTION_ICON_KEYS)[number]

export interface ItSolutionServiceDto {
  id: number | string
  slug: string
  title: string
  summary: string | null
  icon: string | null
  sort_order: number | null
  is_active: boolean | null
  items: string[]
}

export interface ItSolutionsPageDto {
  eyebrow: string | null
  title: string | null
  subtitle: string | null
  cta_label: string | null
  cta_url: string | null
  services: ItSolutionServiceDto[]
}

export interface ResolvedItSolutionService {
  id: number | string
  slug: string
  title: string
  summary: string | null
  icon: ItSolutionIconKey
  sortOrder: number | null
  items: string[]
}

export type ItSolutionsStatus = "ready" | "empty" | "unavailable"

export interface ResolvedItSolutionsPage {
  eyebrow: string | null
  title: string | null
  subtitle: string | null
  ctaLabel: string | null
  ctaUrl: string | null
  services: ResolvedItSolutionService[]
  status: ItSolutionsStatus
}

const ICON_KEY_SET = new Set<string>(IT_SOLUTION_ICON_KEYS)
const CTA_URL_SCHEME = /^(https?:\/\/|tel:|mailto:)/i
const UNSAFE_URL_CONTROL_CHARS = /[\u0000-\u001f\u007f]/
const UNSAFE_URL_CHARS = /[\s\\]/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isIconKey(value: string): value is ItSolutionIconKey {
  return ICON_KEY_SET.has(value)
}

function trimToNull(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed || null
}

function normalizeSortOrder(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function normalizeIcon(value: unknown): ItSolutionIconKey {
  if (typeof value !== "string") return "wrench"
  const normalized = value.trim().toLowerCase()
  return isIconKey(normalized) ? normalized : "wrench"
}

function normalizeItems(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const result: string[] = []
  for (const entry of value) {
    if (typeof entry !== "string") continue
    const trimmed = entry.trim()
    if (trimmed) result.push(trimmed)
  }
  return result
}

export function slugifyServiceTitle(value: string): string {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function uniqueSlug(candidate: string, used: Map<string, number>): string {
  const base = candidate || "service"
  const count = used.get(base) ?? 0
  used.set(base, count + 1)
  return count === 0 ? base : `${base}-${count + 1}`
}

/**
 * Allows only safe relative paths (single leading slash) and http(s), tel,
 * or mailto URLs without whitespace, control characters, or backslashes.
 */
export function isSafeCtaUrl(value: unknown): string | null {
  if (typeof value !== "string") return null
  if (UNSAFE_URL_CONTROL_CHARS.test(value)) return null
  const trimmed = value.trim()
  if (!trimmed || UNSAFE_URL_CHARS.test(trimmed)) return null

  if (trimmed.startsWith("/")) {
    return trimmed.startsWith("//") ? null : trimmed
  }

  if (!CTA_URL_SCHEME.test(trimmed)) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.hostname.length > 0 && !parsed.username && !parsed.password
        ? trimmed
        : null
    }
    if (parsed.protocol === "tel:" || parsed.protocol === "mailto:") {
      return parsed.pathname.length > 0 ? trimmed : null
    }
  } catch {
    return null
  }

  return null
}

export function emptyItSolutions(
  status: "empty" | "unavailable"
): ResolvedItSolutionsPage {
  return {
    eyebrow: null,
    title: null,
    subtitle: null,
    ctaLabel: null,
    ctaUrl: null,
    services: [],
    status,
  }
}

/**
 * Defensively adapts the unconfirmed `/it-solutions` payload. Never injects
 * fallback service data: an unusable payload resolves to `status: "empty"`.
 */
export function adaptItSolutions(raw: unknown): ResolvedItSolutionsPage {
  const source =
    isRecord(raw) && !("services" in raw) && isRecord(raw.data) ? raw.data : raw

  if (!isRecord(source)) return emptyItSolutions("empty")

  const rawServices = Array.isArray(source.services) ? source.services : []
  const usedSlugs = new Map<string, number>()

  const services: ResolvedItSolutionService[] = []

  for (const entry of rawServices) {
    if (!isRecord(entry)) continue
    const title = trimToNull(entry.title)
    if (!title) continue
    if (entry.is_active === false) continue

    const rawSlug = trimToNull(entry.slug)
    const slug = uniqueSlug(slugifyServiceTitle(rawSlug ?? title), usedSlugs)

    const rawId = entry.id
    const id =
      typeof rawId === "number" && Number.isFinite(rawId)
        ? rawId
        : typeof rawId === "string" && rawId.trim()
          ? rawId.trim()
          : slug

    services.push({
      id,
      slug,
      title,
      summary: trimToNull(entry.summary),
      icon: normalizeIcon(entry.icon),
      sortOrder: normalizeSortOrder(entry.sort_order),
      items: normalizeItems(entry.items),
    })
  }

  services.sort((a, b) => {
    const aOrder = a.sortOrder ?? Number.MAX_SAFE_INTEGER
    const bOrder = b.sortOrder ?? Number.MAX_SAFE_INTEGER
    if (aOrder !== bOrder) return aOrder - bOrder
    return 0
  })

  return {
    eyebrow: trimToNull(source.eyebrow),
    title: trimToNull(source.title),
    subtitle: trimToNull(source.subtitle),
    ctaLabel: trimToNull(source.cta_label ?? source.ctaLabel),
    ctaUrl: isSafeCtaUrl(source.cta_url ?? source.ctaUrl),
    services,
    status: services.length > 0 ? "ready" : "empty",
  }
}

export async function getItSolutions(): Promise<ResolvedItSolutionsPage> {
  // if (true) {
  if (!isMockMode()) {
    const { MOCK_IT_SOLUTIONS_DTO } =
      await import("@/lib/data/it-solutions.mock")
    return adaptItSolutions(MOCK_IT_SOLUTIONS_DTO)
  }

  try {
    const response = await apiFetch<ItSolutionsPageDto | null>(
      "/it-solutions",
      {
        next: { revalidate: 60 },
      }
    )
    return adaptItSolutions(response.data)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return emptyItSolutions("empty")
    }
    console.warn("[it-solution] Failed to load IT solutions:", error)
    return emptyItSolutions("unavailable")
  }
}
