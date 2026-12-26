import { Skeleton } from "@/components/ui/skeleton"

export function ProductDetailSkeleton() {
  return (
    <div
      className="page-shell px-4 py-6 sm:px-6"
      role="status"
      aria-label="Loading product details"
    >
      <div className="flex items-center gap-2">
        <Skeleton className="h-4 w-14 rounded bg-muted/40" />
        <Skeleton className="h-4 w-4 rounded bg-muted/40" />
        <Skeleton className="h-4 w-24 rounded bg-muted/40" />
        <Skeleton className="h-4 w-4 rounded bg-muted/40" />
        <Skeleton className="h-4 w-40 rounded bg-muted/40" />
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-9">
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <Skeleton className="aspect-square w-full rounded-xl bg-muted/40" />
                <div className="mt-3 flex gap-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="size-16 shrink-0 rounded-lg bg-muted/40"
                    />
                  ))}
                </div>
              </div>

              <div className="md:col-span-7">
                <Skeleton className="h-8 w-4/5 rounded bg-muted/40" />
                <div className="mt-3 flex items-center gap-2">
                  <Skeleton className="h-4 w-24 rounded bg-muted/40" />
                  <Skeleton className="h-4 w-20 rounded bg-muted/40" />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="h-6 w-24 rounded-full bg-muted/40"
                    />
                  ))}
                </div>

                <div className="mt-4 space-y-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="h-4 w-full rounded bg-muted/40"
                    />
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border bg-surface-container-low p-3">
                    <Skeleton className="h-3 w-32 rounded bg-muted/40" />
                    <Skeleton className="mt-3 h-8 w-36 rounded bg-muted/40" />
                  </div>
                  <div className="rounded-xl border border-border bg-surface-container-low p-3">
                    <Skeleton className="h-3 w-28 rounded bg-muted/40" />
                    <Skeleton className="mt-3 h-7 w-32 rounded bg-muted/40" />
                    <Skeleton className="mt-2 h-3 w-24 rounded bg-muted/40" />
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-stretch">
                  <Skeleton className="h-10 w-full rounded-lg bg-muted/40 sm:w-32" />
                  <Skeleton className="h-10 flex-1 rounded-lg bg-muted/40" />
                  <Skeleton className="h-10 flex-1 rounded-lg bg-muted/40" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="flex gap-2 border-b border-border pb-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="h-9 w-28 rounded-lg bg-muted/40"
                />
              ))}
            </div>
            <div className="mt-4 space-y-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="h-10 w-full rounded bg-muted/40"
                />
              ))}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-3">
          <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <Skeleton className="h-5 w-32 rounded bg-muted/40" />
            <Skeleton className="mt-2 h-3 w-48 rounded bg-muted/40" />
            <div className="mt-4 flex flex-col gap-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="flex gap-3 rounded-lg border border-border bg-background p-2"
                >
                  <Skeleton className="size-16 shrink-0 rounded-md bg-muted/40" />
                  <div className="min-w-0 flex-1 space-y-2 py-1">
                    <Skeleton className="h-3 w-4/5 rounded bg-muted/40" />
                    <Skeleton className="h-3 w-2/5 rounded bg-muted/40" />
                    <Skeleton className="h-3 w-1/3 rounded bg-muted/40" />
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
