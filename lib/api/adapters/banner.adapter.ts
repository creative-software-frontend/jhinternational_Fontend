import type {
  BannerItem,
  BannerLinkType,
  BannerPosition,
  ResolvedBanners,
} from "@/lib/data/types"

interface LiveBannerDto {
  id?: unknown
  title?: unknown
  description?: unknown
  photo?: unknown
  position?: unknown
  link_type?: unknown
  link_value?: unknown
  sort_order?: unknown
}

interface NormalizedBanner {
  item: BannerItem
  sortOrder: number | null
}

export interface SortableEntry<T extends { id: number }> {
  item: T
  sortOrder: number | null
}

const KNOWN_POSITIONS = new Set<BannerPosition>([
  "slider",
  "right_top",
  "right_bottom",
])

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export function toCleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

export function toId(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value)
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return Math.trunc(parsed)
  }
  return null
}

export function toSortOrder(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

export function isSafePhotoUrl(value: string): boolean {
  if (!value || /[\s\u0000-\u001f\u007f\\]/.test(value)) return false
  if (value.startsWith("/") && !value.startsWith("//")) return true

  try {
    const parsed = new URL(value)
    return parsed.protocol === "https:" || parsed.protocol === "http:"
  } catch {
    return false
  }
}

function isSafeCustomHref(value: string): { href: string; isExternal: boolean } | null {
  if (!value || /[\s\u0000-\u001f\u007f\\]/.test(value)) return null

  if (value.startsWith("/") && !value.startsWith("//")) {
    return { href: value, isExternal: false }
  }

  try {
    const parsed = new URL(value)
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { href: parsed.toString(), isExternal: true }
    }
  } catch {
    return null
  }

  return null
}

function encodePathSegment(value: string): string {
  return encodeURIComponent(value)
}

export function resolveBannerLink(
  linkType: unknown,
  linkValue: unknown
): { href: string; isExternal: boolean } | null {
  const type = toCleanString(linkType).toLowerCase() as BannerLinkType | string
  const value = toCleanString(linkValue)
  if (!value) return null

  switch (type) {
    case "product":
      return {
        href: `/product/${encodePathSegment(value)}`,
        isExternal: false,
      }
    case "category":
      return {
        href: `/category/${value
          .split("/")
          .map((segment) => segment.trim())
          .filter(Boolean)
          .map(encodePathSegment)
          .join("/")}`,
        isExternal: false,
      }
    case "brand":
      return {
        href: `/brands/${encodePathSegment(value)}`,
        isExternal: false,
      }
    case "custom":
      return isSafeCustomHref(value)
    default:
      return null
  }
}

export function compareBySortOrder<T extends { id: number }>(
  a: SortableEntry<T>,
  b: SortableEntry<T>
): number {
  if (a.sortOrder === null && b.sortOrder !== null) return 1
  if (a.sortOrder !== null && b.sortOrder === null) return -1
  if (a.sortOrder !== null && b.sortOrder !== null && a.sortOrder !== b.sortOrder) {
    return a.sortOrder - b.sortOrder
  }
  return a.item.id - b.item.id
}

export function extractBannerArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (isRecord(payload) && Array.isArray(payload.data)) return payload.data
  return []
}

function normalizeBanner(raw: unknown): NormalizedBanner | null {
  if (!isRecord(raw)) return null
  const dto = raw as LiveBannerDto

  const id = toId(dto.id)
  if (id === null) return null

  const position = toCleanString(dto.position).toLowerCase()
  if (!KNOWN_POSITIONS.has(position as BannerPosition)) return null

  const photo = toCleanString(dto.photo)
  if (!isSafePhotoUrl(photo)) return null

  const link = resolveBannerLink(dto.link_type, dto.link_value)
  const title = toCleanString(dto.title) || "Promotional banner"
  const description = toCleanString(dto.description)

  return {
    sortOrder: toSortOrder(dto.sort_order),
    item: {
      id,
      title,
      description,
      photo,
      position: position as BannerPosition,
      href: link?.href,
      isExternal: link?.isExternal ?? false,
    },
  }
}

export function adaptLiveBanners(payload: unknown): ResolvedBanners {
  const normalized = extractBannerArray(payload)
    .map(normalizeBanner)
    .filter((item): item is NormalizedBanner => item !== null)
    .sort(compareBySortOrder)

  const sliders: BannerItem[] = []
  let rightTop: BannerItem | undefined
  let rightBottom: BannerItem | undefined

  for (const entry of normalized) {
    switch (entry.item.position) {
      case "slider":
        sliders.push(entry.item)
        break
      case "right_top":
        if (!rightTop) rightTop = entry.item
        break
      case "right_bottom":
        if (!rightBottom) rightBottom = entry.item
        break
    }
  }

  return { sliders, rightTop, rightBottom }
}
