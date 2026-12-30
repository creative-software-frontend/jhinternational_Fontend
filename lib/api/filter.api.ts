import type { CheckboxFilterGroup, FilterGroup } from "@/lib/types/filter"
import { getMockFiltersByCategory } from "@/lib/mocks/category-filters.mock"
import { apiFetch, isMockMode } from "./client"
import {
  adaptCategorySpecFilters,
  adaptLiveFilters,
  mergeFilterGroups,
} from "./adapters/filter.adapter"

function extractData(payload: unknown): unknown {
  if (typeof payload === "object" && payload !== null) {
    const rec = payload as Record<string, unknown>
    if ("data" in rec) return rec.data
  }
  return payload
}

async function fetchCategorySpecFilters(
  categorySlug: string
): Promise<CheckboxFilterGroup[]> {
  try {
    const response = await apiFetch<unknown>(
      `/product-categories/${encodeURIComponent(categorySlug)}`,
      {
        query: { with_filters: 1 },
        next: { revalidate: 300 },
      }
    )
    return adaptCategorySpecFilters(extractData(response.data))
  } catch {
    // Category spec filters are optional; never break /filters if this fails (e.g. 404).
    return []
  }
}

export async function getFilters(
  categorySlug?: string
): Promise<FilterGroup[]> {
  if (isMockMode()) return getMockFiltersByCategory(categorySlug ?? "default")

  const basePromise = apiFetch<unknown>("/filters", {
    query: categorySlug ? { category: categorySlug } : undefined,
    next: { revalidate: 300 },
  })

  if (!categorySlug) {
    const response = await basePromise
    return adaptLiveFilters(extractData(response.data))
  }

  const [baseResult, specGroups] = await Promise.all([
    basePromise,
    fetchCategorySpecFilters(categorySlug),
  ])

  const baseGroups = adaptLiveFilters(extractData(baseResult.data))
  return mergeFilterGroups(baseGroups, specGroups)
}

export async function getFiltersByCategory(
  categorySlug?: string
): Promise<FilterGroup[]> {
  return getFilters(categorySlug)
}
