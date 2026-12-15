import { getBrands } from "@/lib/api/brand.api"
import BrandDirectoryClient from "@/components/BrandDirectoryClient"

export const dynamic = "force-dynamic"

export default async function BrandDirectoryPage() {
  const brands = await getBrands()
  return <BrandDirectoryClient brands={brands} />
}
