import {
  getBuilderCategories,
  getBuilderComponents,
} from "@/lib/api/builder.api"
import { getProductsByCategory } from "@/lib/api/product.api"
import { PC_CATEGORIES } from "@/lib/data/Categories.data"
import ChooseComponentClient from "./ChooseComponentClient"

export const dynamic = "force-dynamic"

export default async function ChooseComponentPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>
}) {
  const params = await searchParams
  const category = params.cat || "processors"
  const localMatch = PC_CATEGORIES.find(
    (item) => item.id === category || item.slug === category
  )

  let categoryName = localMatch?.name
  let productSlug = localMatch?.slug ?? category

  if (!localMatch) {
    try {
      const liveCategories = await getBuilderCategories("pc")
      const liveMatch = liveCategories.find(
        (item) => String(item.id) === category || item.slug === category
      )
      if (liveMatch) {
        categoryName = liveMatch.name
        productSlug = liveMatch.slug
      }
    } catch (error) {
      console.warn(
        "[pc-builder/choose] Failed to resolve live category; using URL slug.",
        error
      )
    }
  }

  // Prefer builder components endpoint when it returns real products; fall back to category products.
  const builderProducts = await getBuilderComponents("pc", productSlug)
  const productsPromise =
    builderProducts.length > 0
      ? Promise.resolve(builderProducts)
      : getProductsByCategory([productSlug])

  return (
    <ChooseComponentClient
      category={category}
      categoryName={categoryName}
      productsPromise={productsPromise}
    />
  )
}
