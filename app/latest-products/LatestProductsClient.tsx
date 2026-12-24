"use client"

import { Product } from "@/lib/data/types"
import type { FilterGroup } from "@/lib/types/filter"
import ProductListing from "@/components/ProductListing"

type LatestProductsClientProps = {
  productsPromise: Promise<Product[]>
  title?: string
  breadcrumbLabel?: string
  breadcrumbUrl?: string
  filterGroups?: FilterGroup[]
}

export default function LatestProductsClient({
  productsPromise,
  title = "Latest Products & New Arrivals",
  breadcrumbLabel = "Latest Products",
  breadcrumbUrl,
  filterGroups,
}: LatestProductsClientProps) {
  return (
    <ProductListing
      mode="default"
      title={title}
      breadcrumbs={[
        {
          name: breadcrumbLabel,
          url:
            breadcrumbUrl ??
            (breadcrumbLabel === "Featured Products"
              ? "/latest-products?collection=featured"
              : "/latest-products"),
          active: true,
        },
      ]}
      productsPromise={productsPromise}
      filterGroups={filterGroups}
    />
  )
}
