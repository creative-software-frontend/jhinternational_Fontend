"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  FaPlus,
  FaTrash,
  FaShoppingCart,
  FaSyncAlt,
  FaPrint,
  FaBolt,
  FaDesktop,
  FaHdd,
  FaMemory,
  FaMicrochip,
} from "react-icons/fa"
import type { IconType } from "react-icons"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useShop } from "@/context/ShopContext"
import Image from "next/image"
import type { BuilderCategorySummary } from "@/lib/api/builder.api"
import {
  checkPcCompatibility,
  type PcCompatibilityResult,
} from "@/lib/api/builder.api"
import { PC_CATEGORIES } from "@/lib/data/Categories.data"

type PcBuilderClientProps = {
  categories: BuilderCategorySummary[]
}

type CategoryMeta = {
  icon: IconType
  required: boolean
}

const ICON_BY_SLUG: Record<string, IconType> = {
  processors: FaMicrochip,
  "cpu-cooler": FaBolt,
  motherboard: FaDesktop,
  ram: FaMemory,
  ssd: FaHdd,
  "graphics-cards": FaDesktop,
  gpus: FaDesktop,
  "power-supply": FaBolt,
  psus: FaBolt,
  "pc-case": FaDesktop,
  casings: FaDesktop,
}

function buildCategoryMeta(): Record<string, CategoryMeta> {
  const meta: Record<string, CategoryMeta> = {}
  for (const category of PC_CATEGORIES) {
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
    icon: ICON_BY_SLUG[category.slug] ?? FaMicrochip,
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

export default function PcBuilderClient({ categories }: PcBuilderClientProps) {
  const router = useRouter()
  const {
    pcBuild,
    removePcBuildItem,
    clearPcBuild,
    pcTotalAmount,
    pcTotalWattage,
    addMultipleToCart,
    openCart,
  } = useShop()

  const [compatibility, setCompatibility] =
    useState<PcCompatibilityResult | null>(null)
  const [compatibilityLoading, setCompatibilityLoading] = useState(false)

  const selectedCount = Object.keys(pcBuild).length

  const numericComponentIds = useMemo(() => {
    return Object.values(pcBuild)
      .map((item) => {
        const numeric = typeof item.id === "number" ? item.id : Number(item.id)
        return Number.isInteger(numeric) && numeric > 0 ? numeric : null
      })
      .filter((id): id is number => id !== null)
  }, [pcBuild])

  useEffect(() => {
    if (numericComponentIds.length < 2) return

    const controller = new AbortController()
    const timeoutId = window.setTimeout(async () => {
      setCompatibilityLoading(true)
      try {
        const result = await checkPcCompatibility(
          numericComponentIds,
          controller.signal
        )
        if (!controller.signal.aborted) {
          setCompatibility(result)
        }
      } catch {
        if (!controller.signal.aborted) {
          setCompatibility(null)
        }
      } finally {
        if (!controller.signal.aborted) {
          setCompatibilityLoading(false)
        }
      }
    }, 250)

    return () => {
      controller.abort()
      window.clearTimeout(timeoutId)
    }
  }, [numericComponentIds])

  const canCheckCompatibility = numericComponentIds.length >= 2
  const visibleCompatibility = canCheckCompatibility ? compatibility : null
  const isCheckingCompatibility =
    (canCheckCompatibility && compatibilityLoading) ||
    (!canCheckCompatibility && compatibilityLoading && compatibility !== null)

  const handleAddAllToCart = () => {
    const itemsToAdd = Object.values(pcBuild).map((item) => ({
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
            <span className="font-medium text-foreground">PC Builder</span>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm md:flex-row md:items-center">
            <div className="space-y-1">
              <h1 className="font-heading text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                PC Builder - Build Your Custom Rig
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Select compatible components to build your dream PC with
                real-time wattage and price calculation.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={clearPcBuild}
                className="gap-1.5 text-xs font-bold"
              >
                <FaSyncAlt className="text-xs" /> Reset Build
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/pc-builder/print")}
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
                {pcTotalWattage}W
              </p>
            </div>
            <div className="hidden h-8 w-px bg-border sm:block" />
            <div>
              <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                Total Price
              </p>
              <p className="text-base font-black text-primary">
                {pcTotalAmount.toFixed(2)}৳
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

        {isCheckingCompatibility && (
          <div className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">
            Checking compatibility...
          </div>
        )}

        {visibleCompatibility && (
          <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
              <span
                className={
                  visibleCompatibility.compatible
                    ? "text-emerald-600"
                    : "text-destructive"
                }
              >
                {visibleCompatibility.compatible
                  ? "Compatible Build"
                  : "Compatibility Issues Found"}
              </span>
              {visibleCompatibility.estimated_watt > 0 && (
                <span className="text-xs font-medium text-muted-foreground">
                  Estimated Wattage: {visibleCompatibility.estimated_watt}W
                </span>
              )}
            </div>
            {visibleCompatibility.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <p className="mb-1 font-semibold">Warnings</p>
                <ul className="list-disc space-y-1 pl-4">
                  {visibleCompatibility.warnings.map((warning, index) => (
                    <li key={`${warning}-${index}`}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}
            {visibleCompatibility.errors.length > 0 && (
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">
                <p className="mb-1 font-semibold">Errors</p>
                <ul className="list-disc space-y-1 pl-4">
                  {visibleCompatibility.errors.map((error, index) => (
                    <li key={`${error}-${index}`}>{error}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="space-y-3">
          {categories.map((category) => {
            const slotKey = getSlotKey(category)
            const meta = getCategoryMeta(category)
            const Icon = meta.icon
            const selectedProduct = pcBuild[slotKey]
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
                            `/pc-builder/choose?cat=${encodeURIComponent(slotKey)}`
                          )
                        }
                        className="text-xs font-bold"
                      >
                        Change
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removePcBuildItem(slotKey)}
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
                          `/pc-builder/choose?cat=${encodeURIComponent(slotKey)}`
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
