import { getBuilderCategories } from "@/lib/api/builder.api"
import { PC_CATEGORIES } from "@/lib/data/Categories.data"
import PcBuilderClient from "./PcBuilderClient"

export const dynamic = "force-dynamic"

export default async function PcBuilderPage() {
  let categories
  try {
    categories = await getBuilderCategories("pc")
  } catch (error) {
    console.warn("[pc-builder] Failed to load builder categories; using local fallback.", error)
    categories = PC_CATEGORIES.map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      required: category.required,
    }))
  }

  return <PcBuilderClient categories={categories} />
}
