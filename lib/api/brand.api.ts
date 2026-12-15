import { brands as staticBrands } from "@/lib/data/brands.data"
import type { Brand } from "@/lib/data/types"
import { apiFetch, ApiError, isMockMode } from "./client"
import { adaptLiveBrandList } from "./adapters/brand.adapter"

function extractItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (typeof payload === "object" && payload !== null) {
    const rec = payload as Record<string, unknown>
    if (Array.isArray(rec.data)) return rec.data
  }
  return []
}

export async function getBrands(): Promise<Brand[]> {
  if (isMockMode()) return staticBrands

  try {
    const response = await apiFetch<unknown>("/brands", {
      query: { with_counts: 1 },
    })
    const adapted = adaptLiveBrandList(extractItems(response.data))
    return adapted.length > 0 ? adapted : []
  } catch (error) {
    // If the endpoint is not deployed on a given environment, fall back to static
    // brands so the /brands page remains usable instead of crashing.
    if (error instanceof ApiError && error.status === 404) {
      console.warn("[brands] /brands returned 404 on live API; using static fallback.")
      return staticBrands
    }
    throw error
  }
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const list = await getBrands()
  const lookup = slug.trim().toLowerCase()
  return list.find((b) => b.slug.toLowerCase() === lookup) ?? null
}
