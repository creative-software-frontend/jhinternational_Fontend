import type { FilterGroup } from "@/lib/types/filter"
import { getMockFiltersByCategory } from "@/lib/mocks/category-filters.mock"
import { apiFetch, isMockMode } from "./client"
import { adaptLiveFilters } from "./adapters/filter.adapter"

function extractData(payload: unknown): unknown {
  if (typeof payload === "object" && payload !== null) {
    const rec = payload as Record<string, unknown>
    if ("data" in rec) return rec.data
  }
  return payload
}

export async function getFilters(
  categorySlug?: string
): Promise<FilterGroup[]> {
  if (isMockMode()) return getMockFiltersByCategory(categorySlug ?? "default")

  const response = await apiFetch<unknown>("/filters", {
    query: categorySlug ? { category: categorySlug } : undefined,
  })
  return adaptLiveFilters(extractData(response.data))
}

export async function getFiltersByCategory(
  categorySlug?: string
): Promise<FilterGroup[]> {
  return getFilters(categorySlug)
}
