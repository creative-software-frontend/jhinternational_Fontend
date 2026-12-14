import type {
  Product,
  ProductFaq,
  ProductReview,
  ProductSection,
  ProductSpecGroup,
  StockStatus,
} from "@/lib/data/types"

export interface LiveProductSpecification {
  id?: number
  product_id?: number
  group_name?: string
  key?: string
  value?: string
  sort_order?: number
}

export interface LiveProductVariant {
  id?: number
  product_id?: number
  name?: string
  sku?: string
  price?: number | string | null
  stock_quantity?: number
  attributes?: Record<string, unknown> | null
}

export interface LiveProductDto {
  id: number | string
  name?: string
  title?: string
  slug?: string
  sku?: string | null
  badge?: string | null
  category?: string | null
  subcategory?: string | null
  brand?: string | null
  section?: string | null
  sections?: ProductSection[]
  short_description?: string | null
  description?: string | null
  price: number | string
  compare_price?: number | string | null
  discount_percent?: number | string | null
  discount?: number | string | null
  stock_quantity?: number | string | null
  in_stock?: boolean
  stock?: StockStatus
  product_type?: string | null
  is_featured?: boolean
  free_shipping?: boolean
  image?: string | null
  gallery?: string[] | null
  rating?: number | string | null
  reviews_count?: number | string | null
  reviewsCount?: number | string | null
  claimedPercent?: number | string | null
  sold?: number | string | null
  total?: number | string | null
  save?: number | string | null
  warranty?: string | null
  model?: string | null
  specifications?: LiveProductSpecification[] | null
  variants?: LiveProductVariant[] | null
  created_at?: string
  // Allow already-normalized product pass-through.
  specs?: string[]
  specGroups?: ProductSpecGroup[]
  faqs?: ProductFaq[]
  reviews?: ProductReview[]
  measurements?: Product["measurements"]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function toOptionalNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") return undefined
  const parsed = toNumber(value, Number.NaN)
  return Number.isFinite(parsed) ? parsed : undefined
}

function toStringOrEmpty(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function toCleanStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
}

function slugToLabel(value: string): string {
  return value
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
}

export function stripHtmlToParagraphs(input: unknown): string {
  if (typeof input !== "string") return ""
  const raw = input.trim()
  if (!raw) return ""

  // Convert structural tags to line breaks, then strip remaining tags.
  const withBreaks = raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h1|h2|h3|h4|h5|h6|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, " ")

  const decoded = decodeHtmlEntities(withBreaks)
  const lines = decoded
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)

  // Collapse consecutive duplicate-ish empty gaps and join as paragraphs.
  return lines.join("\n\n")
}

function normalizeStock(raw: LiveProductDto): StockStatus {
  if (raw.stock === "inStock" || raw.stock === "outOfStock" || raw.stock === "upComing" || raw.stock === "preOrder") {
    return raw.stock
  }
  if (typeof raw.in_stock === "boolean") {
    return raw.in_stock ? "inStock" : "outOfStock"
  }
  const qty = toOptionalNumber(raw.stock_quantity)
  if (qty !== undefined) {
    return qty > 0 ? "inStock" : "outOfStock"
  }
  return "outOfStock"
}

function normalizeSections(raw: LiveProductDto): ProductSection[] {
  if (Array.isArray(raw.sections)) {
    const valid = raw.sections.filter(
      (s): s is ProductSection =>
        s === "bestSellers" || s === "newArrivals" || s === "topDeals" || s === "featured"
    )
    if (valid.length > 0) return valid
  }
  const sections: ProductSection[] = []
  if (raw.is_featured) sections.push("featured")
  const section = toStringOrEmpty(raw.section).toLowerCase()
  if (section === "featured") sections.push("featured")
  if (section === "new" || section === "latest" || section === "newarrivals") sections.push("newArrivals")
  if (section === "top" || section === "topdeals" || section === "exclusive") sections.push("topDeals")
  return Array.from(new Set(sections))
}

function buildSpecs(raw: LiveProductDto): string[] {
  if (Array.isArray(raw.specs)) {
    const cleaned = raw.specs.map((s) => String(s).trim()).filter(Boolean)
    if (cleaned.length > 0) return cleaned
  }

  const specs: string[] = []
  const short = stripHtmlToParagraphs(raw.short_description)
  if (short) {
    // Use short description as a single highlight if it's concise.
    specs.push(short.length > 120 ? `${short.slice(0, 117)}...` : short)
  }

  const brand = toStringOrEmpty(raw.brand)
  const category = toStringOrEmpty(raw.category)
  const subcategory = toStringOrEmpty(raw.subcategory)
  if (brand) specs.push(`Brand: ${brand}`)
  if (subcategory || category) specs.push(`Category: ${subcategory || category}`)

  // If structured specs exist, surface the first few as quick highlights.
  if (Array.isArray(raw.specifications)) {
    for (const item of raw.specifications) {
      const key = toStringOrEmpty(item?.key)
      const value = toStringOrEmpty(item?.value)
      if (key && value) {
        specs.push(`${key}: ${value}`)
      }
      if (specs.length >= 6) break
    }
  }

  return Array.from(new Set(specs)).slice(0, 6)
}

function buildSpecGroups(raw: LiveProductDto): ProductSpecGroup[] | undefined {
  if (Array.isArray(raw.specGroups) && raw.specGroups.length > 0) {
    const cleaned = raw.specGroups
      .map((g) => ({
        group: toStringOrEmpty(g.group) || "Specifications",
        items: Array.isArray(g.items)
          ? g.items
              .map((i) => ({
                label: toStringOrEmpty(i.label),
                value: toStringOrEmpty(i.value),
              }))
              .filter((i) => i.label && i.value)
          : [],
      }))
      .filter((g) => g.items.length > 0)
    return cleaned.length > 0 ? cleaned : undefined
  }

  if (!Array.isArray(raw.specifications) || raw.specifications.length === 0) {
    return undefined
  }

  const grouped = new Map<string, { label: string; value: string }[]>()
  for (const item of raw.specifications) {
    const key = toStringOrEmpty(item?.key)
    const value = toStringOrEmpty(item?.value)
    if (!key || !value) continue
    const groupName = toStringOrEmpty(item?.group_name) || "Specifications"
    const list = grouped.get(groupName) ?? []
    list.push({ label: key, value })
    grouped.set(groupName, list)
  }

  const groups: ProductSpecGroup[] = Array.from(grouped.entries()).map(
    ([group, items]) => ({ group, items })
  )
  return groups.length > 0 ? groups : undefined
}

export function adaptLiveProduct(raw: LiveProductDto | Product): Product {
  // If it already looks like our normalized Product (has title/specs/sections), pass through safely.
  if (isRecord(raw) && typeof raw.title === "string" && Array.isArray((raw as Product).specs) && Array.isArray((raw as Product).sections)) {
    const p = raw as Product
    return {
      ...p,
      subcategory: p.subcategory,
      specs: Array.isArray(p.specs) ? p.specs.filter(Boolean) : [],
      rating: typeof p.rating === "number" ? p.rating : 0,
      reviewsCount: typeof p.reviewsCount === "number" ? p.reviewsCount : 0,
      claimedPercent: typeof p.claimedPercent === "number" ? p.claimedPercent : 0,
      gallery: Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery : p.image ? [p.image] : ["/images/icon.png"],
      image: p.image || "/images/icon.png",
    }
  }

  const dto = raw as LiveProductDto
  const price = toNumber(dto.price, 0)
  const comparePrice = toOptionalNumber(dto.compare_price)
  const oldPrice =
    comparePrice !== undefined && comparePrice > price ? comparePrice : undefined

  const explicitDiscount = toOptionalNumber(dto.discount_percent ?? dto.discount)
  const discount =
    explicitDiscount !== undefined
      ? Math.max(0, Math.round(explicitDiscount))
      : oldPrice
        ? Math.max(0, Math.round(((oldPrice - price) / oldPrice) * 100))
        : 0

  const image =
    toStringOrEmpty(dto.image) ||
    toCleanStringArray(dto.gallery)[0] ||
    "/images/icon.png"
  const gallery = toCleanStringArray(dto.gallery)
  const normalizedGallery = gallery.length > 0 ? Array.from(new Set([image, ...gallery])) : [image]

  const title = toStringOrEmpty(dto.name) || toStringOrEmpty(dto.title) || "Untitled Product"
  const categoryRaw = toStringOrEmpty(dto.category) || "Uncategorized"
  const category = categoryRaw.includes("-") ? slugToLabel(categoryRaw) : categoryRaw
  const subcategoryRaw = toStringOrEmpty(dto.subcategory)
  const subcategory = subcategoryRaw ? (subcategoryRaw.includes("-") ? slugToLabel(subcategoryRaw) : subcategoryRaw) : undefined
  const brand = toStringOrEmpty(dto.brand) || "Unknown"
  const rating = toNumber(dto.rating, 0)
  const reviewsCount = toNumber(dto.reviewsCount ?? dto.reviews_count, 0)
  const claimedPercent = toNumber(dto.claimedPercent, 0)

  const description = stripHtmlToParagraphs(dto.description)
  const specGroups = buildSpecGroups(dto)

  return {
    id: dto.id,
    slug: toStringOrEmpty(dto.slug) || undefined,
    brand,
    title,
    category,
    subcategory,
    specs: buildSpecs(dto),
    price,
    oldPrice,
    discount,
    rating: Number.isFinite(rating) ? rating : 0,
    reviewsCount: Number.isFinite(reviewsCount) ? reviewsCount : 0,
    stock: normalizeStock(dto),
    badge: toStringOrEmpty(dto.badge) || undefined,
    sections: normalizeSections(dto),
    image,
    gallery: normalizedGallery,
    claimedPercent: Number.isFinite(claimedPercent) ? claimedPercent : 0,
    sold: toOptionalNumber(dto.sold),
    total: toOptionalNumber(dto.total),
    save: toOptionalNumber(dto.save),
    sku: toStringOrEmpty(dto.sku) || undefined,
    model: toStringOrEmpty(dto.model) || undefined,
    warranty: toStringOrEmpty(dto.warranty) || undefined,
    description: description || undefined,
    specGroups,
  }
}

export function adaptLiveProductList(items: unknown): Product[] {
  if (!Array.isArray(items)) return []
  return items
    .filter((item): item is LiveProductDto | Product => isRecord(item))
    .map((item) => adaptLiveProduct(item as LiveProductDto))
}
