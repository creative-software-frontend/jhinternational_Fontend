import { getLatestProducts } from "@/lib/api/product.api"
import HomeProductSection from "./HomeProductSection"

export default async function LatestProductsSection() {
  const allLatest = await getLatestProducts()
  const previewProducts = allLatest.slice(0, 6)
  return (
    <HomeProductSection
      title="New Arrivals & Latest"
      description="Explore our newly added tech hardware and premium accessories."
      products={previewProducts}
      viewAllHref="/latest-products"
    />
  )
}
