import type { Metadata } from "next"
import { Suspense } from "react"
import ProductListing from "@/components/ProductListing"
import { ListingPageSkeleton } from "@/components/skeletons/ListingPageSkeleton"
import { getFiltersByCategory } from "@/lib/api/filter.api"
import { searchProducts } from "@/lib/api/product.api"
import { SITE_CONFIG } from "@/lib/config/site.config"
import { parseFilterParams, toSearchParams } from "@/lib/utils/filter-params"

export const dynamic = "force-dynamic"

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const resolvedSearchParams = await searchParams
  const query = toSearchParams(resolvedSearchParams).get("q")?.trim()

  return {
    title: query ? `Search results for "${query}"` : "Search Products",
    description: query
      ? `Products matching "${query}" at ${SITE_CONFIG.name}.`
      : `Search the ${SITE_CONFIG.name} catalogue for components, laptops, monitors and accessories.`,
  }
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = await searchParams
  const urlParams = toSearchParams(resolvedSearchParams)
  const filters = parseFilterParams(urlParams)
  const query = urlParams.get("q")?.trim() ?? ""

  const [products, filterGroups] = await Promise.all([
    searchProducts(query, {
      sort: urlParams.get("sort") ?? "featured",
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      availability: filters.values.availability,
      filters: filters.values,
    }),
    getFiltersByCategory(undefined),
  ])

  const title = query ? `Search results for "${query}"` : "Search Products"

  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <ProductListing
        title={title}
        breadcrumbs={[{ name: "Search", url: "/search", active: true }]}
        productsPromise={Promise.resolve(products)}
        filterGroups={filterGroups}
      />
    </Suspense>
  )
}
