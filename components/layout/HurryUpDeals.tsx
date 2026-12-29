import Image from "next/image"
import Link from "next/link"
import { getDeals } from "@/lib/api/deal.api"
import type { DealItem } from "@/lib/data/types"

function DealCard({ deal }: { deal: DealItem }) {
  const card = (
    <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm transition-shadow hover:shadow-md">
      <Image
        src={deal.photo}
        alt={deal.title}
        fill
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
      {deal.href ? (
        <span className="absolute bottom-4 left-4 z-10 inline-flex items-center rounded-full bg-background/95 px-5 py-2 text-xs font-bold text-foreground shadow-md backdrop-blur-xs transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:bottom-6 sm:left-6 sm:px-6 sm:py-2.5 sm:text-sm">
          Shop Now
        </span>
      ) : null}
    </div>
  )

  if (!deal.href) return card

  if (deal.isExternal) {
    return (
      <a
        href={deal.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={deal.title}
        className="block w-full rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {card}
      </a>
    )
  }

  return (
    <Link
      href={deal.href}
      aria-label={deal.title}
      className="block w-full rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {card}
    </Link>
  )
}

export default async function HurryUpDeals() {
  const { left, right } = await getDeals()
  const deals = [left, right].filter((item): item is DealItem => Boolean(item))

  if (deals.length === 0) return null

  return (
    <section className="page-shell px-4 pt-12 sm:px-6">
      <div className="mb-6">
        <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
          Hurry Up Deals
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {deals.map((deal) => (
          <DealCard key={deal.id} deal={deal} />
        ))}
      </div>
    </section>
  )
}
