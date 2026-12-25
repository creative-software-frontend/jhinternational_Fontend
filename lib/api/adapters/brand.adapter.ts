import type { Brand } from "@/lib/data/types"

export interface LiveBrandDto {
  id: number | string
  name: string
  slug: string
  image?: string | null
  banner_image?: string | null
  sort_order?: number | null
  products_count?: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export function adaptLiveBrand(raw: LiveBrandDto): Brand {
  const name = String(raw.name ?? "").trim()
  const slug = String(raw.slug ?? "").trim()
  return {
    id: String(raw.id),
    name: name || slug,
    slug,
    logo:
      typeof raw.image === "string" && raw.image.trim() ? raw.image : undefined,
    bannerImage:
      typeof raw.banner_image === "string" && raw.banner_image.trim()
        ? raw.banner_image
        : undefined,
    productCount:
      typeof raw.products_count === "number" ? raw.products_count : 0,
    // The public brands endpoint currently has no category field; keep a safe label.
    category: "Brand",
  }
}

export function adaptLiveBrandList(items: unknown): Brand[] {
  if (!Array.isArray(items)) return []
  return items
    .filter(
      (item): item is LiveBrandDto =>
        isRecord(item) &&
        typeof item.name === "string" &&
        typeof item.slug === "string"
    )
    .map(adaptLiveBrand)
}
