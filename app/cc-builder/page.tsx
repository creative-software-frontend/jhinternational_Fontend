import { getBuilderCategories } from "@/lib/api/builder.api"
import CcBuilderClient from "./CcBuilderClient"

export const dynamic = "force-dynamic"

export default async function CcBuilderPage() {
  const categories = await getBuilderCategories("cc")
  return <CcBuilderClient categories={categories} />
}
