import type { Product, StockStatus } from "@/lib/data/types"

export interface ProductFilterQuery {
  brand?: string
  q?: string
  minPrice?: number
  maxPrice?: number
  availability?: string[]
  filters?: Record<string, string[]>
  sort?: string
}

const CATEGORY_STOP_WORDS = new Set(["and", "by", "for", "of", "the", "with"])

const AVAILABILITY_TO_STOCK: Record<string, StockStatus> = {
  in_stock: "inStock",
  pre_order: "preOrder",
  upcoming: "upComing",
  out_of_stock: "outOfStock",
  inStock: "inStock",
  preOrder: "preOrder",
  upComing: "upComing",
  outOfStock: "outOfStock",
  "in stock": "inStock",
  "out of stock": "outOfStock",
  "pre-order": "preOrder",
  "pre order": "preOrder",
}

/** Lowercases and strips punctuation/spaces so values compare predictably. */
export function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "")
}

/** Very light singularisation used for category token comparisons. */
export function singularizeWord(word: string): string {
  if (word.length > 3 && word.endsWith("ies")) {
    return `${word.slice(0, -3)}y`
  }
  if (word.endsWith("ss")) return word
  if (word.length > 1 && word.endsWith("s")) {
    return word.slice(0, -1)
  }
  return word
}

/** Splits a phrase into normalised, singularised, non-stop-word tokens. */
export function tokenizeWords(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(singularizeWord)
    .filter((token) => !CATEGORY_STOP_WORDS.has(token))
}

function buildNormalizedHaystack(product: Product): string {
  return normalizeToken(
    [
      product.title,
      product.brand,
      product.category,
      product.sku ?? "",
      product.model ?? "",
      product.description ?? "",
      ...product.specs,
    ].join(" ")
  )
}

function buildRawHaystack(product: Product): string {
  return [product.title, product.brand, product.category, ...product.specs]
    .join(" ")
    .toLowerCase()
}

function matchesSearch(product: Product, query: string): boolean {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .map((token) => normalizeToken(token))
    .filter(Boolean)

  if (tokens.length === 0) return true

  const haystack = buildNormalizedHaystack(product)
  return tokens.every((token) => haystack.includes(token))
}

function matchesBrand(product: Product, brands: string[]): boolean {
  if (brands.length === 0) return true

  const productBrand = normalizeToken(product.brand)
  return brands.some((brand) => {
    const target = normalizeToken(brand)
    if (!target) return false
    return productBrand === target
  })
}

export function matchesAvailability(
  product: Product,
  availability: string[]
): boolean {
  if (availability.length === 0) return true

  return availability.some((value) => {
    const trimmed = value.trim()
    if (!trimmed) return false
    const normalizedKey = trimmed.toLowerCase().replace(/[\s-]+/g, "_")
    const status =
      AVAILABILITY_TO_STOCK[normalizedKey] ??
      AVAILABILITY_TO_STOCK[trimmed] ??
      trimmed
    return status === product.stock
  })
}

function matchesScreenSize(product: Product, value: string): boolean {
  const rawHaystack = buildRawHaystack(product)
  const sizes = Array.from(
    rawHaystack.matchAll(/(\d{2})(?:\.\d+)?\s*(?:inch|inches|"|”)/gi)
  ).map((match) => Number(match[1]))

  if (sizes.length === 0) return false

  const range = value.match(/^(\d+)-(\d+)$/)
  if (range) {
    const min = Number(range[1])
    const max = Number(range[2])
    return sizes.some((size) => size >= min && size <= max)
  }

  const plus = value.match(/^(\d+)-plus$/)
  if (plus) {
    const min = Number(plus[1])
    return sizes.some((size) => size >= min)
  }

  return false
}

function matchesFacetValue(
  product: Product,
  key: string,
  value: string
): boolean {
  if (key === "screen_size" && matchesScreenSize(product, value)) {
    return true
  }

  const target = normalizeToken(value)
  if (!target) return false

  return buildNormalizedHaystack(product).includes(target)
}

function matchesFacetGroup(
  product: Product,
  key: string,
  values: string[]
): boolean {
  if (values.length === 0) return true
  if (key === "brand") return matchesBrand(product, values)
  if (key === "availability") return matchesAvailability(product, values)

  return values.some((value) => matchesFacetValue(product, key, value))
}

export function filterProducts(
  products: Product[],
  query: ProductFilterQuery
): Product[] {
  const brands = [
    ...(query.brand ? query.brand.split(",") : []),
    ...(query.filters?.brand ?? []),
  ]
    .map((brand) => brand.trim())
    .filter(Boolean)

  const availability = [
    ...(query.availability ?? []),
    ...(query.filters?.availability ?? []),
  ]

  const facetEntries = Object.entries(query.filters ?? {}).filter(
    ([key]) => key !== "brand" && key !== "availability"
  )

  return products.filter((product) => {
    if (query.q && !matchesSearch(product, query.q)) return false
    if (query.minPrice !== undefined && product.price < query.minPrice) {
      return false
    }
    if (query.maxPrice !== undefined && product.price > query.maxPrice) {
      return false
    }
    if (brands.length > 0 && !matchesBrand(product, brands)) return false
    if (availability.length > 0) {
      if (!matchesAvailability(product, availability)) return false
    }

    for (const [key, values] of facetEntries) {
      if (!matchesFacetGroup(product, key, values)) return false
    }

    return true
  })
}

export function sortProducts(products: Product[], sort?: string): Product[] {
  const list = [...products]

  switch (sort) {
    case "price_asc":
      return list.sort((a, b) => a.price - b.price)
    case "price_desc":
      return list.sort((a, b) => b.price - a.price)
    case "rating_desc":
    case "rating":
      return list.sort((a, b) => b.rating - a.rating)
    default:
      return list
  }
}

/** Applies search, filters and sorting to an already available product list. */
export function applyProductQuery(
  products: Product[],
  query: ProductFilterQuery
): Product[] {
  return sortProducts(filterProducts(products, query), query.sort)
}
