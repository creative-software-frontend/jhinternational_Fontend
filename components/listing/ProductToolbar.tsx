"use client"

import { FaFilter } from "react-icons/fa"
import { Button } from "@/components/ui/button"

const SORT_OPTIONS = [
  { value: "featured", label: "Default (Featured)" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating_desc", label: "Rating: High to Low" },
] as const

type ProductToolbarProps = {
  productCount: number
  totalProductCount: number
  onOpenFilters: () => void
  isLoading?: boolean
  sortValue: string
  onSortChange: (value: string) => void
}

export default function ProductToolbar({
  productCount,
  totalProductCount,
  onOpenFilters,
  isLoading = false,
  sortValue,
  onSortChange,
}: ProductToolbarProps) {
  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm sm:flex-row sm:p-4">
      <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
        {/* show how many products available */}
        {isLoading ? (
          <p role="status" className="text-xs text-muted-foreground">
            Loading products…
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Showing{" "}
            <span className="font-bold text-foreground">{productCount} </span>
            of{" "}
            <span className="font-bold text-foreground">
              {totalProductCount}{" "}
            </span>
            products on this page
          </p>
        )}
      </div>
      <div className="flex w-full items-center gap-3 sm:w-auto">
        {/* filter button */}
        <Button
          variant="outline"
          size="sm"
          className="gap-2 text-xs lg:hidden"
          onClick={onOpenFilters}
        >
          <FaFilter className="text-xs" />
          <span>Filters</span>
        </Button>

        {/* sort */}
        <div className="flex items-center gap-2 text-xs">
          <span className="hidden text-muted-foreground sm:inline">
            Sort by:
          </span>
          <select
            aria-label="Sort products"
            value={sortValue}
            onChange={(event) => onSortChange(event.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
