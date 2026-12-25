import {
  getBuilderCategories,
  getBuilderComponents,
} from "@/lib/api/builder.api"
import { getProductsByCategory } from "@/lib/api/product.api"
import { CC_CATEGORIES } from "@/lib/data/Categories.data"
import ChooseCcComponentClient from "./ChooseComponentClient"

export const dynamic = "force-dynamic"

export default async function ChooseCcComponentPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>
}) {
  const params = await searchParams
  const category = params.cat || "cc-camera"
  const localMatch = CC_CATEGORIES.find(
    (item) => item.id === category || item.slug === category
  )

  let categoryName = localMatch?.name
  let productSlug = localMatch?.slug ?? category

  if (!localMatch) {
    try {
      const liveCategories = await getBuilderCategories("cc")
      const liveMatch = liveCategories.find(
        (item) => String(item.id) === category || item.slug === category
      )
      if (liveMatch) {
        categoryName = liveMatch.name
        productSlug = liveMatch.slug
      }
    } catch (error) {
      console.warn(
        "[cc-builder/choose] Failed to resolve live category; using URL slug.",
        error
      )
    }
  }

  // Prefer builder components endpoint when it returns real products; fall back to category products.
  const builderProducts = await getBuilderComponents("cc", productSlug)
  const productsPromise =
    builderProducts.length > 0
      ? Promise.resolve(builderProducts)
      : getProductsByCategory([productSlug])

  return (
    <ChooseCcComponentClient
      category={category}
      categoryName={categoryName}
      productsPromise={productsPromise}
    />
  )
}
