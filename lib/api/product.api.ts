import {
  bestSellers,
  featuredProducts,
  newArrivals,
  products,
  topDeals,
} from "../data/products.data"
import { categories, type Category } from "../data/Categories.data"
import type { Product, ProductFaq, ProductReviewsPage } from "../data/types"
import {
  applyProductQuery,
  tokenizeWords,
  type ProductFilterQuery,
} from "../utils/product-query"
import { cache } from "react"
import { ApiError, apiFetch, getAuthToken, isMockMode } from "./client"
import {
  adaptLiveFaqList,
  adaptLiveProductList,
  adaptLiveReviewsResponse,
} from "./adapters/product.adapter"

export interface ProductQueryParams extends ProductFilterQuery {
  categorySlug?: string[]
  section?: string
  page?: number
  limit?: number
}

type ProductListResponse = unknown

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function extractProductItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (!isRecord(payload)) return []

  // Laravel paginator style: { data: [...], meta: {...} }
  if (Array.isArray(payload.data)) return payload.data

  // Some APIs: { items: [...] }
  if (Array.isArray(payload.items)) return payload.items

  // Nested: { data: { data: [...] } } or { data: { items: [...] } }
  if (isRecord(payload.data)) {
    if (Array.isArray(payload.data.data)) return payload.data.data
    if (Array.isArray(payload.data.items)) return payload.data.items
  }

  return []
}

function normalizePerPage(limit: number | undefined, fallback: number): number {
  const value = limit ?? fallback
  if (!Number.isFinite(value) || value <= 0) return fallback
  return Math.min(50, Math.floor(value))
}

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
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

function matchesCategoryTokens(product: Product, targets: string[][]): boolean {
  const productTokens = tokenizeWords(product.category)
  if (productTokens.length === 0) return false

  const productSet = new Set(productTokens)

  return targets.some((target) => {
    if (target.length === 0) return false
    const targetSet = new Set(target)
    const productIsSubset = productTokens.every((token) => targetSet.has(token))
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

type QueryPrimitive = string | number | boolean
type ApiQuery = Record<string, QueryPrimitive | QueryPrimitive[] | undefined>

function buildApiQuery(params: ProductQueryParams): ApiQuery {
  const availability = Array.from(
    new Set([
      ...(params.availability ?? []),
      ...(params.filters?.availability ?? []),
    ])
  )

  const query: ApiQuery = {
    page: params.page,
    per_page: normalizePerPage(params.limit, 36),
    sort: params.sort,
    search: params.q,
    brand: params.brand ?? params.filters?.brand?.join(","),
    min_price: params.minPrice,
    max_price: params.maxPrice,
    availability: availability.length > 0 ? availability.join(",") : undefined,
  }

  const hasCategorySlug =
    Array.isArray(params.categorySlug) && params.categorySlug.length > 0

  for (const [key, values] of Object.entries(params.filters ?? {})) {
    if (key === "brand" || key === "availability") continue
    const cleaned = values
      .map((v) => v.trim())
      .filter((v) => v.length > 0)
    if (cleaned.length === 0) continue

    if (hasCategorySlug) {
      query[`spec[${key}][]`] = cleaned
    } else {
      query[key] = cleaned.join(",")
    }
  }

  return query
}

async function fetchLiveProductList(
  path: string,
  query: ApiQuery,
  revalidateSeconds?: number
): Promise<Product[]> {
  const response = await apiFetch<ProductListResponse>(path, {
    query,
    ...(revalidateSeconds !== undefined
      ? { next: { revalidate: revalidateSeconds } }
      : {}),
  })
  return adaptLiveProductList(extractProductItems(response.data))
}

async function queryLiveProducts(
  params: ProductQueryParams,
  revalidateSeconds?: number
): Promise<Product[]> {
  const lastSlug = params.categorySlug?.at(-1)
  const query = buildApiQuery(params)

  if (lastSlug) {
    try {
      return await fetchLiveProductList(
        `/product-categories/${encodeURIComponent(lastSlug)}/products`,
        query,
        revalidateSeconds
      )
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return []
      }
      throw error
    }
  }

  if (params.section === "newArrivals") {
    return fetchLiveProductList("/products/latest", query, revalidateSeconds)
  }

  if (params.section === "featured") {
    return fetchLiveProductList("/products/featured", query, revalidateSeconds)
  }

  if (params.section === "topDeals") {
    return fetchLiveProductList(
      "/products/exclusive-deals",
      query,
      revalidateSeconds
    )
  }

  if (params.section === "bestSellers") {
    return fetchLiveProductList(
      "/products/best-sellers",
      query,
      revalidateSeconds
    )
  }

  return fetchLiveProductList("/products", query, revalidateSeconds)
}

/**
 * Unified product query used by listings, search and category routes.
 *
 * - Live mode (default): calls Laravel API endpoints (cached 60s).
 * - Mock mode (development only): filters bundled product data.
 */
export async function queryProducts(
  params: ProductQueryParams = {}
): Promise<Product[]> {
  if (!isMockMode()) {
    return queryLiveProducts(params, 60)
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

// fetch all products
export async function getAllProducts(): Promise<Product[]> {
  if (!isMockMode()) {
    // Bounded fetch for safety (no 50+ page dumps by default).
    return queryProducts({ limit: 50 })
  }
  return products
}

// fetch a single product by its slug or numeric id.
// React.cache dedupes generateMetadata + ProductPage within the same request only.
export const getProductBySlugOrId = cache(
  async (slugOrId: string): Promise<Product | undefined> => {
    if (!isMockMode()) {
      try {
        const response = await apiFetch<unknown>(
          `/products/${encodeURIComponent(slugOrId)}`,
          { next: { revalidate: 30 } }
        )
        const adapted = adaptLiveProductList([response.data])
        return adapted[0]
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return undefined
        throw error
      }
    }

    const lookup = slugOrId.trim().toLowerCase()

    return products.find(
      (product) =>
        product.slug?.toLowerCase() === lookup || String(product.id) === lookup
    )
  }
)

// fetch related products, prioritising the same category then the same brand
export async function searchProducts(
  query: string,
  params: Omit<ProductQueryParams, "q"> = {}
): Promise<Product[]> {
  const q = query.trim()
  if (isMockMode()) {
    return filterByCategory(
      applyProductQuery(products, { ...params, q: q || undefined }),
      params.categorySlug ?? []
    )
  }
  if (!q) return queryProducts(params)

  // Live /search?q=a was observed to redirect (302) on current server; require >=2 chars
  // to avoid broken redirects while keeping normal searches on the real endpoint.
  // Arbitrary user search terms stay uncached so the Data Cache is not polluted.
  if (q.length < 2) {
    return queryLiveProducts({ ...params, q })
  }

  const { search, ...rest } = buildApiQuery({ ...params, q })
  void search
  return fetchLiveProductList("/search", { ...rest, q })
}

export async function getRelatedProducts(
  product: Product,
  limit = 5
): Promise<Product[]> {
  if (!isMockMode()) {
    const perPage = normalizePerPage(limit + 1, 6)

    if (product.slug) {
      try {
        const items = await fetchLiveProductList(
          `/products/${encodeURIComponent(product.slug)}/related`,
          { per_page: perPage },
          60
        )
        const filtered = items.filter(
          (item) => String(item.id) !== String(product.id)
        )
        if (filtered.length > 0) return filtered.slice(0, limit)
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 404) throw error
      }
    }

    // Use only the real category for related products (subcategory is a brand/facet like "HP").
    const categorySlug = toSlug(product.category)
    if (categorySlug) {
      try {
        const items = await fetchLiveProductList(
          `/product-categories/${encodeURIComponent(categorySlug)}/products`,
          { per_page: perPage },
          60
        )
        const filtered = items.filter(
          (item) => String(item.id) !== String(product.id)
        )
        if (filtered.length > 0) return filtered.slice(0, limit)
      } catch (error) {
        // If category endpoint is missing/mismatched, fall back to generic products.
        if (!(error instanceof ApiError) || error.status !== 404) {
          throw error
        }
      }
    }

    const fallback = await fetchLiveProductList(
      "/products",
      { per_page: perPage },
      60
    )
    return fallback
      .filter((item) => String(item.id) !== String(product.id))
      .slice(0, limit)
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
  if (!isMockMode()) {
    return fetchLiveProductList("/products/latest", { per_page: 6 }, 60)
  }
  return [...newArrivals]
}

// fetch exclusive deal products
export async function getExclusiveDealProducts(): Promise<Product[]> {
  if (!isMockMode()) {
    return (
      await fetchLiveProductList(
        "/products/exclusive-deals",
        { per_page: 6 },
        60
      )
    ).slice(0, 6)
  }
  return [...topDeals].slice(0, 6)
}

// fetch featured products
export async function getFeaturedProducts(): Promise<Product[]> {
  if (!isMockMode()) {
    return (
      await fetchLiveProductList("/products/featured", { per_page: 6 }, 60)
    ).slice(0, 6)
  }
  return [...featuredProducts].slice(0, 6)
}

// fetch best seller products
export async function getBestSellerProducts(): Promise<Product[]> {
  if (!isMockMode()) {
    return (
      await fetchLiveProductList("/products/best-sellers", { per_page: 6 }, 60)
    ).slice(0, 6)
  }
  return [...bestSellers].slice(0, 6)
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
  if (!isMockMode()) {
    // TODO(backend): replace with /products/flash-deals when available.
    const deals = await fetchLiveProductList("/products", { per_page: 6 }, 60)
    const limited = deals.slice(0, 4)
    if (!category || category.toLowerCase().includes("all")) return limited
    return limited.filter(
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

function findMockProductBySlug(slug: string): Product | undefined {
  const lookup = slug.trim().toLowerCase()
  return products.find(
    (product) =>
      product.slug?.toLowerCase() === lookup || String(product.id) === lookup
  )
}

export async function getProductFaqs(slug: string): Promise<ProductFaq[]> {
  if (!isMockMode()) {
    try {
      const response = await apiFetch<unknown>(
        `/products/${encodeURIComponent(slug)}/faqs`,
        { next: { revalidate: 30 } }
      )
      return adaptLiveFaqList(response.data)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return []
      throw error
    }
  }

  const product = findMockProductBySlug(slug)
  return product?.faqs ?? []
}

export async function getProductReviews(
  slug: string,
  page = 1
): Promise<ProductReviewsPage> {
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1

  if (!isMockMode()) {
    try {
      const response = await apiFetch<unknown>(
        `/products/${encodeURIComponent(slug)}/reviews`,
        {
          query: safePage > 1 ? { page: safePage } : undefined,
          next: { revalidate: 30 },
        }
      )
      // Response shape: { summary, data, meta } (summary/meta are top-level).
      return adaptLiveReviewsResponse(response)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return { reviews: [], currentPage: 1, lastPage: 1 }
      }
      throw error
    }
  }

  const product = findMockProductBySlug(slug)
  return { reviews: product?.reviews ?? [], currentPage: 1, lastPage: 1 }
}

export async function submitProductFaq(
  slug: string,
  question: string
): Promise<{ message: string }> {
  const trimmed = question.trim()
  if (!trimmed) {
    throw new ApiError(422, "Question is required.")
  }
  if (trimmed.length > 1000) {
    throw new ApiError(422, "Question must be 1000 characters or fewer.")
  }

  if (isMockMode()) {
    return { message: "Question submitted. It will appear here once answered." }
  }

  const token = getAuthToken()
  if (!token) {
    throw new ApiError(401, "Please sign in to ask a question.")
  }

  const response = await apiFetch<{ message?: string }>(
    `/products/${encodeURIComponent(slug)}/faqs`,
    {
      method: "POST",
      requiresAuth: true,
      cache: "no-store",
      body: JSON.stringify({ question: trimmed }),
    }
  )

  return {
    message:
      typeof response.message === "string" && response.message.trim()
        ? response.message.trim()
        : "Question submitted. It will appear here once answered.",
  }
}

export async function submitProductReview(
  slug: string,
  payload: { rating: number; comment: string }
): Promise<{ message: string }> {
  const rating = payload.rating
  const comment = payload.comment.trim()

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(422, "Rating must be an integer between 1 and 5.")
  }
  if (!comment) {
    throw new ApiError(422, "Review comment is required.")
  }
  if (comment.length > 2000) {
    throw new ApiError(422, "Review comment must be 2000 characters or fewer.")
  }

  if (isMockMode()) {
    return { message: "Thank you! Your review will be visible after approval." }
  }

  const token = getAuthToken()
  if (!token) {
    throw new ApiError(401, "Please sign in to write a review.")
  }

  const response = await apiFetch<{ message?: string }>(
    `/products/${encodeURIComponent(slug)}/reviews`,
    {
      method: "POST",
      requiresAuth: true,
      cache: "no-store",
      body: JSON.stringify({ rating, comment }),
    }
  )

  return {
    message:
      typeof response.message === "string" && response.message.trim()
        ? response.message.trim()
        : "Thank you! Your review will be visible after approval.",
  }
}
