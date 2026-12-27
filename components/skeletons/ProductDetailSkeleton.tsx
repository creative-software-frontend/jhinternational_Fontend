import { Skeleton } from "@/components/ui/skeleton"

export function ProductDetailSkeleton() {
  return (
    <div
      className="page-shell px-4 py-6 sm:px-6"
      role="status"
      aria-label="Loading product details"
    >
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-14 rounded" />
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-24 rounded" />
        <Skeleton className="h-4 w-4 rounded" />
        <Skeleton className="h-4 w-40 rounded" />
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-9">
          {/* Gallery + Product Info Card */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <div className="relative overflow-hidden rounded-xl border border-border bg-muted">
                  <Skeleton className="aspect-square w-full rounded-xl" />
                  <Skeleton className="absolute top-3 left-3 z-10 h-6 w-20 rounded-full" />
                  <Skeleton className="absolute right-3 bottom-3 z-10 h-6 w-16 rounded-full" />
                </div>

                <div className="mt-3 flex gap-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="size-16 shrink-0 rounded-lg border-2"
                    />
                  ))}
                </div>
              </div>

              <div className="md:col-span-7">
                <Skeleton className="h-8 w-4/5 rounded" />

                {/* Rating stars + review count */}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Skeleton className="h-4 w-20 rounded" />
                  <Skeleton className="h-4 w-8 rounded" />
                  <Skeleton className="h-3 w-20 rounded" />
                </div>

                {/* Badge pills */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="h-6 w-24 rounded-full"
                    />
                  ))}
                </div>

                {/* Icon-bullet spec rows */}
                <ul className="mt-4 space-y-2">
                  {["w-full", "w-11/12", "w-4/5", "w-full", "w-2/3"].map(
                    (width, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Skeleton className="mt-0.5 size-4 shrink-0 rounded-full" />
                        <Skeleton className={`h-3.5 flex-1 rounded ${width}`} />
                      </li>
                    )
                  )}
                </ul>

                {/* Price & EMI boxes */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-surface-container-low p-3">
                    <Skeleton className="h-3 w-32 rounded" />
                    <div className="mt-2 flex flex-wrap items-baseline gap-2">
                      <Skeleton className="h-7 w-28 rounded" />
                      <Skeleton className="h-3 w-14 rounded" />
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-surface-container-low p-3">
                    <Skeleton className="h-3 w-28 rounded" />
                    <Skeleton className="mt-2 h-6 w-24 rounded" />
                    <Skeleton className="mt-2 h-3 w-28 rounded" />
                    <Skeleton className="mt-1.5 h-3 w-20 rounded" />
                  </div>
                </div>

                <div className="my-5 border-t border-border" />

                {/* Quantity stepper + Add to Cart + Buy Now */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                  <div className="flex items-center justify-between rounded-lg border border-border bg-muted p-1 sm:justify-start">
                    <Skeleton className="size-8 rounded-md" />
                    <Skeleton className="mx-2 h-4 w-6 rounded" />
                    <Skeleton className="size-8 rounded-md" />
                  </div>
                  <Skeleton className="h-10 flex-1 rounded-lg" />
                  <Skeleton className="h-10 flex-1 rounded-lg" />
                </div>
              </div>
            </div>
          </div>

          {/* Tabs + Specification Table Card */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="flex gap-1 overflow-x-auto border-b border-border">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="h-9 w-28 shrink-0 rounded-lg"
                />
              ))}
            </div>
            <div className="mt-4 overflow-hidden rounded-lg border border-border">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 last:border-b-0 odd:bg-surface-container-low/60"
                >
                  <Skeleton className="h-3 w-1/3 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Related Products Sidebar */}
        <aside className="lg:col-span-3">
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <Skeleton className="h-5 w-32 rounded" />
            <Skeleton className="mt-2 h-3 w-44 rounded" />
            <div className="mt-4 flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, index) => (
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
          </div>
        </aside>
      </div>
    </div>
  )
}
