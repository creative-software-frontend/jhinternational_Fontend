import { Skeleton } from "@/components/ui/skeleton"
import { ProductGridSkeleton } from "./ProductGridSkeleton"

export function ListingPageSkeleton() {
  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6">
      <div className="page-shell space-y-6">
        {/* Breadcrumb & Title Skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-40 rounded" />
          <Skeleton className="h-8 w-64 rounded" />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Stacked filter cards matching FilterSidebar */}
          <aside className="hidden space-y-3 lg:block">
            <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
              <Skeleton className="h-4 w-16 rounded" />
            </div>

            {/* Price Range card */}
            <div className="rounded-xl border border-border bg-card">
              <div className="px-4 py-3">
                <Skeleton className="h-3 w-20 rounded" />
              </div>
              <div className="border-t border-border px-4 py-3">
                <div className="relative my-3 flex items-center">
                  <Skeleton className="h-1.5 w-full rounded-full" />
                  <Skeleton className="absolute left-0 size-3.5 rounded-full" />
                  <Skeleton className="absolute right-0 size-3.5 rounded-full" />
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <Skeleton className="h-9 flex-1 rounded-lg" />
                  <Skeleton className="h-3 w-3 rounded" />
                  <Skeleton className="h-9 flex-1 rounded-lg" />
                </div>
              </div>
            </div>

            {/* Brand accordion card */}
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between px-4 py-3">
                <Skeleton className="h-3 w-16 rounded" />
                <Skeleton className="size-4 rounded" />
              </div>
              <div className="space-y-2 border-t border-border px-4 py-3">
                <Skeleton className="h-8 w-full rounded-lg" />
                <div className="space-y-1.5">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Skeleton className="size-3.5 shrink-0 rounded" />
                        <Skeleton className="h-3 w-24 rounded" />
                      </div>
                      <Skeleton className="h-3 w-6 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Availability accordion card */}
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between px-4 py-3">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="size-4 rounded" />
              </div>
              <div className="space-y-1.5 border-t border-border px-4 py-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-2 py-1">
                    <Skeleton className="size-3.5 shrink-0 rounded" />
                    <Skeleton className="h-3 w-24 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Main Content Area */}
          <div className="space-y-4 lg:col-span-3">
            {/* Toolbar card matching ProductToolbar */}
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-sm sm:flex-row sm:p-4">
              <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
                <Skeleton className="h-8 w-20 rounded-lg lg:hidden" />
                <Skeleton className="h-4 w-48 rounded" />
              </div>
              <div className="flex w-full items-center gap-3 sm:w-auto">
                <Skeleton className="hidden h-3 w-12 rounded sm:block" />
                <Skeleton className="h-8 w-40 rounded-lg" />
              </div>
            </div>

            <ProductGridSkeleton />
          </div>
        </div>
      </div>
    </div>
  )
}
