import { PC_CATEGORIES, CC_CATEGORIES } from "@/lib/data/Categories.data"
import type { Product } from "@/lib/data/types"
import { apiFetch, ApiError, isMockMode } from "./client"
import { adaptLiveProductList } from "./adapters/product.adapter"

export interface BuilderCategorySummary {
  id?: number | string
  name: string
  slug: string
  icon?: string | null
  image?: string | null
  sort_order?: number | null
  products_count?: number | null
  required?: boolean
}

export interface PcCompatibilityResult {
  compatible: boolean
  errors: string[]
  warnings: string[]
  estimated_watt: number
  total_price: number
}

type BuilderType = "pc" | "cc"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function extractItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (isRecord(payload)) {
    if (Array.isArray(payload.data)) return payload.data
  }
  return []
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === "string")
}

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

function fallbackCategories(type: BuilderType): BuilderCategorySummary[] {
  if (type === "pc") {
    return PC_CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      required: c.required,
    }))
  }
  return CC_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    required: c.required,
  }))
}

/**
 * GET /builders/{type}/categories
 * Live API may return category summaries (possibly empty until specs are tagged).
 * Falls back to local PC/CC category config on 404/empty/non-array/unexpected errors.
 */
export async function getBuilderCategories(
  type: BuilderType
): Promise<BuilderCategorySummary[]> {
  if (isMockMode()) return fallbackCategories(type)

  try {
    const response = await apiFetch<unknown>(`/builders/${type}/categories`)
    const items = extractItems(response.data)
    const mapped = items
      .filter((item): item is Record<string, unknown> => isRecord(item))
      .map((item) => ({
        id: (item.id as string | number | undefined) ?? undefined,
        name: String(item.name ?? item.slug ?? ""),
        slug: String(item.slug ?? ""),
        icon: typeof item.icon === "string" ? item.icon : null,
        image: typeof item.image === "string" ? item.image : null,
        sort_order: typeof item.sort_order === "number" ? item.sort_order : null,
        products_count:
          typeof item.products_count === "number" ? item.products_count : null,
      }))
      .filter((c) => c.name && c.slug)

    if (mapped.length === 0) {
      console.warn(
        `[builder] /builders/${type}/categories returned no usable categories; using local fallback categories.`
      )
      return fallbackCategories(type)
    }

    return mapped
  } catch (error) {
    // Live server may return 404 until builder categories are deployed/tagged.
    // Keep builder pages functional with local category config.
    if (error instanceof ApiError && error.status === 404) {
      console.warn(
        `[builder] /builders/${type}/categories 404 on live API; using local fallback categories.`
      )
      return fallbackCategories(type)
    }
    console.warn(`[builder] /builders/${type}/categories failed; using local fallback categories.`, error)
    return fallbackCategories(type)
  }
}

/**
 * GET /builders/{type}/components?category={slug}
 * Live API can return 200 with category summaries/data:[] until products are tagged,
 * or 422 when category is missing/invalid. Callers fall back to category products
 * when this returns [].
 */
export async function getBuilderComponents(
  type: BuilderType,
  categorySlug?: string
): Promise<Product[]> {
  if (isMockMode()) return []

  try {
    const response = await apiFetch<unknown>(`/builders/${type}/components`, {
      query: categorySlug ? { category: categorySlug } : undefined,
    })
    const items = extractItems(response.data)
    const looksLikeProducts = items.some(
      (item) =>
        isRecord(item) &&
        ("price" in item || "compare_price" in item) &&
        ("name" in item || "title" in item)
    )
    if (!looksLikeProducts) {
      // Endpoint exists but returns category summaries / empty / unknown shape.
      // Caller should fall back to getProductsByCategory.
      return []
    }
    return adaptLiveProductList(items)
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) {
      console.warn(
        `[builder] /builders/${type}/components ${error.status} on live API; caller should use category product fallback.`
      )
      return []
    }
    console.warn(`[builder] /builders/${type}/components failed; caller should use category product fallback.`, error)
    return []
  }
}

export async function checkPcCompatibility(
  componentIds: number[],
  signal?: AbortSignal
): Promise<PcCompatibilityResult> {
  const validIds = componentIds.filter(
    (id): id is number => Number.isInteger(id) && id > 0
  )

  if (validIds.length === 0) {
    return {
      compatible: true,
      errors: [],
      warnings: [],
      estimated_watt: 0,
      total_price: 0,
    }
  }

  const response = await apiFetch<unknown>("/builders/pc/compatibility", {
    method: "POST",
    body: JSON.stringify({ components: validIds }),
    signal,
  })

  // Per stellar-api-docs.md this endpoint returns the result object directly
  // (no { success, data } wrapper), but be defensive in case backend wraps it.
  const payload = isRecord(response.data) && "compatible" in response.data
    ? response.data
    : isRecord(response) && "compatible" in response
      ? response
      : null

  if (!payload) {
    return {
      compatible: true,
      errors: [],
      warnings: [],
      estimated_watt: 0,
      total_price: 0,
    }
  }

  const errors = toStringArray(payload.errors)
  const warnings = toStringArray(payload.warnings)

  return {
    compatible: typeof payload.compatible === "boolean" ? payload.compatible : errors.length === 0,
    errors,
    warnings,
    estimated_watt: toNumber(payload.estimated_watt, 0),
    total_price: toNumber(payload.total_price, 0),
  }
}
