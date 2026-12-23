"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  FaPlus,
  FaTrash,
  FaShoppingCart,
  FaSyncAlt,
  FaPrint,
  FaBolt,
  FaCamera,
  FaHdd,
  FaTag,
  FaTv,
  FaWifi,
} from "react-icons/fa"
import type { IconType } from "react-icons"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useShop } from "@/context/ShopContext"
import Image from "next/image"
import type { BuilderCategorySummary } from "@/lib/api/builder.api"
import { CC_CATEGORIES } from "@/lib/data/Categories.data"

type CcBuilderClientProps = {
  categories: BuilderCategorySummary[]
}

type CategoryMeta = {
  icon: IconType
  required: boolean
}

const ICON_BY_SLUG: Record<string, IconType> = {
  "cc-camera": FaCamera,
  "dvr-nvr": FaHdd,
  ssd: FaHdd,
  "power-supply": FaBolt,
  "cables-connectors": FaWifi,
  monitors: FaTv,
  ups: FaBolt,
}

function buildCategoryMeta(): Record<string, CategoryMeta> {
  const meta: Record<string, CategoryMeta> = {}
  for (const category of CC_CATEGORIES) {
    const value = {
      icon: category.icon as IconType,
      required: category.required,
    }
    meta[category.slug] = value
    meta[category.id] = value
  }
  return meta
}

const CATEGORY_META = buildCategoryMeta()

function getCategoryMeta(category: BuilderCategorySummary): CategoryMeta {
  const bySlug = CATEGORY_META[category.slug]
  if (bySlug) {
    return {
      icon: bySlug.icon,
      required: category.required ?? bySlug.required,
    }
  }
  const byId = category.id ? CATEGORY_META[String(category.id)] : undefined
  if (byId) {
    return {
      icon: byId.icon,
      required: category.required ?? byId.required,
    }
  }
  return {
    icon: ICON_BY_SLUG[category.slug] ?? FaTag,
    required: category.required ?? false,
  }
}

function getSlotKey(category: BuilderCategorySummary): string {
  return category.id !== undefined &&
    category.id !== null &&
    String(category.id).trim() !== ""
    ? String(category.id)
    : category.slug
}

export default function CcBuilderClient({ categories }: CcBuilderClientProps) {
  const router = useRouter()
  const {
    ccBuild,
    removeCcBuildItem,
    clearCcBuild,
    ccTotalAmount,
    ccTotalWattage,
    addMultipleToCart,
    openCart,
  } = useShop()

  const selectedCount = Object.keys(ccBuild).length

  const handleAddAllToCart = () => {
    const itemsToAdd = Object.values(ccBuild).map((item) => ({
      id: item.id,
      name: item.title,
      price: item.price,
      image: item.image,
      spec: item.spec,
    }))
    addMultipleToCart(itemsToAdd)
    openCart()
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-foreground">CC Builder</span>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm md:flex-row md:items-center">
            <div className="space-y-1">
              <h1 className="font-heading text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                CC Builder - Build Your Custom Surveillance System
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Select cameras, recorders, storage, and accessories to build
                your CCTV setup with real-time price and power calculation.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={clearCcBuild}
                className="gap-1.5 text-xs font-bold"
              >
                <FaSyncAlt className="text-xs" /> Reset Build
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/cc-builder/print")}
                className="gap-1.5 text-xs font-bold"
              >
                <FaPrint className="text-xs" /> Print
              </Button>
            </div>
          </div>
        </div>

        <div className="sticky top-4 z-30 flex flex-col items-center justify-between gap-4 rounded-xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur sm:flex-row">
          <div className="flex items-center gap-6 text-center sm:text-left">
            <div>
              <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Selected
              </p>
              <p className="text-sm font-extrabold text-foreground">
                {selectedCount} / {categories.length}
              </p>
            </div>
            <div className="hidden h-8 w-px bg-border sm:block" />
            <div>
              <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Est. Power
              </p>
              <p className="text-sm font-extrabold text-foreground">
                {ccTotalWattage}W
              </p>
            </div>
            <div className="hidden h-8 w-px bg-border sm:block" />
            <div>
              <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Total Price
              </p>
              <p className="text-base font-black text-primary">
                {ccTotalAmount.toFixed(2)}৳
              </p>
            </div>
          </div>

          <Button
            disabled={selectedCount === 0}
            onClick={handleAddAllToCart}
            className="w-full gap-2 bg-primary px-6 py-5 text-xs font-bold text-primary-foreground shadow-md sm:w-auto"
          >
            <FaShoppingCart className="text-xs" /> Add All To Cart
          </Button>
        </div>

        <div className="space-y-3">
          {categories.map((category) => {
            const slotKey = getSlotKey(category)
            const meta = getCategoryMeta(category)
            const Icon = meta.icon
            const selectedProduct = ccBuild[slotKey]
            return (
              <Card
                key={slotKey}
                className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/50 md:flex-row md:items-center"
              >
                <div className="flex min-w-55 items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="text-base" />
                  </div>
                  <div>
                    <h3 className="font-heading flex items-center gap-1.5 text-sm font-bold text-foreground sm:text-base">
                      {category.name}
                      {meta.required && (
                        <span className="text-xs text-destructive">*</span>
                      )}
                    </h3>
                    <span className="text-[10px] text-muted-foreground">
                      {meta.required ? "Required Component" : "Optional"}
                    </span>
                  </div>
                </div>

                <div className="w-full min-w-0 grow md:w-auto">
                  {selectedProduct ? (
                    <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-2.5">
                      <Image
                        width={300}
                        height={300}
                        src={selectedProduct.image}
                        alt={selectedProduct.title || "selected component"}
                        className="h-10 w-10 rounded bg-background object-contain p-1"
                      />
                      <div className="min-w-0 grow">
                        <h4 className="truncate text-xs font-bold text-foreground">
                          {selectedProduct.title}
                        </h4>
                        <p className="text-[10px] text-muted-foreground">
                          {selectedProduct.spec} •{" "}
                          <strong className="text-primary">
                            {selectedProduct.price}৳
                          </strong>{" "}
                          ({selectedProduct.wattage}W)
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-2 text-xs text-muted-foreground italic">
                      No component selected yet.
                    </div>
                  )}
                </div>

                <div className="flex w-full items-center justify-end gap-2 md:w-auto">
                  {selectedProduct ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          router.push(
                            `/cc-builder/choose?cat=${encodeURIComponent(slotKey)}`
                          )
                        }
                        className="text-xs font-bold"
                      >
                        Change
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeCcBuildItem(slotKey)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <FaTrash className="text-xs" />
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() =>
                        router.push(
                          `/cc-builder/choose?cat=${encodeURIComponent(slotKey)}`
                        )
                      }
                      className="w-full gap-1.5 bg-primary text-xs font-bold text-primary-foreground md:w-auto"
                    >
                      <FaPlus className="text-xs" /> Choose{" "}
                      {category.name.split(" ")[0]}
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
