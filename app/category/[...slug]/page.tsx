import { Suspense } from "react"
import { ListingBreadcrumb } from "@/components/BreadCrumb"
import ProductListing from "@/components/ProductListing"
import { ListingPageSkeleton } from "@/components/skeletons/ListingPageSkeleton"
import { getCategories } from "@/lib/api/category.api"
import { getFiltersByCategory } from "@/lib/api/filter.api"
import { queryProducts } from "@/lib/api/product.api"
import { findCategoryPathBySlugs, formatSlug } from "@/lib/utils"
import { parseFilterParams, toSearchParams } from "@/lib/utils/filter-params"

export const dynamic = "force-dynamic"

type CategoryPageProps = {
  params: Promise<{ slug: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const CategoryPage = async ({ params, searchParams }: CategoryPageProps) => {
  const { slug } = await params
  const resolvedSearchParams = await searchParams
  const urlParams = toSearchParams(resolvedSearchParams)
  const filters = parseFilterParams(urlParams)

  const [categories, products, filterGroups] = await Promise.all([
    getCategories(),
    queryProducts({
      categorySlug: slug,
      q: urlParams.get("q")?.trim() || undefined,
      sort: urlParams.get("sort") ?? "featured",
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      availability: filters.values.availability,
      filters: filters.values,
    }),
    getFiltersByCategory(slug.at(-1)),
  ])

  const categoryPath = findCategoryPathBySlugs(categories, slug)
  const title =
    categoryPath?.at(-1)?.name ?? formatSlug(slug.at(-1) ?? "products")
  const breadcrumbs: ListingBreadcrumb[] = categoryPath
    ? categoryPath.map((category, index) => ({
        name: category.name,
        url: `/category/${categoryPath
          .slice(0, index + 1)
          .map((item) => item.slug)
          .join("/")}`,
        active: index === categoryPath.length - 1,
      }))
    : [
        { name: "Category", url: "/category" },
        { name: title, url: null, active: true },
      ]

  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <ProductListing
        title={title}
        breadcrumbs={breadcrumbs}
        categorySlug={slug.at(-1)}
        productsPromise={Promise.resolve(products)}
        filterGroups={filterGroups}
      />
    </Suspense>
  )
}

export default CategoryPage
