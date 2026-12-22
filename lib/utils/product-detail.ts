import type {
  Product,
  ProductFaq,
  ProductMeasurement,
  ProductReview,
  ProductSpecGroup,
  ProductSpecItem,
} from "@/lib/data/types"

export interface ResolvedProductDetails {
  sku?: string
  model?: string
  warranty?: string
  gallery: string[]
  description?: string
  measurements: ProductMeasurement
  specGroups: ProductSpecGroup[]
  faqs: ProductFaq[]
  reviews: ProductReview[]
}

function toNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function dedupeStrings(values: Array<string | undefined>): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  for (const value of values) {
    const cleaned = toNonEmptyString(value)
    if (!cleaned || seen.has(cleaned)) continue
    seen.add(cleaned)
    result.push(cleaned)
  }

  return result
}

function cleanSpecItems(
  items: ProductSpecItem[] | undefined
): ProductSpecItem[] {
  if (!Array.isArray(items)) return []

  return items
    .map((item) => {
      const label = toNonEmptyString(item?.label)
      const value = toNonEmptyString(item?.value)
      if (!label || !value) return null
      return { label, value }
    })
    .filter((item): item is ProductSpecItem => item !== null)
}

function cleanMeasurements(
  measurements: ProductMeasurement | undefined
): ProductMeasurement {
  if (!measurements) return {}

  const cleaned: ProductMeasurement = {}
  const dimensions = toNonEmptyString(measurements.dimensions)
  const weight = toNonEmptyString(measurements.weight)
  const screenSize = toNonEmptyString(measurements.screenSize)
  const formFactor = toNonEmptyString(measurements.formFactor)
  const extra = cleanSpecItems(measurements.extra)

  if (dimensions) cleaned.dimensions = dimensions
  if (weight) cleaned.weight = weight
  if (screenSize) cleaned.screenSize = screenSize
  if (formFactor) cleaned.formFactor = formFactor
  if (extra.length > 0) cleaned.extra = extra

  return cleaned
}

function toSpecItem(spec: string, index: number): ProductSpecItem {
  const separatorIndex = spec.indexOf(":")
  if (separatorIndex > 0 && separatorIndex <= 40) {
    const label = toNonEmptyString(spec.slice(0, separatorIndex))
    const value = toNonEmptyString(spec.slice(separatorIndex + 1))
    if (label && value) return { label, value }
  }

  return { label: `Key Feature ${index + 1}`, value: spec.trim() }
}

function cleanSpecGroups(
  groups: ProductSpecGroup[] | undefined
): ProductSpecGroup[] {
  if (!Array.isArray(groups)) return []

  return groups
    .map((group) => {
      const name = toNonEmptyString(group?.group) ?? "Specifications"
      const items = cleanSpecItems(group?.items)
      return { group: name, items }
    })
    .filter((group) => group.items.length > 0)
}

function buildKeySpecItems(specs: string[] | undefined): ProductSpecItem[] {
  if (!Array.isArray(specs)) return []

  return specs
    .map((spec) => (typeof spec === "string" ? spec.trim() : ""))
    .filter((spec) => spec.length > 0)
    .map((spec, index) => toSpecItem(spec, index))
    .filter((item) => item.label.length > 0 && item.value.length > 0)
}

export function getMeasurementItems(
  measurements: ProductMeasurement
): ProductSpecItem[] {
  const items: ProductSpecItem[] = []

  if (measurements.dimensions) {
    items.push({ label: "Dimensions", value: measurements.dimensions })
  }
  if (measurements.weight) {
    items.push({ label: "Weight", value: measurements.weight })
  }
  if (measurements.screenSize) {
    items.push({ label: "Screen Size", value: measurements.screenSize })
  }
  if (measurements.formFactor) {
    items.push({ label: "Form Factor", value: measurements.formFactor })
  }
  if (measurements.extra?.length) {
    items.push(...measurements.extra)
  }

  return items
}

export function getProductReviewCount(product: Product): number {
  if (product.reviewsCount > 0) return product.reviewsCount
  return product.reviews?.length ?? 0
}

export function getProductCategoryHref(category: string): string {
  const slug = category
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

  return `/category/${slug}`
}

function dedupeSpecItems(items: ProductSpecItem[]): ProductSpecItem[] {
  const seen = new Set<string>()
  const result: ProductSpecItem[] = []

  for (const item of items) {
    const key = item.label.trim().toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    result.push(item)
  }

  return result
}

export function resolveProductDetails(
  product: Product
): ResolvedProductDetails {
  const gallery = dedupeStrings([product.image, ...(product.gallery ?? [])])
  const measurements = cleanMeasurements(product.measurements)
  const description = toNonEmptyString(product.description)

  const providedItems = cleanSpecGroups(product.specGroups).flatMap(
    (group) => group.items
  )
  const specItems = dedupeSpecItems(
    providedItems.length > 0 ? providedItems : buildKeySpecItems(product.specs)
  )

  const specGroups: ProductSpecGroup[] =
    specItems.length > 0 ? [{ group: "Specifications", items: specItems }] : []

  // TODO(backend): Send warranty, sku, model, description, measurements, specGroups, faqs, and reviews
  // when available. This resolver intentionally avoids fabricating missing product content.
  return {
    sku: toNonEmptyString(product.sku),
    model: toNonEmptyString(product.model),
    warranty: toNonEmptyString(product.warranty),
    gallery: gallery.length > 0 ? gallery : dedupeStrings([product.image]),
    description,
    measurements,
    specGroups,
    faqs: Array.isArray(product.faqs) ? product.faqs : [],
    reviews: Array.isArray(product.reviews) ? product.reviews : [],
  }
}
