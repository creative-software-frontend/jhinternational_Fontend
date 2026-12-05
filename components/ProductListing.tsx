"use client"

import { useState, useMemo, Suspense } from "react"
import { Button } from "@/components/ui/button"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { HiX } from "react-icons/hi"
import { Product } from "@/lib/data/types"
import BreadcrumbComponent, { ListingBreadcrumb } from "./BreadCrumb"
import ProductToolbar from "./listing/ProductToolbar"
import { ProductGridSkeleton } from "./skeletons/ProductGridSkeleton"
import { AsyncProductGrid } from "./AsyncProductGrid"
import ProductGrid from "./listing/ProductGrid"
import FilterSidebar from "@/components/filters/FilterSidebar"
import { getMockFiltersByCategory } from "@/lib/mocks/category-filters.mock"
import { buildFilterParams, parseFilterParams } from "@/lib/utils/filter-params"

const ITEMS_PER_PAGE = 36

export type ProductListingStatus =
  | { state: "loading" }
  | { state: "success" }
  | { state: "error"; message: string; onRetry?: () => void }

type ProductListingBaseProps = {
  title: string
  breadcrumbs: ListingBreadcrumb[]
  categorySlug?: string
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

function resolveCategorySlug(pathname: string, explicitSlug?: string): string {
  if (explicitSlug) return explicitSlug
  const parts = pathname.split("/").filter(Boolean)
  if (parts[0] === "category" && parts.length > 1) {
    return parts[parts.length - 1]
  }
  return "default"
}

export default function ProductListing(props: ProductListingProps) {
  const { title, breadcrumbs, mode, onSelect, categorySlug } = props
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  const [loadedProductData, setLoadedProducts] = useState<Product[] | null>(
    "productData" in props ? (props.productData ?? null) : null
  )

  const searchParams = useSearchParams()
  const pathname = usePathname()
  const { replace } = useRouter()

  const activeSlug = useMemo(
    () => resolveCategorySlug(pathname, categorySlug),
    [pathname, categorySlug]
  )

  const filterGroups = useMemo(
    () => getMockFiltersByCategory(activeSlug),
    [activeSlug]
  )

  const activeFilters = useMemo(
    () => parseFilterParams(new URLSearchParams(searchParams.toString())),
    [searchParams]
  )

  const updateUrlFilters = (next: typeof activeFilters) => {
    const current = new URLSearchParams(searchParams.toString())
    const query = buildFilterParams(current, next)
    replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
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

  const isClientMode = "productData" in props
  const currentStatus = isClientMode
    ? (props.status ?? { state: "success" })
    : { state: "success" as const }

  const rawProducts =
    "productData" in props
      ? (props.productData ?? [])
      : (loadedProductData ?? [])

  const isSuccess = currentStatus.state === "success"
  const totalProductCount = isSuccess ? rawProducts.length : 0
  const totalPages = Math.max(1, Math.ceil(totalProductCount / ITEMS_PER_PAGE))

  const rawPage = Number(searchParams.get("page") ?? "1")
  const currentPage =
    Number.isNaN(rawPage) || rawPage < 1 ? 1 : Math.min(rawPage, totalPages)

  const products = isSuccess
    ? rawProducts.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      )
    : []

  const handleProductPage = (pageNumber: number) => {
    const nextPage = Math.min(Math.max(pageNumber, 1), totalPages)
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", nextPage.toString())
    const query = params.toString()
    replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  return (
    <div className="min-h-screen bg-background px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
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
            <ProductToolbar
              productCount={products.length}
              totalProductCount={totalProductCount}
              onOpenFilters={() => setMobileFilterOpen(true)}
              isLoading={!isClientMode && !loadedProductData}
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
            ) : isClientMode ? (
              products.length > 0 ? (
                mode === "build" ? (
                  <ProductGrid
                    key={currentPage}
                    products={products}
                    mode="build"
                    onSelect={onSelect}
                  />
                ) : (
                  <ProductGrid
                    key={currentPage}
                    products={products}
                    mode={mode ?? "default"}
                  />
                )
              ) : (
                <div
                  role="status"
                  className="rounded-xl border border-border bg-card px-6 py-16 text-center shadow-sm"
                >
                  <h2 className="text-lg font-bold text-foreground">
                    No products found
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    There are no products to display right now.
                  </p>
                </div>
              )
            ) : (
              <Suspense fallback={<ProductGridSkeleton />}>
                <AsyncProductGrid
                  productsPromise={props.productsPromise}
                  mode={mode}
                  onSelect={onSelect}
                  onProductsLoaded={(prods) => setLoadedProducts(prods)}
                />
              </Suspense>
            )}

            {isSuccess && totalProductCount > ITEMS_PER_PAGE && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs hover:bg-primary/80 hover:text-white"
                  disabled={currentPage === 1}
                  onClick={() => handleProductPage(currentPage - 1)}
                >
                  Previous
                </Button>
                {Array.from({ length: totalPages }).map((_, i) => {
                  const pageNum = i + 1
                  return (
                    <Button
                      key={pageNum}
                      variant="outline"
                      size="sm"
                      onClick={() => handleProductPage(pageNum)}
                      className={`text-xs hover:bg-primary/80 hover:text-white ${
                        currentPage === pageNum
                          ? "bg-primary text-primary-foreground"
                          : ""
                      }`}
                    >
                      {pageNum}
                    </Button>
                  )
                })}
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs hover:bg-primary/80 hover:text-white"
                  disabled={currentPage === totalPages}
                  onClick={() => handleProductPage(currentPage + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
