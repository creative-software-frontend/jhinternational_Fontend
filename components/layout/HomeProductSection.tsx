import Link from "next/link"
import { FaArrowRight } from "react-icons/fa"
import type { Product } from "@/lib/data/types"
import ProductCard from "../ui/ProductCard"

type HomeProductSectionProps = {
  title: string
  description: string
  products: Product[]
  viewAllHref: string
  viewAllLabel?: string
  className?: string
}

export default function HomeProductSection({
  title,
  description,
  products,
  viewAllHref,
  viewAllLabel = "View All New Arrivals & Latest",
  className = "",
}: HomeProductSectionProps) {
  if (products.length === 0) return null

  return (
    <section
      className={`page-shell px-4 py-10 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="flex flex-col items-start justify-between gap-4 pb-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-heading text-2xl font-black tracking-tight text-foreground sm:text-3xl">
            {title}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {description}
          </p>
        </div>

        <Link
          href={viewAllHref}
          className="group inline-flex items-center gap-1 text-xs font-bold text-primary transition-colors hover:underline"
        >
          <span>{viewAllLabel}</span>
          <FaArrowRight className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {products.map((product) => (
          <ProductCard
            product={product}
            variant="compact"
            key={product.id}
          />
        ))}
      </div>
    </section>
  )
}
