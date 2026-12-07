import Image from "next/image"
import Link from "next/link"
import { Card } from "@/components/ui/card"
import { formatBdt } from "@/lib/data/products.data"
import type { Product } from "@/lib/data/types"

export default function RelatedProductsSidebar({
  products,
}: {
  products: Product[]
}) {
  return (
    <Card className="gap-0 rounded-xl p-4 shadow-sm">
      <h2 className="text-sm font-bold text-foreground sm:text-base">
        Related Products
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Handpicked picks that pair well with this product.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        {products.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface-container-low p-3 text-xs text-muted-foreground">
            No related products available right now.
          </p>
        ) : (
          products.map((item) => {
            const saveAmount =
              item.oldPrice && item.oldPrice > item.price
                ? item.oldPrice - item.price
                : 0

            return (
              <Link
                key={item.id}
                href={`/product/${item.slug ?? item.id}`}
                className="group flex gap-3 rounded-lg border border-border bg-background p-2 transition-colors hover:border-primary/40 hover:bg-surface-container-low"
              >
                <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-muted p-1">
                  <Image
                    src={item.image}
                    alt={item.title}
                    width={120}
                    height={120}
                    className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-xs font-semibold text-foreground transition-colors group-hover:text-primary">
                    {item.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                    <span className="text-xs font-extrabold text-primary">
                      {formatBdt(item.price)}
                    </span>
                    {item.oldPrice && item.oldPrice > item.price && (
                      <span className="text-[10px] text-muted-foreground line-through">
                        {formatBdt(item.oldPrice)}
                      </span>
                    )}
                  </div>
                  {saveAmount > 0 && (
                    <span className="mt-1 inline-block text-[10px] font-semibold text-primary">
                      Save: {formatBdt(saveAmount)}
                    </span>
                  )}
                </div>
              </Link>
            )
          })
        )}
      </div>
    </Card>
  )
}
