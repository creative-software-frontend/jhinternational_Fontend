import Image from "next/image"
import Link from "next/link"
import { FaArrowRight, FaTag } from "react-icons/fa"
import type { Category } from "@/lib/data/Categories.data"
import { Card } from "../ui/card"

const MAX_VISIBLE_CATEGORIES = 16

export function getVisibleCategories(categories: Category[]): Category[] {
  return categories.slice(0, MAX_VISIBLE_CATEGORIES)
}

export default function FeaturedCategories({
  categories,
}: {
  categories: Category[]
}) {
  const visibleCategories = getVisibleCategories(categories)

  if (visibleCategories.length === 0) return null
  return (
    <section className="page-shell px-4 pt-10 sm:px-6">
      {/* Section Header */}
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row">
        <div className="">
          <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
            Featured Categories
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore our wide range of tech products
          </p>
        </div>
        <Link
          href="/category"
          className="inline-flex items-end gap-1 text-xs font-bold text-primary transition-all hover:underline"
        >
          <span>View All Category</span>
          <FaArrowRight />
        </Link>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-2 gap-4 pb-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8">
        {visibleCategories.map((category) => {
          const imageUrl = category.iconUrl ?? category.image
          const IconComponent = category.icon ?? FaTag
          return (
            <Link
              key={category.id || category.slug}
              href={`/category/${category.slug}`}
            >
              {/* <div className="group flex cursor-pointer flex-col items-center justify-center gap-0 rounded-xl p-4 text-center transition-all"> */}
              <Card className="group flex cursor-pointer flex-col items-center justify-center gap-0 rounded-xl border-border bg-card p-4 text-center shadow-sm transition-all hover:border-primary/50 hover:shadow-md">
                <div className="mb-2 flex w-fit items-center justify-center rounded-full p-4 text-foreground/80 transition-colors">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={category.name}
                      width={56}
                      height={56}
                      className="size-14 object-contain"
                    />
                  ) : (
                    <IconComponent className="size-14" />
                  )}
                </div>
                <span className="line-clamp-1 text-xs font-bold text-foreground transition-colors group-hover:text-primary">
                  {category.name}
                </span>
              </Card>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
