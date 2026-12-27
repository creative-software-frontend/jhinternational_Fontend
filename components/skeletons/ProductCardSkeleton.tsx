import { Skeleton } from "../ui/skeleton"

type ProductCardSkeletonProps = {
  variant?: "default" | "compact"
}

export default function ProductCardSkeleton({
  variant = "default",
}: ProductCardSkeletonProps) {
  if (variant === "compact") {
    return (
      <div className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-3 shadow-sm">
        <div className="flex grow flex-col">
          <div className="relative mb-3 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-muted p-2 sm:h-36">
            <Skeleton className="size-full rounded-lg" />
            <Skeleton className="absolute top-2 left-2 z-10 h-5 w-20 rounded-full" />
          </div>

          <div className="min-h-[2.5rem] space-y-1.5">
            <Skeleton className="mx-auto h-3 w-11/12 rounded" />
            <Skeleton className="mx-auto h-3 w-2/3 rounded" />
          </div>

          <div className="mt-auto pt-3">
            <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
              <Skeleton className="h-4 w-16 rounded" />
              <Skeleton className="h-3 w-12 rounded" />
            </div>
          </div>
        </div>

        <Skeleton className="mt-3 h-8 w-full rounded-lg" />
      </div>
    )
  }

  return (
    <div className="group relative flex flex-col justify-between rounded-xl border border-border bg-card p-3.5 shadow-sm sm:p-4">
      <div className="flex grow flex-col">
        <div className="relative mb-3 aspect-square overflow-hidden rounded-lg bg-muted p-2">
          <Skeleton className="size-full rounded-lg" />
          <Skeleton className="absolute top-2 left-2 z-10 h-5 w-20 rounded-full" />
        </div>

        <div className="mb-1 flex items-center justify-between gap-2">
          <Skeleton className="h-3 w-16 rounded" />
          <Skeleton className="h-3 w-14 rounded" />
        </div>

        <div className="min-h-[2.5rem] space-y-1.5">
          <Skeleton className="h-3.5 w-full rounded" />
          <Skeleton className="h-3.5 w-2/3 rounded" />
        </div>

        <div className="mt-2 space-y-1.5">
          <div className="flex items-center gap-2">
            <Skeleton className="size-1.5 shrink-0 rounded-full" />
            <Skeleton className="h-2.5 w-5/6 rounded" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="size-1.5 shrink-0 rounded-full" />
            <Skeleton className="h-2.5 w-2/3 rounded" />
          </div>
        </div>

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <Skeleton className="h-5 w-20 rounded" />
            <Skeleton className="h-3 w-14 rounded" />
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Skeleton className="h-8 w-full rounded-lg" />
        <Skeleton className="h-8 w-full rounded-lg" />
      </div>
    </div>
  )
}
