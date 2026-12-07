"use client"

import Link from "next/link"
import { Card } from "./card"
import { Product } from "@/lib/data/types"
import { formatBdt } from "@/lib/data/products.data"
import Image from "next/image"
// import { FaHeart, FaRegHeart } from "react-icons/fa"
// import { useShop } from "@/context/ShopContext"
// import { FaArrowRightArrowLeft } from "react-icons/fa6"
import { BuilderActions } from "../product-card/actions/BuilderActions"
import { GrabDealAction } from "../product-card/actions/GrabDealAction"
import { DefaultActions } from "../product-card/actions/DefaultActions"

type ProductCardProps =
  | { mode?: "default"; product: Product }
  | { mode: "builder"; product: Product; onSelect: (p: Product) => void }
  | {
      mode: "grab"
      product: Product
    }

// export type ProductCardMode = "default" | "builder" | "graph"
const ProductCard = (props: ProductCardProps) => {
  // const { toggleFavorite, isFavorite, toggleCompare, isInCompare } = useShop()
  const product = props.product
  // const liked = isFavorite(product.id)
  // const compared = isInCompare(product.id)

  // toggle to compare list
  // const handleToggleCompare = () => {
  //   toggleCompare({
  //     id: product.id,
  //     name: product.title,
  //     price: product.price,
  //     image: product.image,
  //     category: product.category,
  //   })
  // }

  // toggle to favorite list
  // const handleToggleFavorite = () => {
  //   toggleFavorite({
  //     id: product.id,
  //     name: product.title,
  //     price: product.price,
  //     image: product.image,
  //   })
  // }

  const productHref = `/product/${product.slug ?? product.id}`
  const saveAmount =
    product.oldPrice && product.oldPrice > product.price
      ? product.oldPrice - product.price
      : 0

  // action buttons

  const renderActionButton = () => {
    switch (props.mode) {
      case "builder":
        return <BuilderActions onSelect={props.onSelect} product={product} />
      case "grab":
        return <GrabDealAction product={product} />
      default:
        return <DefaultActions product={product} />
    }
  }

  return (
    <Card
      key={product.id}
      className="group relative flex flex-col justify-between rounded-xl border-border bg-card p-3 shadow-sm transition-all duration-200 hover:shadow-md"
    >
      <div className="flex grow flex-col">
        <div className="relative mb-3 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-muted p-2 sm:h-36">
          {saveAmount > 0 && (
            <span className="absolute top-2 left-2 z-10 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white sm:text-xs">
              Save: {formatBdt(saveAmount)}
            </span>
          )}

          {/* Wishlist & Compare controls temporarily disabled for Phase 1
          <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
            <Button
              size="icon"
              onClick={handleToggleFavorite}
              variant="secondary"
              className="h-8 w-8 rounded-full bg-card text-foreground shadow-sm hover:bg-surface"
              title="Add to Wishlist"
            >
              {liked ? (
                <FaHeart className="animate-scale-up text-xs text-rose-500 sm:text-sm" />
              ) : (
                <FaRegHeart className="text-xs text-muted-foreground hover:text-foreground sm:text-sm" />
              )}
            </Button>
            <Button
              onClick={handleToggleCompare}
              size="icon"
              variant="secondary"
              className="h-8 w-8 rounded-full bg-card text-foreground shadow-sm hover:bg-surface"
              title="Compare Product"
            >
              {compared ? (
                <FaArrowRightArrowLeft className="animate-scale-up text-xs text-rose-500 sm:text-sm" />
              ) : (
                <FaArrowRightArrowLeft className="text-xs text-muted-foreground hover:text-foreground sm:text-sm" />
              )}
            </Button>
          </div>
          */}

          <Link
            href={productHref}
            className="flex h-full w-full items-center justify-center"
          >
            <Image
              width={400}
              height={400}
              src={product.image}
              alt={product.title}
              className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        </div>

        <h3 className="font-heading min-h-[2.5rem] text-center text-xs leading-snug font-bold">
          <Link
            href={productHref}
            className="line-clamp-2 text-foreground transition-colors hover:text-primary"
          >
            {product.title}
          </Link>
        </h3>

        {/* <div className="mt-2 flex flex-wrap gap-1">
          {product.specs.map((spec, idx) => (
            <span
              key={idx}
              className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground outline"
            >
              {spec}
            </span>
          ))}
        </div> */}

        {/* Stock Progress Indicator */}
        <div className="mt-auto pt-3">
          {/* <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-tertiary"
              style={{ width: `${product.claimedPercent ?? 0}%` }}
            ></div>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Sold:
              <strong className="text-foreground">
                {product.sold ?? 0}/{product.total ?? 0}
              </strong>
            </span>
            <span className="font-bold text-tertiary">
              {product.claimedPercent ?? 0}% Claimed
            </span>
          </div> */}

          <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
            <span className="text-sm font-extrabold text-primary">
              {formatBdt(product.price)}
            </span>
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="text-xs text-muted-foreground line-through">
                {formatBdt(product.oldPrice)}
              </span>
            )}
          </div>
        </div>
      </div>
      {/* action buttons */}
      {renderActionButton()}
    </Card>
  )
}
export default ProductCard
