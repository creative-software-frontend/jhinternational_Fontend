import type { Category } from "@/lib/data/Categories.data"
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
}

type BuilderType = "pc" | "cc"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function extractItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (isRecord(payload)) {
    if (Array.isArray(payload.data)) return payload.data
  }
  return []
}

function fallbackCategories(type: BuilderType): BuilderCategorySummary[] {
  const src = type === "pc" ? PC_CATEGORIES : CC_CATEGORIES
  return src.map((c: Category) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
  }))
}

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

    return mapped.length > 0 ? mapped : fallbackCategories(type)
  } catch (error) {
    // Live server currently returns 404 for builder endpoints (not deployed yet).
    // Keep builder pages functional with local category config.
    if (error instanceof ApiError && error.status === 404) {
      console.warn(`[builder] /builders/${type}/categories 404 on live API; using local fallback categories.`)
      return fallbackCategories(type)
    }
    throw error
  }
}

/**
 * GET /builders/{type}/components
 * Api doc shows this may return category summaries; live shape may differ.
 * We defensively adapt: if items look like products (have name+price), return as Products.
 * Otherwise return [] and let callers fall back to category product listing.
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
      // Endpoint exists but returns category summaries (per local api doc) or unknown shape.
      // Caller should fall back to getProductsByCategory.
      return []
    }
    return adaptLiveProductList(items)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      console.warn(`[builder] /builders/${type}/components 404 on live API; caller should use category product fallback.`)
      return []
    }
    throw error
  }
}
