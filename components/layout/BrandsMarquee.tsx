import Link from "next/link"
import Image from "next/image"
import { Card } from "@/components/ui/card"
import { FaArrowRight } from "react-icons/fa"
import type { Brand } from "@/lib/data/types"

const MIN_TRACK_ITEMS = 10

export function hasBrandLogo(logo?: string): logo is string {
  return typeof logo === "string" && logo.trim().length > 0
}

export function buildMarqueeBrands(brands: Brand[]): Brand[] {
  if (brands.length === 0) return []

  // Repeat short lists so the track is wide enough, then duplicate it into two
  // identical halves because the `marquee` keyframe translates to -50%.
  const repeatCount =
    brands.length < MIN_TRACK_ITEMS
      ? Math.ceil(MIN_TRACK_ITEMS / brands.length)
      : 1
  const baseTrack = Array.from({ length: repeatCount }, () => brands).flat()
  return [...baseTrack, ...baseTrack]
}

export default function BrandsMarquee({ brands }: { brands: Brand[] }) {
  if (brands.length === 0) return null

  const marqueeBrands = buildMarqueeBrands(brands)

  return (
    <section className="page-shell px-4 pt-12 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
            Brands we carry
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            20+ global manufacturers, one distributor.
          </p>
        </div>
        <Link
          href="/brands"
          className="inline-flex items-center gap-1 text-xs font-bold text-primary transition-all hover:underline"
        >
          <span>View All Brands</span>
          <FaArrowRight />
        </Link>
      </div>

      {/* Infinite Marquee Container with Fade Mask */}
      <div className="relative w-full overflow-hidden mask-[linear-gradient(to_right,transparent_0,black_128px,black_calc(100%-128px),transparent_100%)] py-2">
        <div className="animate-marquee flex w-max gap-4">
          {marqueeBrands.map((brand, index) => (
            <Link
              key={`${brand.id || brand.slug}-${index}`}
              href={`/brands/${brand.slug}`}
              aria-label={`Explore ${brand.name} products`}
              className="shrink-0"
            >
              <Card className="group flex h-24 w-44 shrink-0 cursor-pointer items-center justify-center rounded-xl border-border bg-card p-0 shadow-sm transition-all hover:border-primary/50 hover:shadow-md">
                {hasBrandLogo(brand.logo) ? (
                  <div className="flex h-full w-full items-center justify-center px-3 py-2">
                    <Image
                      src={brand.logo}
                      alt={`${brand.name} logo`}
                      width={240}
                      height={120}
                      className="h-14 w-auto max-w-[80%] object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <span className="line-clamp-2 px-3 text-center font-heading text-sm font-extrabold text-foreground/85 transition-colors group-hover:text-primary">
                    {brand.name}
                  </span>
                )}
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
