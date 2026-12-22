import { getBuilderCategories } from "@/lib/api/builder.api"
import PcBuilderClient from "./PcBuilderClient"

export const dynamic = "force-dynamic"

export default async function PcBuilderPage() {
  const categories = await getBuilderCategories("pc")
  return <PcBuilderClient categories={categories} />
}
