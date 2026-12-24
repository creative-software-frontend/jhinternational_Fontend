import type { ActiveFilters } from "@/lib/types/filter"

const RESERVED_KEYS = new Set([
  "page",
  "limit",
  "sort",
  "min_price",
  "max_price",
  "q",
  "collection",
])

export function parseFilterParams(
  searchParams: URLSearchParams
): ActiveFilters {
  const minRaw = searchParams.get("min_price")
  const maxRaw = searchParams.get("max_price")
  const values: Record<string, string[]> = {}

  searchParams.forEach((raw, key) => {
    if (RESERVED_KEYS.has(key)) return
    const items = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    if (items.length > 0) values[key] = items
  })

  return {
    minPrice: minRaw ? Number(minRaw) : undefined,
    maxPrice: maxRaw ? Number(maxRaw) : undefined,
    values,
  }
}

export function buildFilterParams(
  current: URLSearchParams,
  next: ActiveFilters
): string {
  const params = new URLSearchParams()

  const sort = current.get("sort")
  const limit = current.get("limit")
  const q = current.get("q")
  const collection = current.get("collection")
  if (sort) params.set("sort", sort)
  if (limit) params.set("limit", limit)
  if (q) params.set("q", q)
  if (collection) params.set("collection", collection)

  if (next.minPrice !== undefined)
    params.set("min_price", String(next.minPrice))
  if (next.maxPrice !== undefined)
    params.set("max_price", String(next.maxPrice))

  Object.entries(next.values).forEach(([key, list]) => {
    if (list.length > 0) params.set(key, list.join(","))
  })

  params.set("page", "1")
  return params.toString()
}

/**
 * Converts the awaited Next.js `searchParams` object into URLSearchParams so
 * server pages can reuse the same parsing helpers as the client.
 */
export function toSearchParams(
  input: Record<string, string | string[] | undefined>
): URLSearchParams {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue
    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, item))
    } else {
      params.set(key, value)
    }
  }

  return params
}
