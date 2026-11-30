import type { Product } from "@/lib/data/types"
import HomeProductSection from "./HomeProductSection"

export default function ExclusiveDeals({
  products,
}: {
  products: Product[]
}) {
  return (
    <HomeProductSection
      title="Exclusive Deals"
      description="Limited offers on selected products with exceptional value."
      products={products}
      viewAllHref="/flash-deals"
      viewAllLabel="View All Exclusive Deals"
    />
  )
}
