import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Product } from "@/lib/data/types"

type ActionProps = { product: Product }

export function DefaultActions({ product }: ActionProps) {
  const productHref = `/product/${product.slug ?? product.id}`

  return (
    <Button
      asChild
      size="sm"
      className="mt-3 w-full bg-primary text-xs font-bold text-primary-foreground hover:bg-primary/90"
    >
      <Link href={productHref}>View Details</Link>
    </Button>
  )
}
