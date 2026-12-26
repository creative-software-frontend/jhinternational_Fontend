import { Skeleton } from "@/components/ui/skeleton"

export function HomeHeroSkeleton() {
  return (
    <section className="page-shell px-4 sm:px-6">
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <div className="min-h-115 rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8 lg:col-span-8">
          <Skeleton className="h-6 w-44 rounded-full bg-muted/40" />
          <div className="mt-8 space-y-3">
            <Skeleton className="h-10 w-4/5 rounded bg-muted/40" />
            <Skeleton className="h-10 w-2/3 rounded bg-muted/40" />
            <Skeleton className="h-4 w-full max-w-xl rounded bg-muted/40" />
            <Skeleton className="h-4 w-4/5 max-w-lg rounded bg-muted/40" />
          </div>
          <Skeleton className="mt-6 h-9 w-52 rounded bg-muted/40" />
          <div className="mt-10 flex gap-3 border-t border-border pt-4">
            <Skeleton className="h-10 w-36 rounded-lg bg-muted/40" />
            <Skeleton className="h-10 w-36 rounded-lg bg-muted/40" />
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-4">
          <div className="flex min-h-48 flex-1 flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="space-y-3">
              <Skeleton className="h-5 w-28 rounded bg-muted/40" />
              <Skeleton className="h-6 w-3/4 rounded bg-muted/40" />
              <Skeleton className="h-4 w-full rounded bg-muted/40" />
              <Skeleton className="h-4 w-2/3 rounded bg-muted/40" />
            </div>
            <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
              <Skeleton className="h-8 w-28 rounded bg-muted/40" />
              <Skeleton className="h-9 w-28 rounded-lg bg-muted/40" />
            </div>
          </div>
          <div className="flex min-h-48 flex-1 flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="space-y-3">
              <Skeleton className="h-5 w-32 rounded bg-muted/40" />
              <Skeleton className="h-6 w-2/3 rounded bg-muted/40" />
              <Skeleton className="h-4 w-full rounded bg-muted/40" />
              <Skeleton className="h-4 w-3/4 rounded bg-muted/40" />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
              <Skeleton className="h-4 w-36 rounded bg-muted/40" />
              <Skeleton className="h-9 w-24 rounded-lg bg-muted/40" />
            </div>
          </div>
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
          <Skeleton className="h-8 w-52 rounded bg-muted/40" />
          <Skeleton className="h-4 w-64 rounded bg-muted/40" />
        </div>
        <Skeleton className="h-4 w-28 rounded bg-muted/40 sm:self-end" />
      </div>
      <div className="grid grid-cols-2 gap-4 pb-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8">
        {Array.from({ length: 16 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm"
          >
            <Skeleton className="size-14 rounded-full bg-muted/40" />
            <Skeleton className="h-3 w-16 rounded bg-muted/40" />
          </div>
        ))}
      </div>
    </section>
  )
}

function HomeHurryUpDealsSkeleton() {
  return (
    <section className="page-shell px-4 pt-12 sm:px-6">
      <Skeleton className="mb-6 h-8 w-44 rounded bg-muted/40" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={index}
            className="min-h-95 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10"
          >
            <div className="space-y-3 sm:max-w-xs">
              <Skeleton className="h-8 w-3/4 rounded bg-muted/40" />
              <Skeleton className="h-4 w-full rounded bg-muted/40" />
              <Skeleton className="h-4 w-5/6 rounded bg-muted/40" />
            </div>
            <Skeleton className="mt-8 h-10 w-32 rounded-full bg-muted/40" />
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
              <Skeleton className="h-10 w-10 shrink-0 rounded-lg bg-muted/40" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-20 rounded bg-muted/40" />
                <Skeleton className="h-3 w-16 rounded bg-muted/40" />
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
          <Skeleton className="h-8 w-48 rounded bg-muted/40" />
          <Skeleton className="h-4 w-72 max-w-full rounded bg-muted/40" />
        </div>
        <Skeleton className="h-4 w-40 rounded bg-muted/40" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-xl border border-border bg-card p-3 shadow-sm"
          >
            <Skeleton className="aspect-square w-full rounded-lg bg-muted/40" />
            <Skeleton className="h-3 w-1/3 rounded bg-muted/40" />
            <Skeleton className="h-4 w-full rounded bg-muted/40" />
            <Skeleton className="h-4 w-2/3 rounded bg-muted/40" />
            <Skeleton className="h-5 w-1/2 rounded bg-muted/40" />
          </div>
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
          <Skeleton className="h-8 w-44 rounded bg-muted/40" />
          <Skeleton className="h-4 w-64 rounded bg-muted/40" />
        </div>
        <Skeleton className="h-4 w-28 rounded bg-muted/40" />
      </div>
      <div className="flex gap-4 overflow-hidden py-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton
            key={index}
            className="h-24 w-44 shrink-0 rounded-xl bg-muted/40"
          />
        ))}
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
