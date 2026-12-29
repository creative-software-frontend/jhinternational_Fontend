import type { DealItem, DealPosition, ResolvedDeals } from "@/lib/data/types"
import {
  compareBySortOrder,
  extractBannerArray,
  isRecord,
  isSafePhotoUrl,
  resolveBannerLink,
  toCleanString,
  toId,
  toSortOrder,
  type SortableEntry,
} from "./banner.adapter"

type NormalizedDeal = SortableEntry<DealItem>

function isDealPosition(value: string): value is DealPosition {
  return value === "deal_left" || value === "deal_right"
}

function normalizeDeal(raw: unknown): NormalizedDeal | null {
  if (!isRecord(raw)) return null

  const id = toId(raw.id)
  if (id === null) return null

  const position = toCleanString(raw.position).toLowerCase()
  if (!isDealPosition(position)) return null

  const photo = toCleanString(raw.photo)
  if (!isSafePhotoUrl(photo)) return null

  const link = resolveBannerLink(raw.link_type, raw.link_value)
  const title = toCleanString(raw.title) || "Promotional deal"

  return {
    sortOrder: toSortOrder(raw.sort_order),
    item: {
      id,
      title,
      photo,
      position,
      href: link?.href,
      isExternal: link?.isExternal ?? false,
    },
  }
}

export function adaptLiveDeals(payload: unknown): ResolvedDeals {
  const normalized = extractBannerArray(payload)
    .map(normalizeDeal)
    .filter((entry): entry is NormalizedDeal => entry !== null)
    .sort(compareBySortOrder)

  const deals: ResolvedDeals = {}

  for (const entry of normalized) {
    if (entry.item.position === "deal_left" && !deals.left) {
      deals.left = entry.item
    } else if (entry.item.position === "deal_right" && !deals.right) {
      deals.right = entry.item
    }
  }

  return deals
}
