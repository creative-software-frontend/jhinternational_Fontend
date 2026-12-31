"use client"

import {
  type ComponentProps,
  Suspense,
  use,
  useEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react"
import { Button } from "@/components/ui/button"
import ContentLoader from "@/components/loaders/ContentLoader"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { HiX } from "react-icons/hi"
import { Product } from "@/lib/data/types"
import type { ActiveFilters, FilterGroup } from "@/lib/types/filter"
import BreadcrumbComponent, { ListingBreadcrumb } from "./BreadCrumb"
import ProductToolbar from "./listing/ProductToolbar"
import LoadingFallback from "@/components/LoadingFallback"
import ProductGrid from "./listing/ProductGrid"
import FilterSidebar from "@/components/filters/FilterSidebar"
import { buildFilterParams, parseFilterParams } from "@/lib/utils/filter-params"
import { applyProductQuery } from "@/lib/utils/product-query"
import Link from "next/link"

const ITEMS_PER_PAGE = 36

export type FilterOptimisticAction =
  | { type: "toggle"; groupKey: string; value: string }
  | { type: "price"; minPrice?: number; maxPrice?: number }
  | { type: "reset" }

/** Pure reducer shared by optimistic UI state and URL computation. */
export function applyFilterAction(
  current: ActiveFilters,
  action: FilterOptimisticAction
): ActiveFilters {
  switch (action.type) {
    case "toggle": {
      const currentList = current.values[action.groupKey] ?? []
      const normalizedValue = action.value.trim().toLowerCase()
      const isSelected = currentList.some(
        (item) => item.trim().toLowerCase() === normalizedValue
      )
      const nextList = isSelected
        ? currentList.filter(
            (item) => item.trim().toLowerCase() !== normalizedValue
          )
        : [...currentList, action.value]

      const nextValues = { ...current.values }
      if (nextList.length > 0) {
        nextValues[action.groupKey] = nextList
      } else {
        delete nextValues[action.groupKey]
      }

      return { ...current, values: nextValues }
    }
    case "price":
      return {
        ...current,
        minPrice: action.minPrice,
        maxPrice: action.maxPrice,
      }
    case "reset":
      return { minPrice: undefined, maxPrice: undefined, values: {} }
  }
}

/** Composes an action onto a pending or committed query so rapid clicks never drop toggles. */
export function buildOptimisticFilterQuery(
  baseQuery: string,
  action: FilterOptimisticAction
): string {
  const baseParams = new URLSearchParams(baseQuery)
  const nextFilters = applyFilterAction(parseFilterParams(baseParams), action)
  return buildFilterParams(baseParams, nextFilters)
}

export type ProductListingStatus =
  | { state: "loading" }
  | { state: "success" }
  | { state: "error"; message: string; onRetry?: () => void }

type ProductListingBaseProps = {
  title: string
  breadcrumbs: ListingBreadcrumb[]
  filterGroups?: FilterGroup[]
  filterGroupsPromise?: Promise<FilterGroup[]>
  /**
   * When true, the provided products are already filtered/sorted by the server
   * (e.g. category listing). Client-side filtering is skipped to avoid
   * double-filtering mismatches (spec units/formatting differ from API values).
   */
  serverFiltered?: boolean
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
  isPending?: boolean
  sortValue: string
  onSortChange: (value: string) => void
  onOpenFilters: () => void
  activeFilters: ActiveFilters
  pageParam: number
  onPageChange: (page: number) => void
  queryKey: string
  backUrl?: string | null
  backLabel?: string
  serverFiltered?: boolean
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
  isPending = false,
  sortValue,
  onSortChange,
  onOpenFilters,
  activeFilters,
  pageParam,
  onPageChange,
  queryKey,
  backUrl,
  backLabel,
  serverFiltered = false,
}: ProductResultsProps) {
  const currentStatus = status ?? { state: "success" as const }

  const filteredProducts = useMemo(() => {
    if (serverFiltered) {
      // Server already applied filters (including spec[...][]). Avoid client-side
      // re-filtering because client specs may differ in units/formatting.
      return products
    }
    return applyProductQuery(products, {
      minPrice: activeFilters.minPrice,
      maxPrice: activeFilters.maxPrice,
      availability: activeFilters.values.availability,
      filters: activeFilters.values,
      sort: sortValue,
    })
  }, [products, activeFilters, sortValue, serverFiltered])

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
        isLoading={currentStatus.state === "loading" || isPending}
      />

      <div
        aria-busy={isPending || currentStatus.state === "loading"}
        className={
          isPending ? "opacity-60 transition-opacity" : "transition-opacity"
        }
      >
        {currentStatus.state === "loading" ? (
          <LoadingFallback variant="product-grid" />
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
      </div>
    </>
  )
}

function LoadingResults() {
  return <LoadingFallback variant="loading-results" />
}

function FilterSidebarFallback() {
  return (
    <ContentLoader
      label="Loading filters..."
      size="sm"
      className="py-6"
    />
  )
}

type FilterSidebarControls = Omit<ComponentProps<typeof FilterSidebar>, "groups">

function AsyncFilterSidebar({
  filterGroupsPromise,
  ...controls
}: FilterSidebarControls & {
  filterGroupsPromise: Promise<FilterGroup[]>
}) {
  const groups = use(filterGroupsPromise)
  return <FilterSidebar groups={groups} {...controls} />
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
    filterGroups: providedFilterGroups,
    serverFiltered = false,
  } = props
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()

  const filterGroups = providedFilterGroups ?? []

  const queryKey = searchParams.toString()
  const urlActiveFilters = useMemo(
    () => parseFilterParams(new URLSearchParams(queryKey)),
    [queryKey]
  )
  const [optimisticFilters, addOptimisticFilters] = useOptimistic(
    urlActiveFilters,
    applyFilterAction
  )

  // Tracks the latest requested URL across overlapping transitions so rapid
  // sequential clicks compose instead of building on a stale searchParams.
  const pendingQueryRef = useRef<string | null>(null)

  useEffect(() => {
    if (!isPending) {
      pendingQueryRef.current = null
    }
  }, [isPending, queryKey])

  const sortValue = searchParams.get("sort") ?? "featured"

  const rawPage = Number(searchParams.get("page") ?? "1")
  const pageParam = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1

  const replaceUrl = (query: string) => {
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  const commitQuery = (query: string) => {
    pendingQueryRef.current = query
    startTransition(() => {
      replaceUrl(query)
    })
  }

  const commitFilterAction = (action: FilterOptimisticAction) => {
    const baseQuery = pendingQueryRef.current ?? queryKey
    const nextQuery = buildOptimisticFilterQuery(baseQuery, action)
    pendingQueryRef.current = nextQuery

    startTransition(() => {
      addOptimisticFilters(action)
      replaceUrl(nextQuery)
    })
  }

  const handleToggleOption = (groupKey: string, value: string) => {
    commitFilterAction({ type: "toggle", groupKey, value })
  }

  const handlePriceChange = (minPrice?: number, maxPrice?: number) => {
    commitFilterAction({ type: "price", minPrice, maxPrice })
  }

  const handleResetFilters = () => {
    commitFilterAction({ type: "reset" })
  }

  const handleSortChange = (nextSort: string) => {
    const params = new URLSearchParams(pendingQueryRef.current ?? queryKey)
    if (nextSort && nextSort !== "featured") {
      params.set("sort", nextSort)
    } else {
      params.delete("sort")
    }
    params.set("page", "1")
    commitQuery(params.toString())
  }

  const handlePageChange = (nextPage: number) => {
    const params = new URLSearchParams(pendingQueryRef.current ?? queryKey)
    params.set("page", String(nextPage))
    commitQuery(params.toString())
  }

  const resultsProps: Omit<ProductResultsProps, "products"> = {
    mode,
    onSelect,
    sortValue,
    onSortChange: handleSortChange,
    onOpenFilters: () => setMobileFilterOpen(true),
    activeFilters: urlActiveFilters,
    isPending,
    pageParam,
    onPageChange: handlePageChange,
    queryKey,
    backUrl: mode === "build" ? breadcrumbs[0]?.url : undefined,
    backLabel: mode === "build" ? breadcrumbs[0]?.name : undefined,
    serverFiltered,
  }
  const isClientMode = "productData" in props

  const sidebarControls: FilterSidebarControls = {
    active: optimisticFilters,
    onToggleOption: handleToggleOption,
    onPriceChange: handlePriceChange,
    onReset: handleResetFilters,
  }
  const renderFilterSidebar = () =>
    props.filterGroupsPromise ? (
      <Suspense fallback={<FilterSidebarFallback />}>
        <AsyncFilterSidebar
          filterGroupsPromise={props.filterGroupsPromise}
          {...sidebarControls}
        />
      </Suspense>
    ) : (
      <FilterSidebar groups={filterGroups} {...sidebarControls} />
    )

  return (
    <div className="min-h-screen bg-background px-4 sm:px-6">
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
            {renderFilterSidebar()}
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

                {renderFilterSidebar()}
              </div>
            </div>
          )}

          {/* Right Main Content Area */}
          <div className="space-y-4 lg:col-span-3">
            {isClientMode ? (
              <ProductResults
                products={props.productData ?? []}
                status={props.status}
                {...resultsProps}
              />
            ) : (
              <Suspense fallback={<LoadingResults />}>
                <AsyncProductResults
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
