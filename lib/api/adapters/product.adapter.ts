import type {
  Product,
  ProductFaq,
  ProductReview,
  ProductReviewBreakdownItem,
  ProductReviewSummary,
  ProductReviewsPage,
  ProductSection,
  ProductSpecGroup,
  StockStatus,
} from "@/lib/data/types"

export interface LiveProductSpecification {
  id?: number
  product_id?: number
  group_name?: string
  key?: string
  name?: string
  value?: string
  sort_order?: number
}

export interface LiveProductSpecListItem {
  name?: string
  slug?: string
  value?: string | string[] | null
  unit?: string | null
}

export interface LiveProductVariant {
  id?: number | string
  product_id?: number
  name?: string
  sku?: string | null
  price?: number | string | null
  stock_quantity?: number | string | null
  image?: string | null
  options?: Record<string, unknown> | null
  attributes?: Record<string, unknown> | null
}

export interface LiveProductDto {
  id: number | string
  name?: string
  title?: string
  slug?: string
  sku?: string | null
  badge?: string | null
  category?: string | { name?: string; slug?: string } | null
  subcategory?: string | { name?: string; slug?: string } | null
  brand?: string | { name?: string; slug?: string } | null
  section?: string | null
  sections?: ProductSection[]
  short_description?: string | null
  description?: string | null
  price: number | string
  compare_price?: number | string | null
  discount_percent?: number | string | null
  discount?: number | string | null
  price_range?: string | null
  stock_quantity?: number | string | null
  in_stock?: boolean
  availability?: string | null
  stock?: StockStatus
  product_type?: string | null
  is_featured?: boolean
  is_best_seller?: boolean
  free_shipping?: boolean
  image?: string | null
  gallery?: string[] | null
  gallery_images?: string[] | null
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
  key_features?: Array<LiveProductSpecification | string> | null
  spec_list?: LiveProductSpecListItem[] | null
  spec_values?: Record<string, unknown> | null
  variants?: LiveProductVariant[] | null
  created_at?: string
  // Allow already-normalized product pass-through.
  specs?: string[]
  keyFeatures?: string[]
  specGroups?: ProductSpecGroup[]
  specList?: Product["specList"]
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

function nameFromValue(value: unknown): string {
  if (typeof value === "string") return value.trim()
  if (isRecord(value)) {
    const name = toStringOrEmpty(value.name)
    if (name) return name
    const slug = toStringOrEmpty(value.slug)
    if (slug) return slugToLabel(slug)
  }
  return ""
}

function normalizeAvailabilityLabel(value: string): StockStatus | null {
  const t = value.trim().toLowerCase()
  if (!t) return null
  if (t === "in stock" || t === "instock" || t === "in_stock") return "inStock"
  if (t === "out of stock" || t === "outofstock" || t === "out_of_stock")
    return "outOfStock"
  if (
    t === "pre-order" ||
    t === "pre order" ||
    t === "preorder" ||
    t === "pre_order"
  )
    return "preOrder"
  if (t === "upcoming" || t === "up_coming" || t === "up coming")
    return "upComing"
  return null
}

function formatSpecValue(value: unknown, unit?: string | null): string {
  let base = ""
  if (Array.isArray(value)) {
    base = value
      .map((v) => (typeof v === "string" ? v.trim() : String(v ?? "").trim()))
      .filter(Boolean)
      .join(", ")
  } else if (typeof value === "string") {
    base = value.trim()
  } else if (value !== null && value !== undefined) {
    base = String(value).trim()
  }
  if (!base) return ""
  const u = typeof unit === "string" ? unit.trim() : ""
  if (u && !base.toLowerCase().endsWith(u.toLowerCase())) {
    return `${base} ${u}`
  }
  return base
}

function cleanSpecLabel(value: unknown): string {
  return toStringOrEmpty(value)
    .trim()
    .replace(/:+$/, "")
    .trim()
    .toLowerCase()
}

function extractWarranty(
  dto: LiveProductDto,
  specList?: Product["specList"]
): string | undefined {
  const direct = toStringOrEmpty(dto.warranty)
  if (direct) return direct

  if (Array.isArray(specList)) {
    for (const item of specList) {
      const slug = toStringOrEmpty(item?.slug).toLowerCase()
      const name = cleanSpecLabel(item?.name)
      if (slug === "warranty" || name === "warranty") {
        const value = formatSpecValue(item?.value, item?.unit)
        if (value) return value
      }
    }
  }

  if (Array.isArray(dto.specifications)) {
    for (const item of dto.specifications) {
      const key = cleanSpecLabel(item?.key ?? item?.name)
      if (key === "warranty") {
        const value = formatSpecValue(item?.value)
        if (value) return value
      }
    }
  }

  return undefined
}

export function stripHtmlToParagraphs(input: unknown): string {
  if (typeof input !== "string") return ""
  const raw = input.trim()
  if (!raw) return ""

  // Remove script/style blocks entirely before stripping tags.
  const withoutScriptStyle = raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")

  // Convert structural tags to line breaks, then strip remaining tags.
  const withBreaks = withoutScriptStyle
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
  if (
    raw.stock === "inStock" ||
    raw.stock === "outOfStock" ||
    raw.stock === "upComing" ||
    raw.stock === "preOrder"
  ) {
    return raw.stock
  }
  const availability =
    typeof raw.availability === "string"
      ? normalizeAvailabilityLabel(raw.availability)
      : null
  if (availability) return availability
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
  const sections: ProductSection[] = []
  if (Array.isArray(raw.sections)) {
    for (const s of raw.sections) {
      if (
        s === "bestSellers" ||
        s === "newArrivals" ||
        s === "topDeals" ||
        s === "featured"
      ) {
        sections.push(s)
      }
    }
  }
  if (raw.is_featured) sections.push("featured")
  if (raw.is_best_seller) sections.push("bestSellers")
  const section = toStringOrEmpty(raw.section).toLowerCase()
  if (section === "featured") sections.push("featured")
  if (section === "new" || section === "latest" || section === "newarrivals")
    sections.push("newArrivals")
  if (section === "top" || section === "topdeals" || section === "exclusive")
    sections.push("topDeals")
  return Array.from(new Set(sections))
}

function normalizeSpecList(raw: LiveProductDto): Product["specList"] {
  if (Array.isArray(raw.specList) && raw.specList.length > 0) {
    const cleaned = raw.specList
      .map((item) => {
        const name = toStringOrEmpty(item?.name)
        const slug =
          toStringOrEmpty(item?.slug) ||
          toStringOrEmpty(item?.name)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
        const value = item?.value
        if (!name || value === undefined || value === null) return null
        const normalizedValue = Array.isArray(value)
          ? value.map((v) => String(v).trim()).filter(Boolean)
          : String(value).trim()
        if (
          Array.isArray(normalizedValue)
            ? normalizedValue.length === 0
            : !normalizedValue
        )
          return null
        return {
          name,
          slug,
          value: normalizedValue,
          unit: item?.unit ?? null,
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
    return cleaned.length > 0 ? cleaned : undefined
  }

  if (Array.isArray(raw.spec_list) && raw.spec_list.length > 0) {
    const cleaned = raw.spec_list
      .map((item) => {
        const name = toStringOrEmpty(item?.name)
        const slug =
          toStringOrEmpty(item?.slug) ||
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
        const formatted = formatSpecValue(item?.value, item?.unit)
        if (!name || !formatted) return null
        const rawValue = item?.value
        const value = Array.isArray(rawValue)
          ? rawValue.map((v) => String(v).trim()).filter(Boolean)
          : formatted
        return { name, slug, value, unit: item?.unit ?? null }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
    return cleaned.length > 0 ? cleaned : undefined
  }

  // Fallback: spec_values is a flat Record<string, string | number | string[]>
  // returned by some endpoints (e.g. category products) instead of spec_list.
  if (isRecord(raw.spec_values) && !Array.isArray(raw.specifications)) {
    const entries = Object.entries(raw.spec_values)
    const cleaned = entries
      .map(([key, rawValue]) => {
        const slug = toStringOrEmpty(key)
        if (!slug) return null
        const name = slugToLabel(slug)
        if (!name) return null

        if (Array.isArray(rawValue)) {
          const value = rawValue
            .map((v) =>
              typeof v === "string" || typeof v === "number"
                ? String(v).trim()
                : ""
            )
            .filter(Boolean)
          if (value.length === 0) return null
          return { name, slug, value, unit: null }
        }

        if (
          typeof rawValue === "string" ||
          typeof rawValue === "number"
        ) {
          const value = String(rawValue).trim()
          if (!value) return null
          return { name, slug, value, unit: null }
        }

        return null
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)

    return cleaned.length > 0 ? cleaned : undefined
  }

  return undefined
}

function buildSpecs(
  raw: LiveProductDto,
  specList?: Product["specList"]
): string[] {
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

  const brand = nameFromValue(raw.brand)
  const category = nameFromValue(raw.category)
  if (brand) specs.push(`Brand: ${brand}`)
  // Show only the real category (never substitute subcategory).
  if (category) specs.push(`Category: ${category}`)

  // Prefer spec_list (newer API) then specifications.
  if (Array.isArray(specList) && specList.length > 0) {
    for (const item of specList) {
      const label = toStringOrEmpty(item.name).replace(/:+$/, "").trim()
      const value = formatSpecValue(item.value, item.unit)
      if (label && value) specs.push(`${label}: ${value}`)
      if (specs.length >= 8) break
    }
  } else if (Array.isArray(raw.specifications)) {
    for (const item of raw.specifications) {
      const key = toStringOrEmpty(item?.key).replace(/:+$/, "").trim()
      const value = formatSpecValue(item?.value)
      if (key && value) {
        specs.push(`${key}: ${value}`)
      }
      if (specs.length >= 8) break
    }
  }

  return Array.from(new Set(specs)).slice(0, 8)
}

function buildSpecGroups(
  raw: LiveProductDto,
  specList?: Product["specList"]
): ProductSpecGroup[] | undefined {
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

  // Newer API: spec_list [{name,slug,value,unit}]
  if (Array.isArray(specList) && specList.length > 0) {
    const items = specList
      .map((item) => {
        const label = toStringOrEmpty(item.name).replace(/:+$/, "").trim()
        const value = formatSpecValue(item.value, item.unit)
        return label && value ? { label, value } : null
      })
      .filter((i): i is { label: string; value: string } => i !== null)
    if (items.length > 0) {
      return [{ group: "Key Specifications", items }]
    }
  }

  if (!Array.isArray(raw.specifications) || raw.specifications.length === 0) {
    return undefined
  }

  const grouped = new Map<string, { label: string; value: string }[]>()
  for (const item of raw.specifications) {
    const key = toStringOrEmpty(item?.key).replace(/:+$/, "").trim()
    const value = formatSpecValue(item?.value)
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

function normalizeKeyFeatures(raw: LiveProductDto): string[] | undefined {
  const features: string[] = []

  if (Array.isArray(raw.keyFeatures) && raw.keyFeatures.length > 0) {
    features.push(...toCleanStringArray(raw.keyFeatures))
  } else if (Array.isArray(raw.key_features)) {
    for (const item of raw.key_features) {
      if (typeof item === "string") {
        const cleaned = item.trim()
        if (cleaned) features.push(cleaned)
      } else if (isRecord(item)) {
        const rawLabel = item.key ?? item.name
        const label = toStringOrEmpty(rawLabel).replace(/:+$/, "").trim()
        const value = formatSpecValue(item.value)
        if (!value) continue
        features.push(label ? `${label}: ${value}` : value)
      }
    }
  }

  const deduped = Array.from(new Set(features))
  return deduped.length > 0 ? deduped : undefined
}

function normalizeVariants(
  raw: LiveProductDto,
  basePrice: number
): Product["variants"] {
  if (!Array.isArray(raw.variants) || raw.variants.length === 0)
    return undefined
  const variants = raw.variants
    .map((v) => {
      const id = v?.id ?? v?.sku ?? ""
      if (id === "" || id === null || id === undefined) return null
      const optionsSource = (
        isRecord(v?.options)
          ? v?.options
          : isRecord(v?.attributes)
            ? v?.attributes
            : {}
      ) as Record<string, unknown>
      const options: Record<string, string> = {}
      for (const [k, val] of Object.entries(optionsSource)) {
        if (
          typeof val === "string" ||
          typeof val === "number" ||
          typeof val === "boolean"
        ) {
          options[k] = String(val)
        }
      }
      const name =
        toStringOrEmpty(v?.name) ||
        Object.values(options).join(" / ") ||
        `Variant ${String(id)}`
      const price = toOptionalNumber(v?.price) ?? basePrice
      const stockQuantity = toOptionalNumber(v?.stock_quantity) ?? 0
      return {
        id,
        name,
        options,
        sku: v?.sku ?? null,
        price,
        stockQuantity,
        image: typeof v?.image === "string" ? v.image : null,
      }
    })
    .filter((v): v is NonNullable<typeof v> => v !== null)
  return variants.length > 0 ? variants : undefined
}

export function adaptLiveProduct(raw: LiveProductDto | Product): Product {
  // If it already looks like our normalized Product (has title/specs/sections), pass through safely.
  if (
    isRecord(raw) &&
    typeof (raw as Product).title === "string" &&
    Array.isArray((raw as Product).specs) &&
    Array.isArray((raw as Product).sections)
  ) {
    const p = raw as Product
    const gallery = Array.isArray(p.gallery) ? p.gallery.filter(Boolean) : []
    return {
      ...p,
      specs: Array.isArray(p.specs) ? p.specs.filter(Boolean) : [],
      keyFeatures: normalizeKeyFeatures(raw),
      gallery,
      image: p.image || gallery[0] || "/images/icon.png",
      rating: typeof p.rating === "number" ? p.rating : 0,
      reviewsCount: typeof p.reviewsCount === "number" ? p.reviewsCount : 0,
      claimedPercent:
        typeof p.claimedPercent === "number" ? p.claimedPercent : 0,
      discount: typeof p.discount === "number" ? p.discount : 0,
    }
  }

  const dto = raw as LiveProductDto
  const price = toNumber(dto.price, 0)
  const compareAt = toOptionalNumber(dto.compare_price)
  const discount =
    toOptionalNumber(dto.discount_percent) ??
    toOptionalNumber(dto.discount) ??
    (compareAt && compareAt > price
      ? Math.round(((compareAt - price) / compareAt) * 100)
      : 0)

  const title =
    toStringOrEmpty(dto.title) ||
    toStringOrEmpty(dto.name) ||
    "Untitled Product"
  const brand = nameFromValue(dto.brand) || "Unknown"
  const category = nameFromValue(dto.category) || "Uncategorized"
  const subcategory = nameFromValue(dto.subcategory) || undefined

  const gallery = [
    ...toCleanStringArray(dto.gallery),
    ...toCleanStringArray(dto.gallery_images),
  ].filter((v, i, arr) => arr.indexOf(v) === i)
  const image = toStringOrEmpty(dto.image) || gallery[0] || "/images/icon.png"

  const specList = normalizeSpecList(dto)
  const specs = buildSpecs(dto, specList)
  const specGroups = buildSpecGroups(dto, specList)
  const keyFeatures = normalizeKeyFeatures(dto)
  const description = stripHtmlToParagraphs(dto.description)
  const stock = normalizeStock(dto)
  const stockQuantity = toOptionalNumber(dto.stock_quantity)
  const variants = normalizeVariants(dto, price)

  return {
    id: dto.id,
    slug: toStringOrEmpty(dto.slug) || undefined,
    brand,
    title,
    category,
    subcategory,
    specs,
    keyFeatures,
    price,
    oldPrice: compareAt && compareAt > price ? compareAt : undefined,
    discount: Math.max(0, Math.round(discount)),
    rating: toOptionalNumber(dto.rating) ?? 0,
    reviewsCount:
      toOptionalNumber(dto.reviews_count) ??
      toOptionalNumber(dto.reviewsCount) ??
      0,
    stock,
    badge: toStringOrEmpty(dto.badge) || undefined,
    sections: normalizeSections(dto),
    image,
    claimedPercent: toOptionalNumber(dto.claimedPercent) ?? 0,
    sold: toOptionalNumber(dto.sold),
    total: toOptionalNumber(dto.total),
    save:
      toOptionalNumber(dto.save) ??
      (compareAt && compareAt > price
        ? Math.round(compareAt - price)
        : undefined),
    sku: toStringOrEmpty(dto.sku) || undefined,
    model: toStringOrEmpty(dto.model) || undefined,
    warranty: extractWarranty(dto, specList),
    gallery: gallery.length > 0 ? gallery : [image],
    description: description || undefined,
    specGroups,
    specList,
    productType:
      toStringOrEmpty(dto.product_type) ||
      (variants && variants.length > 0 ? "variant" : "single"),
    stockQuantity,
    variants,
    priceRange: toStringOrEmpty(dto.price_range) || undefined,
  }
}

export function adaptLiveProductList(items: unknown): Product[] {
  if (!Array.isArray(items)) return []
  return items
    .filter((item): item is LiveProductDto | Product => isRecord(item))
    .map((item) => adaptLiveProduct(item as LiveProductDto))
}

function toPositiveInt(value: unknown): number | undefined {
  const n = toOptionalNumber(value)
  if (n === undefined) return undefined
  const rounded = Math.round(n)
  return rounded >= 0 ? rounded : undefined
}

export function adaptLiveFaqList(raw: unknown): ProductFaq[] {
  const source =
    isRecord(raw) && Array.isArray(raw.data)
      ? raw.data
      : Array.isArray(raw)
        ? raw
        : []
  const faqs: ProductFaq[] = []

  for (const item of source) {
    if (!isRecord(item)) continue
    const question = toStringOrEmpty(item.question)
    const answer = toStringOrEmpty(item.answer)
    if (!question || !answer) continue

    const faq: ProductFaq = { question, answer }
    const id = item.id
    if (typeof id === "string" || typeof id === "number") {
      faq.id = id
    }
    faqs.push(faq)
  }

  return faqs
}

function normalizeBreakdown(
  raw: unknown,
  totalCount: number
): ProductReviewBreakdownItem[] {
  const byStar = new Map<number, number>()
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!isRecord(item)) continue
      const star = Math.round(toNumber(item.star, NaN))
      if (star < 1 || star > 5) continue
      const total = Math.max(
        0,
        Math.round(toNumber(item.total ?? item.count, 0))
      )
      byStar.set(star, total)
    }
  }

  const breakdown: ProductReviewBreakdownItem[] = []
  for (let star = 5; star >= 1; star -= 1) {
    breakdown.push({ star, total: byStar.get(star) ?? 0 })
  }

  // If the API omitted breakdown but provided a count, keep it honest (all zeros) rather than guessing.
  // If a total was provided and breakdown sums mismatch, we still return the parsed breakdown as-is.
  void totalCount
  return breakdown
}

function normalizeReviewSummary(
  raw: unknown
): ProductReviewSummary | undefined {
  if (!isRecord(raw)) return undefined
  const count = Math.max(0, Math.round(toNumber(raw.count, 0)))
  const averageRaw = toNumber(raw.average, 0)
  const average = Math.min(
    5,
    Math.max(0, Number.isFinite(averageRaw) ? averageRaw : 0)
  )
  const breakdown = normalizeBreakdown(raw.breakdown, count)
  return { average, count, breakdown }
}

function normalizeReviewDate(value: unknown): string {
  const dateStr = toStringOrEmpty(value)
  if (!dateStr) return ""
  // Keep ISO/date strings as-is; UI formats safely.
  return dateStr
}

export function adaptLiveReviewsResponse(
  payload: unknown,
  fallbackPage = 1
): ProductReviewsPage {
  const root = isRecord(payload) ? payload : {}
  const dataSource = Array.isArray(root.data)
    ? root.data
    : Array.isArray(payload)
      ? payload
      : []
  const meta = isRecord(root.meta) ? root.meta : undefined
  const safeFallbackPage =
    Number.isFinite(fallbackPage) && fallbackPage > 0
      ? Math.floor(fallbackPage)
      : 1
  const currentPage = Math.max(
    1,
    toPositiveInt(meta?.current_page) ?? safeFallbackPage
  )
  const lastPage = Math.max(currentPage, toPositiveInt(meta?.last_page) ?? 1)

  const reviews: ProductReview[] = []
  const usedIds = new Set<string>()

  dataSource.forEach((item, index) => {
    if (!isRecord(item)) return

    const rawAuthor = toStringOrEmpty(item.name) || toStringOrEmpty(item.author)
    const author = rawAuthor || "Customer"
    const ratingNum = toNumber(item.rating, NaN)
    if (!Number.isFinite(ratingNum)) return
    const rating = Math.min(5, Math.max(1, Math.round(ratingNum)))
    const comment = toStringOrEmpty(item.comment)
    const date = normalizeReviewDate(item.date ?? item.created_at)

    const rawId = item.id
    let id: string
    if (typeof rawId === "string" && rawId.trim()) {
      id = rawId.trim()
    } else if (typeof rawId === "number" && Number.isFinite(rawId)) {
      id = String(rawId)
    } else {
      id = `review-p${currentPage}-${index + 1}-${
        author
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "customer"
      }`
    }

    // Ensure deterministic uniqueness within the page.
    let uniqueId = id
    let suffix = 2
    while (usedIds.has(uniqueId)) {
      uniqueId = `${id}-${suffix}`
      suffix += 1
    }
    usedIds.add(uniqueId)

    reviews.push({ id: uniqueId, author, rating, date, comment })
  })

  const summary = normalizeReviewSummary(root.summary)

  return { reviews, summary, currentPage, lastPage }
}
