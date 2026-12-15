import { Suspense } from "react"
import ProductListing from "@/components/ProductListing"
import { ListingPageSkeleton } from "@/components/skeletons/ListingPageSkeleton"
import { getBrandBySlug } from "@/lib/api/brand.api"
import { getFiltersByCategory } from "@/lib/api/filter.api"
import { queryProducts } from "@/lib/api/product.api"
import { notFound } from "next/navigation"
import { parseFilterParams, toSearchParams } from "@/lib/utils/filter-params"

export const dynamic = "force-dynamic"

interface RouteProps {
  params: Promise<{ brandName: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function BrandedProducts({
  params,
  searchParams,
}: RouteProps) {
  const { brandName } = await params
  const resolvedSearchParams = await searchParams
  const urlParams = toSearchParams(resolvedSearchParams)
  const filters = parseFilterParams(urlParams)

  const brand = await getBrandBySlug(brandName)
  if (!brand) notFound()

  const [products, filterGroups] = await Promise.all([
    queryProducts({
      brand: brand.slug,
      q: urlParams.get("q")?.trim() || undefined,
      sort: urlParams.get("sort") ?? "featured",
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      availability: filters.values.availability,
      filters: filters.values,
    }),
    getFiltersByCategory(undefined),
  ])

  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <ProductListing
        title={brand.name}
        breadcrumbs={[
          { name: "Brands", url: "/brands" },
          { name: brand.name, url: `/brands/${brand.slug}`, active: true },
        ]}
        productsPromise={Promise.resolve(products)}
        filterGroups={filterGroups}
      />
    </Suspense>
  )
}
