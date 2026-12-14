import { Suspense } from "react"
import { queryProducts } from "@/lib/api/product.api"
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

  const productsPromise = queryProducts({
    section: "newArrivals",
    q: urlParams.get("q")?.trim() || undefined,
    sort: urlParams.get("sort") ?? "featured",
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    availability: filters.values.availability,
    filters: filters.values,
  })

  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <LatestProductsClient productsPromise={productsPromise} />
    </Suspense>
  )
}
