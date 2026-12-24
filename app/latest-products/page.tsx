import { Suspense } from "react"
import { queryProducts } from "@/lib/api/product.api"
import { getFilters } from "@/lib/api/filter.api"
import { ListingPageSkeleton } from "@/components/skeletons/ListingPageSkeleton"
import { parseFilterParams, toSearchParams } from "@/lib/utils/filter-params"
import LatestProductsClient from "./LatestProductsClient"

export const dynamic = "force-dynamic"

type LatestProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function LatestProductsPage({
  searchParams,
}: LatestProductsPageProps) {
  const resolvedSearchParams = await searchParams
  const urlParams = toSearchParams(resolvedSearchParams)
  const filters = parseFilterParams(urlParams)
  const collection = urlParams.get("collection")
  const isBestSellersCollection = collection === "best-sellers"
  const isFeaturedCollection = collection === "featured"
  const section = isBestSellersCollection
    ? "bestSellers"
    : isFeaturedCollection
      ? "featured"
      : "newArrivals"
  const title = isBestSellersCollection
    ? "Best Sellers"
    : isFeaturedCollection
      ? "Featured Products"
      : "Latest Products & New Arrivals"
  const breadcrumbLabel = isBestSellersCollection
    ? "Best Sellers"
    : isFeaturedCollection
      ? "Featured Products"
      : "Latest Products"
  const breadcrumbUrl = isBestSellersCollection
    ? "/latest-products?collection=best-sellers"
    : isFeaturedCollection
      ? "/latest-products?collection=featured"
      : "/latest-products"

  const productsPromise = queryProducts({
    section,
    q: urlParams.get("q")?.trim() || undefined,
    sort: urlParams.get("sort") ?? "featured",
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    availability: filters.values.availability,
    filters: filters.values,
  })

  const filterGroups = await getFilters()

  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <LatestProductsClient
        productsPromise={productsPromise}
        title={title}
        breadcrumbLabel={breadcrumbLabel}
        breadcrumbUrl={breadcrumbUrl}
        filterGroups={filterGroups}
      />
    </Suspense>
  )
}
