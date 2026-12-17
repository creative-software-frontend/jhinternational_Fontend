"use client"

import { Suspense, use, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { HiX } from "react-icons/hi"
import { Product } from "@/lib/data/types"
import type { ActiveFilters, FilterGroup } from "@/lib/types/filter"
import BreadcrumbComponent, { ListingBreadcrumb } from "./BreadCrumb"
import ProductToolbar from "./listing/ProductToolbar"
import { ProductGridSkeleton } from "./skeletons/ProductGridSkeleton"
import ProductGrid from "./listing/ProductGrid"
import FilterSidebar from "@/components/filters/FilterSidebar"
import { getMockFiltersByCategory } from "@/lib/mocks/category-filters.mock"
import { buildFilterParams, parseFilterParams } from "@/lib/utils/filter-params"
import { applyProductQuery } from "@/lib/utils/product-query"
import Link from "next/link"

const ITEMS_PER_PAGE = 36

export type ProductListingStatus =
  | { state: "loading" }
  | { state: "success" }
  | { state: "error"; message: string; onRetry?: () => void }

type ProductListingBaseProps = {
  title: string
  breadcrumbs: ListingBreadcrumb[]
  categorySlug?: string
  filterGroups?: FilterGroup[]
} & (
  | { mode?: "default" | "grab"; onSelect?: never }
  | { mode: "build"; onSelect: (product: Product) => void }
)

type ProductListingProps = ProductListingBaseProps &
  (
    | {
        productsPromise: Promise<Product[]>
        productData?: never
        status?: never
      }
    | {
        productData: Product[]
        status?: ProductListingStatus
        productsPromise?: never
      }
  )

type ProductListingMode = "default" | "grab" | "build"

type ProductResultsProps = {
  products: Product[]
  mode?: ProductListingMode
  onSelect?: (product: Product) => void
  status?: ProductListingStatus
  sortValue: string
  onSortChange: (value: string) => void
  onOpenFilters: () => void
  activeFilters: ActiveFilters
  pageParam: number
  onPageChange: (page: number) => void
  queryKey: string
  backUrl?: string | null
  backLabel?: string
}

function resolveCategorySlug(pathname: string, explicitSlug?: string): string {
  if (explicitSlug) return explicitSlug
  const parts = pathname.split("/").filter(Boolean)
  if (parts[0] === "category" && parts.length > 1) {
    return parts[parts.length - 1]
  }
  return "default"
}

function EmptyState({
  mode,
  backUrl,
  backLabel,
}: {
  mode?: ProductListingMode
  backUrl?: string | null
  backLabel?: string
}) {
  return (
    <div
      role="status"
      className="rounded-xl border border-border bg-card px-6 py-16 text-center shadow-sm"
    >
      <h2 className="text-lg font-bold text-foreground">No products found</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "build"
          ? "No products are currently available in this category."
          : "There are no products to display right now."}
      </p>
      {mode === "build" && backUrl && (
        <Link
          href={backUrl}
          className="mt-5 inline-flex items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted"
        >
          Back to {backLabel ?? "Builder"}
        </Link>
      )}
    </div>
  )
}

function ProductResults({
  products,
  mode,
  onSelect,
  status,
  sortValue,
  onSortChange,
  onOpenFilters,
  activeFilters,
  pageParam,
  onPageChange,
  queryKey,
  backUrl,
  backLabel,
}: ProductResultsProps) {
  const currentStatus = status ?? { state: "success" as const }

  const filteredProducts = useMemo(
    () =>
      applyProductQuery(products, {
        minPrice: activeFilters.minPrice,
        maxPrice: activeFilters.maxPrice,
        availability: activeFilters.values.availability,
        filters: activeFilters.values,
        sort: sortValue,
      }),
    [products, activeFilters, sortValue]
  )

  const isSuccess = currentStatus.state === "success"
  const totalProductCount = isSuccess ? filteredProducts.length : 0
  const totalPages = Math.max(1, Math.ceil(totalProductCount / ITEMS_PER_PAGE))
  const safePage =
    Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1
  const currentPage = Math.min(safePage, totalPages)
  const pagedProducts = isSuccess
    ? filteredProducts.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      )
    : []

  return (
    <>
      <ProductToolbar
        productCount={pagedProducts.length}
        totalProductCount={totalProductCount}
        onOpenFilters={onOpenFilters}
        onSortChange={onSortChange}
        sortValue={sortValue}
        isLoading={currentStatus.state === "loading"}
      />

      {currentStatus.state === "loading" ? (
        <ProductGridSkeleton />
      ) : currentStatus.state === "error" ? (
        <div
          role="alert"
          className="rounded-xl border border-border bg-card px-6 py-16 text-center shadow-sm"
        >
          <h2 className="text-lg font-bold text-foreground">
            Unable to load products
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {currentStatus.message}
          </p>
          {currentStatus.onRetry && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={currentStatus.onRetry}
            >
              Try again
            </Button>
          )}
        </div>
      ) : pagedProducts.length === 0 ? (
        <EmptyState mode={mode} backUrl={backUrl} backLabel={backLabel} />
      ) : mode === "build" ? (
        <ProductGrid
          key={`${queryKey}:${currentPage}`}
          products={pagedProducts}
          mode="build"
          onSelect={onSelect}
        />
      ) : (
        <ProductGrid
          key={`${queryKey}:${currentPage}`}
          products={pagedProducts}
          mode={mode === "grab" ? "grab" : "default"}
        />
      )}

      {isSuccess && totalProductCount > ITEMS_PER_PAGE && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <Button
            variant="outline"
            size="sm"
            className="text-xs hover:bg-primary/80 hover:text-white"
            disabled={currentPage === 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Previous
          </Button>
          {Array.from({ length: totalPages }).map((_, index) => {
            const pageNumber = index + 1
            return (
              <Button
                key={pageNumber}
                variant="outline"
                size="sm"
                onClick={() => onPageChange(pageNumber)}
                className={`text-xs hover:bg-primary/80 hover:text-white ${
                  currentPage === pageNumber
                    ? "bg-primary text-primary-foreground"
                    : ""
                }`}
              >
                {pageNumber}
              </Button>
            )
          })}
          <Button
            variant="outline"
            size="sm"
            className="text-xs hover:bg-primary/80 hover:text-white"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </>
  )
}

function LoadingResults() {
  return (
    <div className="space-y-4">
      <div className="h-16 animate-pulse rounded-xl border border-border bg-card" />
      <ProductGridSkeleton />
    </div>
  )
}

function AsyncProductResults({
  productsPromise,
  ...resultsProps
}: Omit<ProductResultsProps, "products"> & {
  productsPromise: Promise<Product[]>
}) {
  const resolvedProducts = use(productsPromise)

  return <ProductResults {...resultsProps} products={resolvedProducts} />
}

export default function ProductListing(props: ProductListingProps) {
  const {
    title,
    breadcrumbs,
    mode,
    onSelect,
    categorySlug,
    filterGroups: providedFilterGroups,
  } = props
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()

  const activeSlug = useMemo(
    () => resolveCategorySlug(pathname, categorySlug),
    [pathname, categorySlug]
  )

  const filterGroups = useMemo(
    () => providedFilterGroups ?? getMockFiltersByCategory(activeSlug),
    [providedFilterGroups, activeSlug]
  )

  const activeFilters = useMemo(
    () => parseFilterParams(new URLSearchParams(searchParams.toString())),
    [searchParams]
  )

  const sortValue = searchParams.get("sort") ?? "featured"
  const queryKey = searchParams.toString()

  const rawPage = Number(searchParams.get("page") ?? "1")
  const pageParam = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1

  const updateUrl = (params: URLSearchParams) => {
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  const updateUrlFilters = (next: ActiveFilters) => {
    const current = new URLSearchParams(searchParams.toString())
    const query = buildFilterParams(current, next)
    replaceUrl(query)
  }

  const replaceUrl = (query: string) => {
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  const handleToggleOption = (groupKey: string, value: string) => {
    const currentList = activeFilters.values[groupKey] ?? []
    const nextList = currentList.includes(value)
      ? currentList.filter((item) => item !== value)
      : [...currentList, value]

    const nextValues = { ...activeFilters.values }
    if (nextList.length > 0) {
      nextValues[groupKey] = nextList
    } else {
      delete nextValues[groupKey]
    }

    updateUrlFilters({
      ...activeFilters,
      values: nextValues,
    })
  }

  const handlePriceChange = (minPrice?: number, maxPrice?: number) => {
    updateUrlFilters({
      ...activeFilters,
      minPrice,
      maxPrice,
    })
  }

  const handleResetFilters = () => {
    updateUrlFilters({
      minPrice: undefined,
      maxPrice: undefined,
      values: {},
    })
  }

  const handleSortChange = (nextSort: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (nextSort && nextSort !== "featured") {
      params.set("sort", nextSort)
    } else {
      params.delete("sort")
    }
    params.set("page", "1")
    updateUrl(params)
  }

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(nextPage))
    updateUrl(params)
  }

  const resultsProps: Omit<ProductResultsProps, "products"> = {
    mode,
    onSelect,
    sortValue,
    onSortChange: handleSortChange,
    onOpenFilters: () => setMobileFilterOpen(true),
    activeFilters,
    pageParam,
    onPageChange: handlePageChange,
    queryKey,
    backUrl: mode === "build" ? breadcrumbs[0]?.url : undefined,
    backLabel: mode === "build" ? breadcrumbs[0]?.name : undefined,
  }
  const isClientMode = "productData" in props

  return (
    <div className="min-h-screen bg-background px-4 sm:px-6 lg:px-8">
      <div className="page-shell">
        {/* Breadcrumb & Page Title */}
        <div className="mb-6">
          <BreadcrumbComponent urlList={breadcrumbs} />
          <h1 className="font-heading text-2xl font-black tracking-tight text-foreground capitalize sm:text-3xl">
            {title}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Desktop Filter Sidebar */}
          <div className="hidden lg:col-span-1 lg:block">
            <FilterSidebar
              groups={filterGroups}
              active={activeFilters}
              onToggleOption={handleToggleOption}
              onPriceChange={handlePriceChange}
              onReset={handleResetFilters}
            />
          </div>

          {/* Mobile Filter Drawer */}
          {mobileFilterOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                onClick={() => setMobileFilterOpen(false)}
              />
              <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-background p-4 shadow-xl">
                <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                  <span className="text-sm font-bold text-foreground">
                    Filters
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(false)}
                    aria-label="Close filters"
                    className="cursor-pointer rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <HiX className="size-5" />
                  </button>
                </div>

                <FilterSidebar
                  groups={filterGroups}
                  active={activeFilters}
                  onToggleOption={handleToggleOption}
                  onPriceChange={handlePriceChange}
                  onReset={handleResetFilters}
                />
              </div>
            </div>
          )}

          {/* Right Main Content Area */}
          <div className="space-y-4 lg:col-span-3">
            {isClientMode ? (
              <ProductResults
                key={queryKey}
                products={props.productData ?? []}
                status={props.status}
                {...resultsProps}
              />
            ) : (
              <Suspense fallback={<LoadingResults />}>
                <AsyncProductResults
                  key={queryKey}
                  productsPromise={props.productsPromise}
                  {...resultsProps}
                />
              </Suspense>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
