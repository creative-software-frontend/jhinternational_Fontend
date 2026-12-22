import { brands as staticBrands } from "@/lib/data/brands.data"
import type { Brand } from "@/lib/data/types"
import { apiFetch, isMockMode } from "./client"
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

  const response = await apiFetch<unknown>("/brands", {
    query: { with_counts: 1 },
    next: { revalidate: 300 },
  })
  return adaptLiveBrandList(extractItems(response.data))
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const list = await getBrands()
  const lookup = slug.trim().toLowerCase()
  return list.find((b) => b.slug.toLowerCase() === lookup) ?? null
}
