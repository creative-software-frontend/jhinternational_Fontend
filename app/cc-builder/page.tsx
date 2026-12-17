import { getBuilderCategories } from "@/lib/api/builder.api"
import { CC_CATEGORIES } from "@/lib/data/Categories.data"
import CcBuilderClient from "./CcBuilderClient"

export const dynamic = "force-dynamic"

export default async function CcBuilderPage() {
  let categories
  try {
    categories = await getBuilderCategories("cc")
  } catch (error) {
    console.warn("[cc-builder] Failed to load builder categories; using local fallback.", error)
    categories = CC_CATEGORIES.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      required: category.required,
    }))
  }

  return <CcBuilderClient categories={categories} />
}
