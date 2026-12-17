import type { Product } from "@/lib/data/types"
import HomeProductSection from "./HomeProductSection"

export default function FeaturedProducts({
  products,
}: {
  products: Product[]
}) {
  return (
    <HomeProductSection
      title="Featured Products"
      description="Handpicked technology and accessories worth discovering."
      products={products}
      viewAllHref="/latest-products?collection=featured"
      viewAllLabel="View All Featured Products"
    />
  )
}
