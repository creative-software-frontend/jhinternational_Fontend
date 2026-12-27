import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "skeleton-shimmer relative overflow-hidden rounded-2xl bg-surface-container-high/80 dark:bg-muted/70",
        className
      )}
      {...props}
    />
  )
}

export { Skeleton }
