import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import ContentLoader from "@/components/loaders/ContentLoader"
import {
  HomeBrandsSkeleton,
  HomeCategoriesSkeleton,
  HomeHeroSkeleton,
  HomeHurryUpDealsSkeleton,
  HomePageSkeleton,
  HomeProductSectionSkeleton,
} from "@/components/skeletons/HomePageSkeleton"
import { ListingPageSkeleton } from "@/components/skeletons/ListingPageSkeleton"
import ProductCardSkeleton from "@/components/skeletons/ProductCardSkeleton"
import { ProductDetailSkeleton } from "@/components/skeletons/ProductDetailSkeleton"
import { ProductGridSkeleton } from "@/components/skeletons/ProductGridSkeleton"
import { LOADING_VARIANT } from "@/lib/config/loading"
import { cn } from "@/lib/utils"

export type LoadingFallbackVariant =
  | "home-page"
  | "home-hero"
  | "home-categories"
  | "home-hurry-up-deals"
  | "home-product-section"
  | "home-brands"
  | "listing-page"
  | "product-grid"
  | "loading-results"
  | "product-detail"
  | "flash-deal-cards"
  | "related-products"

const LOADER_PRESENTATION: Record<
  LoadingFallbackVariant,
  { label: string; className: string; silent?: boolean }
> = {
  "home-page": { label: "Loading...", className: "min-h-[60vh]" },
  "home-hero": { label: "Loading...", className: "min-h-[24rem]" },
  "home-categories": {
    label: "Loading categories...",
    className: "min-h-[14rem]",
    silent: true,
  },
  "home-hurry-up-deals": {
    label: "Loading deals...",
    className: "min-h-[20rem]",
    silent: true,
  },
  "home-product-section": {
    label: "Loading products...",
    className: "min-h-[24rem]",
    silent: true,
  },
  "home-brands": {
    label: "Loading brands...",
    className: "min-h-[14rem]",
    silent: true,
  },
  "listing-page": { label: "Loading products...", className: "min-h-[60vh]" },
  "product-grid": { label: "Loading products...", className: "min-h-[24rem]" },
  "loading-results": {
    label: "Loading products...",
    className: "min-h-[24rem]",
  },
  "product-detail": { label: "Loading product...", className: "min-h-[60vh]" },
  "flash-deal-cards": {
    label: "Loading deals...",
    className: "col-span-full min-h-[20rem]",
  },
  "related-products": {
    label: "Loading related products...",
    className: "min-h-[20rem]",
  },
}

function RelatedProductsSkeleton() {
  return (
    <Card className="gap-0 rounded-xl p-4 shadow-sm">
      <h2 className="text-sm font-bold text-foreground sm:text-base">
        Related Products
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Handpicked picks that pair well with this product.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="flex gap-3 rounded-lg border border-border bg-background p-2"
          >
            <Skeleton className="size-16 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1 space-y-2 py-1">
              <Skeleton className="h-3 w-4/5 rounded" />
              <Skeleton className="h-3 w-2/5 rounded" />
              <Skeleton className="h-2.5 w-1/3 rounded" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function OriginalSkeleton({ variant }: { variant: LoadingFallbackVariant }) {
  switch (variant) {
    case "home-page":
      return <HomePageSkeleton />
    case "home-hero":
      return <HomeHeroSkeleton />
    case "home-categories":
      return <HomeCategoriesSkeleton />
    case "home-hurry-up-deals":
      return <HomeHurryUpDealsSkeleton />
    case "home-product-section":
      return <HomeProductSectionSkeleton />
    case "home-brands":
      return <HomeBrandsSkeleton />
    case "listing-page":
      return <ListingPageSkeleton />
    case "product-grid":
      return <ProductGridSkeleton />
    case "loading-results":
      return (
        <div className="space-y-4">
          <div className="h-16 animate-pulse rounded-xl border border-border bg-card" />
          <ProductGridSkeleton />
        </div>
      )
    case "product-detail":
      return <ProductDetailSkeleton />
    case "flash-deal-cards":
      return (
        <>
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </>
      )
    case "related-products":
      return <RelatedProductsSkeleton />
  }
}

export default function LoadingFallback({
  variant,
}: {
  variant: LoadingFallbackVariant
}) {
  if (LOADING_VARIANT === "skeleton") {
    return <OriginalSkeleton variant={variant} />
  }

  const { label, className, silent } = LOADER_PRESENTATION[variant]
  if (silent) {
    return <div aria-hidden="true" className={cn("w-full", className)} />
  }

  return (
    <ContentLoader
      label={label}
      size="sm"
      className={cn("w-full", className)}
    />
  )
}
