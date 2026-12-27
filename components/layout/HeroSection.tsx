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
      sizes="(max-width: 1024px) 100vw, 30vw"
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
    />
  )

  const content = (
    <div className="group relative aspect-[540/235] w-full overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm transition-shadow hover:shadow-md">
      {image}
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
        className="block w-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {content}
      </a>
    )
  }

  return (
    <Link
      href={banner.href}
      aria-label={banner.title}
      className="block w-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {content}
    </Link>
  )
}

function FallbackHeroSlide() {
  return (
    <div className="relative aspect-[1260/485] w-full overflow-hidden rounded-xl border border-border/50 bg-card shadow-md lg:h-full">
      <Link
        href="/latest-products"
        aria-label="Browse latest products"
        className="relative block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
      >
        <Image
          src={heroImage}
          alt="Shop products at JH International"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 70vw"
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
  const heroColumnClass = hasRightColumn ? "lg:col-span-7" : "lg:col-span-10"

  return (
    <section className="page-shell px-4 sm:px-6">
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-10">
        <div className={`min-w-0 ${heroColumnClass}`}>
          {sliders.length > 0 ? <HeroSlider slides={sliders} /> : <FallbackHeroSlide />}
        </div>

        {hasRightColumn ? (
          <div className="flex min-w-0 flex-col justify-between gap-4 lg:col-span-3">
            {rightTop ? <HeroBannerCard banner={rightTop} /> : null}
            {rightBottom ? <HeroBannerCard banner={rightBottom} /> : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}