"use client"

import { Product } from "@/lib/data/types"
import type { FilterGroup } from "@/lib/types/filter"
import ProductListing from "@/components/ProductListing"

type LatestProductsClientProps = {
  productsPromise: Promise<Product[]>
  title?: string
  breadcrumbLabel?: string
  filterGroups?: FilterGroup[]
}

export default function LatestProductsClient({
  productsPromise,
  title = "Latest Products & New Arrivals",
  breadcrumbLabel = "Latest Products",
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
            breadcrumbLabel === "Featured Products"
              ? "/latest-products?collection=featured"
              : "/latest-products",
          active: true,
        },
      ]}
      productsPromise={productsPromise}
      filterGroups={filterGroups}
    />
  )
}
