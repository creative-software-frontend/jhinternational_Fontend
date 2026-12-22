import { categories as staticCategories, type Category } from "@/lib/data/Categories.data"
import { ApiError, apiFetch, isMockMode } from "./client"
import { adaptLiveCategory, adaptLiveCategoryList } from "./adapters/category.adapter"

export async function getCategories(): Promise<Category[]> {
  if (isMockMode()) return staticCategories

  const response = await apiFetch<unknown>("/product-categories", {
    query: { with_counts: 1 },
    next: { revalidate: 300 },
  })
  const items = Array.isArray(response.data)
    ? response.data
    : (response.data as { data?: unknown[] } | null)?.data ?? response.data
  return adaptLiveCategoryList(items)
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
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
    if (payload && typeof payload === "object" && "slug" in (payload as Record<string, unknown>)) {
      return adaptLiveCategory(payload as Parameters<typeof adaptLiveCategory>[0])
    }
    return null
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}
