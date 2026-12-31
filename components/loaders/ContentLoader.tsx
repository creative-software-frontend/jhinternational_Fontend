import { cn } from "@/lib/utils"

type ContentLoaderProps = {
  label?: string
  size?: "sm" | "md"
  className?: string
}

export default function ContentLoader({
  label = "Loading...",
  size = "md",
  className,
}: ContentLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "loader-delayed flex items-center justify-center gap-3 text-muted-foreground",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "shrink-0 animate-spin rounded-full border-2 border-muted border-t-primary motion-reduce:animate-none",
          size === "sm" ? "size-4" : "size-6"
        )}
      />
      <span className="text-xs font-medium text-muted-foreground sm:text-sm">
        {label}
      </span>
    </div>
  )
}
