import {
  categories as staticCategories,
  type Category,
} from "@/lib/data/Categories.data"
import { ApiError, apiFetch, isMockMode } from "./client"
import {
  adaptLiveCategory,
  adaptLiveCategoryList,
  adaptMegamenu,
} from "./adapters/category.adapter"

function extractCategoryItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === "object" && "data" in payload) {
    const nested = (payload as { data?: unknown }).data
    if (Array.isArray(nested)) return nested
    if (nested && typeof nested === "object" && "data" in nested) {
      const inner = (nested as { data?: unknown }).data
      if (Array.isArray(inner)) return inner
    }
  }
  return []
}

export async function getCategories(): Promise<Category[]> {
  if (isMockMode()) return staticCategories

  const response = await apiFetch<unknown>("/product-categories", {
    query: { with_counts: 1 },
    next: { revalidate: 300 },
  })
  return adaptLiveCategoryList(extractCategoryItems(response.data))
}

export async function getFeaturedCategories(): Promise<Category[]> {
  if (isMockMode()) return staticCategories

  const response = await apiFetch<unknown>("/product-categories/featured", {
    next: { revalidate: 300 },
  })
  return adaptLiveCategoryList(extractCategoryItems(response.data))
}

export async function getMegamenu(): Promise<Category[]> {
  if (isMockMode()) return staticCategories

  const response = await apiFetch<unknown>("/megamenu", {
    next: { revalidate: 300 },
  })
  return adaptMegamenu(extractCategoryItems(response.data))
}

export async function getCategoryBySlug(
  slug: string
): Promise<Category | null> {
  if (isMockMode()) {
    const lookup = slug.trim().toLowerCase()
    const find = (nodes: Category[]): Category | null => {
      for (const node of nodes) {
        if (node.slug.toLowerCase() === lookup) return node
        const nested = find(node.children ?? [])
        if (nested) return nested
      }
      return null
    }
    return find(staticCategories)
  }

  try {
    const response = await apiFetch<unknown>(
      `/product-categories/${encodeURIComponent(slug)}`
    )
    const payload = response.data
    if (
      payload &&
      typeof payload === "object" &&
      "slug" in (payload as Record<string, unknown>)
    ) {
      return adaptLiveCategory(
        payload as Parameters<typeof adaptLiveCategory>[0]
      )
    }
    return null
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}
