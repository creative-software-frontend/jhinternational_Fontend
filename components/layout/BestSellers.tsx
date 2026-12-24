import type { Product } from "@/lib/data/types"
import HomeProductSection from "./HomeProductSection"

export default function BestSellers({
  products,
}: {
  products: Product[]
}) {
  return (
    <HomeProductSection
      title="Best Sellers"
      description="Customer favorites that continue to lead the way in performance and value."
      products={products}
      viewAllHref="/best-seller"
      viewAllLabel="View All Best Sellers"
    />
  )
}
