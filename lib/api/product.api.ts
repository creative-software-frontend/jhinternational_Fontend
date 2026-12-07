import {
  featuredProducts,
  newArrivals,
  products,
  topDeals,
} from "../data/products.data"
import type { Product } from "../data/types"

// fetch all products
export async function getAllProducts() {
  return products
}

// fetch a single product by its slug or numeric id
export async function getProductBySlugOrId(
  slugOrId: string
): Promise<Product | undefined> {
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
  const seenIds = new Set<number>()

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
export async function getLatestProducts() {
  return [...newArrivals]
}

// fetch exclusive deal products
export async function getExclusiveDealProducts() {
  return [...topDeals].slice(0, 6)
}

// fetch featured products
export async function getFeaturedProducts() {
  return [...featuredProducts].slice(0, 6)
}

// fetch products by id
export async function getProductsByCategory(categorySlug: string[]) {
  const currentSlug = categorySlug.at(-1)?.toLowerCase()
  if (!currentSlug) return []

  return products.filter(
    (product) =>
      product.category.toLowerCase().replaceAll(" ", "-") === currentSlug
  )
}
// fetch flash deal products
export async function getFlashDealProducts(category?: string | undefined) {
  const flashDealProducts = products.slice(0, 4)
  if (category?.toLowerCase().includes("all")) return flashDealProducts
  return flashDealProducts.filter(
    (product) => product.category.toLowerCase() === category?.toLowerCase()
  )
}
// fetch products by brand
export async function getProductsByBrand(brandName: string) {
  const brandProducts = products.filter(
    (product) => product.brand.toLowerCase() === brandName.toLowerCase()
  )
  return brandProducts || []
}
