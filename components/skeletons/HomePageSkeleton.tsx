import { Skeleton } from "@/components/ui/skeleton"
import ProductCardSkeleton from "./ProductCardSkeleton"

export function HomeHeroSkeleton() {
  return (
    <section className="page-shell px-4 sm:px-6">
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-10">
        <div className="relative aspect-[1260/485] w-full overflow-hidden rounded-xl border border-border/50 bg-card shadow-md lg:col-span-7 lg:h-full">
          <Skeleton className="absolute inset-0 rounded-xl" />

          {/* Focal shapes hinting at hero copy and product visual */}
          <Skeleton className="absolute top-1/4 left-8 z-10 h-8 w-2/5 rounded-lg sm:left-12" />
          <Skeleton className="absolute top-[42%] left-8 z-10 h-3 w-1/3 rounded sm:left-12" />
          <Skeleton className="absolute right-10 bottom-1/4 z-10 h-1/3 w-1/4 rounded-xl" />

          {/* Carousel arrow circles */}
          <Skeleton className="absolute top-1/2 left-2 z-20 size-8 -translate-y-1/2 rounded-full sm:left-3 sm:size-10" />
          <Skeleton className="absolute top-1/2 right-2 z-20 size-8 -translate-y-1/2 rounded-full sm:right-3 sm:size-10" />

          {/* Slide indicator dots */}
          <div className="absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-center gap-2 sm:bottom-3.5">
            <Skeleton className="h-2 w-6 rounded-full sm:h-2.5 sm:w-7" />
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton
                key={index}
                className="h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5"
              />
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="relative aspect-[540/235] w-full overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm"
            >
              <Skeleton className="absolute inset-y-3 left-3 w-1/2 rounded-lg" />
              <Skeleton className="absolute inset-y-3 right-3 w-2/5 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HomeCategoriesSkeleton() {
  return (
    <section className="page-shell px-4 pt-10 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52 rounded" />
          <Skeleton className="h-4 w-64 rounded" />
        </div>
        <Skeleton className="h-4 w-28 rounded sm:self-end" />
      </div>
      <div className="grid grid-cols-2 gap-4 pb-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8">
        {Array.from({ length: 16 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-4 text-center shadow-sm"
          >
            <Skeleton className="size-14 rounded-full" />
            <Skeleton className="h-3 w-16 rounded" />
          </div>
        ))}
      </div>
    </section>
  )
}

function HomeHurryUpDealsSkeleton() {
  return (
    <section className="page-shell px-4 pt-12 sm:px-6">
      <Skeleton className="mb-6 h-8 w-44 rounded" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="relative flex min-h-105 flex-col items-center justify-between overflow-hidden rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:min-h-95 sm:items-start sm:p-10 sm:text-left"
          >
            <div className="relative z-10 w-full space-y-3 sm:max-w-xs">
              <Skeleton className="h-8 w-3/4 rounded" />
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-5/6 rounded" />
            </div>

            <Skeleton className="relative z-10 my-4 h-48 w-48 rounded-xl sm:absolute sm:-right-2.5 sm:bottom-0 sm:my-0 sm:h-[105%] sm:w-[52%]" />

            <Skeleton className="relative z-10 mt-2 h-10 w-32 rounded-full sm:mt-6" />
          </div>
        ))}
      </div>
    </section>
  )
}

function HomeValuePillarsSkeleton() {
  return (
    <section className="page-shell px-4 pt-10 sm:px-6">
      <div className="rounded-xl border border-border bg-card p-2 shadow-sm">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 p-1">
              <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-3 w-16 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HomeProductSectionSkeleton() {
  return (
    <section className="page-shell px-4 py-10 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-4 pb-6 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 rounded" />
          <Skeleton className="h-4 w-72 max-w-full rounded" />
        </div>
        <Skeleton className="h-4 w-40 rounded" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <ProductCardSkeleton key={index} variant="compact" />
        ))}
      </div>
    </section>
  )
}

export function HomeBrandsSkeleton() {
  return (
    <section className="page-shell px-4 pt-12 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44 rounded" />
          <Skeleton className="h-4 w-64 rounded" />
        </div>
        <Skeleton className="h-4 w-28 rounded" />
      </div>
      <div className="relative w-full overflow-hidden py-2 mask-[linear-gradient(to_right,transparent_0,black_128px,black_calc(100%-128px),transparent_100%)]">
        <div className="flex w-max gap-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex h-24 w-44 shrink-0 items-center justify-center rounded-xl border border-border bg-card p-3 shadow-sm"
            >
              <Skeleton className="h-14 w-28 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HomePageSkeleton() {
  return (
    <div role="status" aria-label="Loading homepage">
      <HomeHeroSkeleton />
      <HomeCategoriesSkeleton />
      <HomeHurryUpDealsSkeleton />
      <HomeValuePillarsSkeleton />
      <HomeProductSectionSkeleton />
      <HomeProductSectionSkeleton />
      <HomeProductSectionSkeleton />
      <HomeProductSectionSkeleton />
      <HomeBrandsSkeleton />
    </div>
  )
}
