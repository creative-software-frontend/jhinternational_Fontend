import { SITE_CONFIG } from "@/lib/config/site.config"
import BrandsMarquee from "@/components/layout/BrandsMarquee"
import FeaturedCategories from "@/components/layout/FeaturedCategories"
import ExclusiveDeals from "@/components/layout/ExclusiveDeals"
import FeaturedProducts from "@/components/layout/FeaturedProducts"
import FlashDeals from "@/components/layout/FlashDeals"
import HeroSection from "@/components/layout/HeroSection"
import HurryUpDeals from "@/components/layout/HurryUpDeals"
import LatestProductsSection from "@/components/layout/LatestProductsSection"
import ValuePillars from "@/components/layout/ValuePillars"
import {
  getExclusiveDealProducts,
  getFeaturedProducts,
  getFlashDealProducts,
} from "@/lib/api/product.api"
import type { Metadata } from "next"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "JH International",
  description: `Explore premium tech products, custom computer builds, and exclusive deals from ${SITE_CONFIG.name} in Bangladesh.`,
}

export default async function Page() {
  const [flashProducts, exclusiveProducts, featuredProducts] =
    await Promise.all([
      getFlashDealProducts(),
      getExclusiveDealProducts(),
      getFeaturedProducts(),
    ])
  return (
    <>
      <HeroSection />
      <HurryUpDeals />
      <ValuePillars />
      <FeaturedCategories />
      {/* <FlashDeals flashProducts={flashProducts} /> */}
      <ExclusiveDeals products={exclusiveProducts} />
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-2xl bg-muted/20" />
        }
      >
        <LatestProductsSection />
      </Suspense>
      <FeaturedProducts products={featuredProducts} />
      <BrandsMarquee />
    </>
  )
}
