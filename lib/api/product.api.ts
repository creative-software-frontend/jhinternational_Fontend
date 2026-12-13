import {
  featuredProducts,
  newArrivals,
  products,
  topDeals,
} from "../data/products.data"
import { categories, type Category } from "../data/Categories.data"
import type { Product } from "../data/types"
import type { FilterGroup } from "../types/filter"
import {
  applyProductQuery,
  tokenizeWords,
  type ProductFilterQuery,
} from "../utils/product-query"
import { ApiError, apiFetch, isApiConfigured } from "./client"

export interface ProductQueryParams extends ProductFilterQuery {
  categorySlug?: string[]
  section?: string
  page?: number
  limit?: number
}

interface ProductListApiData {
  items: Product[]
  filters?: FilterGroup[]
}

type ProductListResponse = Product[] | ProductListApiData

function isProductListData(
  data: ProductListResponse
): data is ProductListApiData {
  return !Array.isArray(data) && Array.isArray(data.items)
}

function findPathToSlug(
  nodes: Category[],
  slug: string,
  trail: Category[] = []
): Category[] | null {
  for (const node of nodes) {
    const nextTrail = [...trail, node]
    if (node.slug.toLowerCase() === slug) return nextTrail

    const nested = findPathToSlug(node.children ?? [], slug, nextTrail)
    if (nested) return nested
  }

  return null
}

function findCategoryPath(slugs: string[]): Category[] {
  if (slugs.length === 0) return []

  let level = categories
  const path: Category[] = []

  for (const slug of slugs) {
    const next = level.find(
      (node) => node.slug.toLowerCase() === slug.toLowerCase()
    )
    if (!next) {
      path.length = 0
      break
    }
    path.push(next)
    level = next.children ?? []
  }

  if (path.length === slugs.length) return path

  const lastSlug = slugs.at(-1)?.toLowerCase()
  if (!lastSlug) return []

  return findPathToSlug(categories, lastSlug) ?? []
}

/**
 * Maps known category-tree slugs onto the exact `product.category` values used
 * by the bundled product data. Kept explicit so browsing a parent category
 * (for example "laptops") never leaks products from unrelated leaves such as a
 * "Processor" facet inside the laptop tree.
 */
const CATEGORY_SLUG_TO_PRODUCT_CATEGORY: Record<string, string> = {
  laptops: "Laptops",
  laptop: "Laptops",
  monitors: "Monitors",
  monitor: "Monitors",
  keyboards: "Keyboards",
  keyboard: "Keyboards",
  networking: "Networking",
  processors: "Processors",
  motherboards: "Motherboard",
  motherboard: "Motherboard",
  "graphics-cards": "Graphics Cards",
  ram: "RAM",
  "power-supplies": "Power Supply",
  "power-supply": "Power Supply",
  "cpu-coolers": "CPU Cooler",
  "cpu-cooler": "CPU Cooler",
  cases: "PC Case",
  "pc-case": "PC Case",
  ssd: "SSD",
  "cc-camera": "CC Camera",
  "dvr-nvr": "DVR NVR",
  ups: "UPS",
  "cables-connectors": "Cables Connectors",
}

/** Product categories that belong to each top-level category slug. */
const TOP_LEVEL_PRODUCT_CATEGORIES: Record<string, string[]> = {
  laptops: ["Laptops"],
  desktops: [],
  "computer-components": [
    "Processors",
    "Motherboard",
    "Graphics Cards",
    "RAM",
    "Power Supply",
    "CPU Cooler",
    "PC Case",
  ],
  "storage-devices": ["SSD"],
  monitors: ["Monitors"],
  accessories: ["Keyboards"],
  networking: ["Networking"],
  cameras: ["CC Camera", "DVR NVR", "Cables Connectors", "UPS"],
  "office-equipments": ["UPS"],
  gadgets: [],
  "phone-tab": [],
}

function matchesCategoryTokens(
  product: Product,
  targets: string[][]
): boolean {
  const productTokens = tokenizeWords(product.category)
  if (productTokens.length === 0) return false

  const productSet = new Set(productTokens)

  return targets.some((target) => {
    if (target.length === 0) return false
    const targetSet = new Set(target)
    const productIsSubset = productTokens.every((token) =>
      targetSet.has(token)
    )
    const targetIsSubset = target.every((token) => productSet.has(token))
    return productIsSubset || targetIsSubset
  })
}

function filterByCategory(
  productList: Product[],
  categorySlug: string[]
): Product[] {
  const path = findCategoryPath(categorySlug)

  // Unknown tree paths (for example `/category/power-supply` from a product
  // breadcrumb) still resolve through the explicit slug map or token matching.
  if (path.length === 0) {
    const direct =
      CATEGORY_SLUG_TO_PRODUCT_CATEGORY[
        categorySlug.at(-1)?.toLowerCase() ?? ""
      ]

    if (direct) {
      return productList.filter((product) => product.category === direct)
    }

    const fallbackTargets = [tokenizeWords(categorySlug.at(-1) ?? "")]
    return productList.filter((product) =>
      matchesCategoryTokens(product, fallbackTargets)
    )
  }

  const topLevelSlug = path[0].slug.toLowerCase()
  const allowedCategories = TOP_LEVEL_PRODUCT_CATEGORIES[topLevelSlug]

  // Prefer the most specific resolved node that maps to a real product
  // category, but only when it belongs to the current top-level branch.
  for (let index = path.length - 1; index >= 0; index -= 1) {
    const mapped =
      CATEGORY_SLUG_TO_PRODUCT_CATEGORY[path[index].slug.toLowerCase()]
    if (!mapped) continue
    if (allowedCategories && !allowedCategories.includes(mapped)) continue
    return productList.filter((product) => product.category === mapped)
  }

  if (allowedCategories) {
    return productList.filter((product) =>
      allowedCategories.includes(product.category)
    )
  }

  return productList
}

function buildApiQuery(
  params: ProductQueryParams
): Record<string, string | number | boolean | undefined> {
  const availability = Array.from(
    new Set([
      ...(params.availability ?? []),
      ...(params.filters?.availability ?? []),
    ])
  )

  const query: Record<string, string | number | boolean | undefined> = {
    page: params.page,
    limit: params.limit,
    sort: params.sort,
    q: params.q,
    category: params.categorySlug?.at(-1),
    brand: params.brand ?? params.filters?.brand?.join(","),
    min_price: params.minPrice,
    max_price: params.maxPrice,
    availability: availability.length > 0 ? availability.join(",") : undefined,
    section: params.section,
  }

  for (const [key, values] of Object.entries(params.filters ?? {})) {
    if (key === "brand" || key === "availability") continue
    if (values.length > 0) query[key] = values.join(",")
  }

  return query
}

/**
 * Unified product query used by listings, search and category routes.
 *
 * - API mode: calls `GET /products` through `apiFetch`.
 * - Mock mode: performs hierarchical category matching, faceted filtering,
 *   free-text search and sorting against the bundled product data.
 */
export async function queryProducts(
  params: ProductQueryParams = {}
): Promise<Product[]> {
  if (isApiConfigured()) {
    const response = await apiFetch<ProductListResponse>("/products", {
      query: buildApiQuery(params),
    })
    const data = response.data
    return isProductListData(data) ? data.items : data
  }

  let result = products

  if (params.section) {
    result = result.filter((product) =>
      product.sections.some((section) => section === params.section)
    )
  }

  if (params.categorySlug && params.categorySlug.length > 0) {
    result = filterByCategory(result, params.categorySlug)
  }

  return applyProductQuery(result, params)
}

async function fetchProductCollection(
  path: string,
  limit?: number
): Promise<Product[]> {
  const response = await apiFetch<Product[]>(path, {
    query: limit !== undefined ? { limit } : undefined,
  })
  return response.data
}

// fetch all products
export async function getAllProducts(): Promise<Product[]> {
  if (isApiConfigured()) {
    return queryProducts({ limit: 100 })
  }
  return products
}

// fetch a single product by its slug or numeric id
export async function getProductBySlugOrId(
  slugOrId: string
): Promise<Product | undefined> {
  if (isApiConfigured()) {
    try {
      const response = await apiFetch<Product>(
        `/products/${encodeURIComponent(slugOrId)}`
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return undefined
      throw error
    }
  }

  const lookup = slugOrId.trim().toLowerCase()

  return products.find(
    (product) =>
      product.slug?.toLowerCase() === lookup ||
      String(product.id) === lookup
  )
}

// fetch related products, prioritising the same category then the same brand
export async function getRelatedProducts(
  product: Product,
  limit = 5
): Promise<Product[]> {
  if (isApiConfigured()) {
    const identifier = product.slug ?? String(product.id)
    const response = await apiFetch<Product[]>(
      `/products/${encodeURIComponent(identifier)}/related`,
      { query: { limit } }
    )
    return response.data
  }

  const sameCategory = products.filter(
    (item) => item.id !== product.id && item.category === product.category
  )
  const sameBrand = products.filter(
    (item) =>
      item.id !== product.id &&
      item.brand === product.brand &&
      item.category !== product.category
  )
  const featured = products.filter(
    (item) => item.id !== product.id && item.sections.includes("featured")
  )

  const result: Product[] = []
  const seenIds = new Set<Product["id"]>()

  for (const candidate of [
    ...sameCategory,
    ...sameBrand,
    ...featured,
    ...products,
  ]) {
    if (result.length >= limit) break
    if (candidate.id === product.id || seenIds.has(candidate.id)) continue

    seenIds.add(candidate.id)
    result.push(candidate)
  }

  return result
}

// fetch latest products
export async function getLatestProducts(): Promise<Product[]> {
  if (isApiConfigured()) {
    return fetchProductCollection("/products/latest")
  }
  return [...newArrivals]
}

// fetch exclusive deal products
export async function getExclusiveDealProducts(): Promise<Product[]> {
  if (isApiConfigured()) {
    const deals = await fetchProductCollection("/products/exclusive-deals", 6)
    return deals.slice(0, 6)
  }
  return [...topDeals].slice(0, 6)
}

// fetch featured products
export async function getFeaturedProducts(): Promise<Product[]> {
  if (isApiConfigured()) {
    const featured = await fetchProductCollection("/products/featured", 6)
    return featured.slice(0, 6)
  }
  return [...featuredProducts].slice(0, 6)
}

// fetch products by nested category slug path
export async function getProductsByCategory(
  categorySlug: string[]
): Promise<Product[]> {
  return queryProducts({ categorySlug })
}

// fetch flash deal products
export async function getFlashDealProducts(
  category?: string
): Promise<Product[]> {
  if (isApiConfigured()) {
    const deals = await fetchProductCollection("/products/flash-deals", 4)
    if (!category || category.toLowerCase().includes("all")) return deals
    return deals.filter(
      (product) => product.category.toLowerCase() === category.toLowerCase()
    )
  }

  const flashDealProducts = products.slice(0, 4)
  if (category?.toLowerCase().includes("all")) return flashDealProducts
  return flashDealProducts.filter(
    (product) => product.category.toLowerCase() === category?.toLowerCase()
  )
}

// fetch products by brand
export async function getProductsByBrand(
  brandName: string
): Promise<Product[]> {
  return queryProducts({ brand: brandName })
}
