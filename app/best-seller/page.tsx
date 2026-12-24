import { Suspense } from "react"
import { queryProducts } from "@/lib/api/product.api"
import { getFilters } from "@/lib/api/filter.api"
import { ListingPageSkeleton } from "@/components/skeletons/ListingPageSkeleton"
import { parseFilterParams, toSearchParams } from "@/lib/utils/filter-params"
import LatestProductsClient from "@/app/latest-products/LatestProductsClient"

export const dynamic = "force-dynamic"

type BestSellerPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function BestSellerPage({
  searchParams,
}: BestSellerPageProps) {
  const resolvedSearchParams = await searchParams
  const urlParams = toSearchParams(resolvedSearchParams)
  const filters = parseFilterParams(urlParams)

  const productsPromise = queryProducts({
    section: "bestSellers",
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
        title="Best Sellers"
        breadcrumbLabel="Best Sellers"
        breadcrumbUrl="/best-seller"
        filterGroups={filterGroups}
      />
    </Suspense>
  )
}
