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
import LoadingFallback from "@/components/LoadingFallback"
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

async function loadFeaturedCategories() {
  try {
    return await getFeaturedCategories()
  } catch (error) {
    console.warn(
      "[home] getFeaturedCategories() failed; hiding featured categories.",
      error
    )
    return []
  }
}

async function FeaturedCategoriesSection() {
  const categories = await loadFeaturedCategories()
  return <FeaturedCategories categories={categories} />
}

async function ExclusiveDealsSection() {
  const products = await getExclusiveDealProducts()
  return <ExclusiveDeals products={products} />
}

async function FeaturedProductsSection() {
  const products = await getFeaturedProducts()
  return <FeaturedProducts products={products} />
}

async function BestSellersSection() {
  const products = await getBestSellerProducts()
  return <BestSellers products={products} />
}

async function loadBrands() {
  try {
    return await getBrands()
  } catch (error) {
    console.warn("[home] getBrands() failed; hiding brand marquee.", error)
    return []
  }
}

async function BrandsMarqueeSection() {
  const brands = await loadBrands()
  return <BrandsMarquee brands={brands} />
}

export default function Page() {
  return (
    <>
      <Suspense fallback={<LoadingFallback variant="home-hero" />}>
        <HeroSection />
      </Suspense>
      <Suspense fallback={<LoadingFallback variant="home-categories" />}>
        <FeaturedCategoriesSection />
      </Suspense>
      <Suspense fallback={<LoadingFallback variant="home-hurry-up-deals" />}>
        <HurryUpDeals />
      </Suspense>
      <ValuePillars />
      {/* <FlashDeals flashProducts={flashProducts} /> */}
      <Suspense fallback={<LoadingFallback variant="home-product-section" />}>
        <ExclusiveDealsSection />
      </Suspense>
      <Suspense fallback={<LoadingFallback variant="home-product-section" />}>
        <LatestProductsSection />
      </Suspense>
      <Suspense fallback={<LoadingFallback variant="home-product-section" />}>
        <FeaturedProductsSection />
      </Suspense>
      <Suspense fallback={<LoadingFallback variant="home-product-section" />}>
        <BestSellersSection />
      </Suspense>
      <Suspense fallback={<LoadingFallback variant="home-brands" />}>
        <BrandsMarqueeSection />
      </Suspense>
    </>
  )
}
