import Image from "next/image"
import Link from "next/link"
import type { BannerItem } from "@/lib/data/types"
import { getBanners } from "@/lib/api/banner.api"
import heroImage from "@/public/images/heroImage.jpg"
import HeroSlider from "./HeroSlider"

function HeroBannerCard({ banner }: { banner: BannerItem }) {
  const image = (
    <Image
      src={banner.photo}
      alt={banner.title}
      fill
      sizes="(max-width: 1024px) 100vw, 33vw"
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    />
  )

  const content = (
    <div className="group relative flex min-h-44 w-full flex-1 overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm transition-shadow hover:shadow-md sm:min-h-52">
      <div className="relative h-full min-h-44 w-full sm:min-h-52">{image}</div>
    </div>
  )

  if (!banner.href) return content

  if (banner.isExternal) {
    return (
      <a
        href={banner.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={banner.title}
        className="flex flex-1 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {content}
      </a>
    )
  }

  return (
    <Link
      href={banner.href}
      aria-label={banner.title}
      className="flex flex-1 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {content}
    </Link>
  )
}

function FallbackHeroSlide() {
  return (
    <div className="relative min-h-64 overflow-hidden rounded-xl border border-border/50 bg-card shadow-md sm:min-h-80 lg:min-h-100">
      <Link
        href="/latest-products"
        aria-label="Browse latest products"
        className="relative block h-full min-h-64 w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary sm:min-h-80 lg:min-h-100"
      >
        <Image
          src={heroImage}
          alt="Shop products at JH International"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 66vw"
          className="object-cover"
        />
      </Link>
    </div>
  )
}

export default async function HeroSection() {
  const banners = await getBanners()
  const { sliders, rightTop, rightBottom } = banners
  const hasRightColumn = Boolean(rightTop || rightBottom)
  const heroColumnClass = hasRightColumn ? "lg:col-span-8" : "lg:col-span-12"

  return (
    <section className="page-shell px-4 sm:px-6">
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <div className={`min-w-0 ${heroColumnClass}`}>
          {sliders.length > 0 ? (
            <HeroSlider slides={sliders} />
          ) : (
            <FallbackHeroSlide />
          )}
        </div>

        {hasRightColumn ? (
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-4">
            {rightTop ? <HeroBannerCard banner={rightTop} /> : null}
            {rightBottom ? <HeroBannerCard banner={rightBottom} /> : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
