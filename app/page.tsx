import { SITE_CONFIG } from "@/lib/config/site.config"
import BrandsMarquee from "@/components/layout/BrandsMarquee"
import BestSellers from "@/components/layout/BestSellers"
import FeaturedCategories from "@/components/layout/FeaturedCategories"
import ExclusiveDeals from "@/components/layout/ExclusiveDeals"
import FeaturedProducts from "@/components/layout/FeaturedProducts"
import HeroSection from "@/components/layout/HeroSection"
import HurryUpDeals from "@/components/layout/HurryUpDeals"
import LatestProductsSection from "@/components/layout/LatestProductsSection"
import ValuePillars from "@/components/layout/ValuePillars"
import {
  getBestSellerProducts,
  getExclusiveDealProducts,
  getFeaturedProducts,
} from "@/lib/api/product.api"
import { getBrands } from "@/lib/api/brand.api"
import { getFeaturedCategories } from "@/lib/api/category.api"
import type { Metadata } from "next"
import { Suspense } from "react"

export const revalidate = 60

export const metadata: Metadata = {
  title: "JH International",
  description: `Explore premium tech products, custom computer builds, and exclusive deals from ${SITE_CONFIG.name} in Bangladesh.`,
}

export default async function Page() {
  // Products keep their existing strict behavior (a failure still fails the page),
  // while category/brand failures are tolerated so the homepage always renders.
  const [productsResult, categoriesResult, brandsResult] =
    await Promise.allSettled([
      Promise.all([
        getExclusiveDealProducts(),
        getFeaturedProducts(),
        getBestSellerProducts(),
      ]),
      getFeaturedCategories(),
      getBrands(),
    ])

  if (productsResult.status === "rejected") {
    throw productsResult.reason
  }
  const [exclusiveProducts, featuredProducts, bestSellerProducts] =
    productsResult.value

  const categories =
    categoriesResult.status === "fulfilled" ? categoriesResult.value : []
  if (categoriesResult.status === "rejected") {
    console.warn(
      "[home] getFeaturedCategories() failed; hiding featured categories.",
      categoriesResult.reason
    )
  }

  const brands = brandsResult.status === "fulfilled" ? brandsResult.value : []
  if (brandsResult.status === "rejected") {
    console.warn(
      "[home] getBrands() failed; hiding brand marquee.",
      brandsResult.reason
    )
  }

  return (
    <>
      <HeroSection />
      <FeaturedCategories categories={categories} />
      <HurryUpDeals />
      <ValuePillars />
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
      <BestSellers products={bestSellerProducts} />
      <BrandsMarquee brands={brands} />
    </>
  )
}
