import type { Metadata } from "next"
import Link from "next/link"
import {
  FaArrowRight,
  FaEnvelope,
  FaHeadset,
  FaPhone,
  FaScrewdriverWrench,
} from "react-icons/fa6"
import BreadcrumbComponent from "@/components/BreadCrumb"
import ItSolutionExplorer from "@/components/it-solution/ItSolutionExplorer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { getItSolutions } from "@/lib/api/it-solution.api"
import { getCompanySettings } from "@/lib/api/settings.api"
import { SITE_CONFIG } from "@/lib/config/site.config"

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const data = await getItSolutions()
  return {
    title: data.title ?? "IT Solutions",
    description:
      data.subtitle ??
      `Professional IT servicing, networking, security, and support from ${SITE_CONFIG.name}.`,
  }
}

function HeroCta({ label, url }: { label: string; url: string }) {
  const isExternal = /^https?:\/\//i.test(url)
  const isSchemeLink = /^(tel:|mailto:)/i.test(url)

  if (isSchemeLink) {
    return (
      <Button
        asChild
        variant="outline"
        className="border-white/25 bg-white/10 text-sm font-bold text-inverse-on-surface hover:bg-white/20 hover:text-inverse-on-surface"
      >
        <a href={url}>
          <span>{label}</span>
          <FaArrowRight aria-hidden="true" />
        </a>
      </Button>
    )
  }

  if (isExternal) {
    return (
      <Button
        asChild
        variant="outline"
        className="border-white/25 bg-white/10 text-sm font-bold text-inverse-on-surface hover:bg-white/20 hover:text-inverse-on-surface"
      >
        <a href={url} target="_blank" rel="noopener noreferrer">
          <span>{label}</span>
          <FaArrowRight aria-hidden="true" />
        </a>
      </Button>
    )
  }

  return (
    <Button
      asChild
      variant="outline"
      className="border-white/25 bg-white/10 text-sm font-bold text-inverse-on-surface hover:bg-white/20 hover:text-inverse-on-surface"
    >
      <Link href={url}>
        <span>{label}</span>
        <FaArrowRight aria-hidden="true" />
      </Link>
    </Button>
  )
}

export default async function ItSolutionPage() {
  const [data, companySettings] = await Promise.all([
    getItSolutions(),
    getCompanySettings(),
  ])

  const hasServices = data.services.length > 0
  const hotlineHref = `tel:${companySettings.hotlineShort}`
  const emailHref = `mailto:${companySettings.email}`

  return (
    <div className="min-h-screen bg-background">
      <section className="page-shell px-4 sm:px-6">
        <div className="mb-6">
          <BreadcrumbComponent
            urlList={[{ name: "IT Solution", url: null, active: true }]}
          />
        </div>

        <div className="rounded-xl border border-border/40 bg-inverse-surface p-6 text-inverse-on-surface shadow-md sm:p-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-fixed px-3 py-1 text-xs font-bold tracking-wider text-on-tertiary-fixed uppercase">
              <FaScrewdriverWrench aria-hidden="true" className="size-3.5" />
              {data.eyebrow ?? "IT Solution"}
            </span>
            <h1 className="font-heading mt-4 text-2xl leading-tight font-black tracking-tight text-white sm:text-3xl lg:text-4xl">
              {data.title ?? "IT Solutions"}
            </h1>
            {data.subtitle ? (
              <p className="mt-4 max-w-2xl text-sm text-inverse-on-surface/85 sm:text-base">
                {data.subtitle}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {data.ctaLabel && data.ctaUrl ? (
                <HeroCta label={data.ctaLabel} url={data.ctaUrl} />
              ) : null}
              <Button
                asChild
                className="bg-primary text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/90"
              >
                <a href={hotlineHref}>
                  <FaPhone aria-hidden="true" className="size-4" />
                  <span>Call Hotline</span>
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell px-4 py-8 sm:px-6">
        {hasServices ? (
          <ItSolutionExplorer
            services={data.services}
            hotlineShort={companySettings.hotlineShort}
            email={companySettings.email}
          />
        ) : (
          <Card className="mx-auto max-w-2xl border-border bg-card">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span
                aria-hidden="true"
                className="flex size-12 items-center justify-center rounded-full bg-tertiary-fixed text-on-tertiary-fixed"
              >
                <FaHeadset className="size-5" />
              </span>
              <h2 className="font-heading text-xl font-bold text-foreground">
                IT solution details are currently being updated.
              </h2>
              <p className="max-w-md text-sm text-muted-foreground">
                Our technicians are ready to help with hardware repair,
                networking, data recovery, and office IT support. Reach out
                directly and we will guide you through the right service.
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="sm" className="text-xs font-semibold">
                  <Link href="/contact">
                    <span>Contact Us</span>
                    <FaArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="text-xs font-semibold"
                >
                  <a href={hotlineHref}>
                    <FaPhone aria-hidden="true" />
                    <span>Call Hotline</span>
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="page-shell px-4 pb-12 sm:px-6">
        <div className="flex flex-col gap-5 rounded-xl border border-border/40 bg-tertiary-fixed p-6 text-on-tertiary-fixed sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-black sm:text-xl">
              Need professional IT assistance?
            </h2>
            <p className="mt-1 text-sm text-on-tertiary-fixed/85">
              Talk to our support team or send us a service request.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-semibold">
              <a
                href={hotlineHref}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <FaPhone aria-hidden="true" />
                {companySettings.hotlineShort}
              </a>
              <a
                href={emailHref}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <FaEnvelope aria-hidden="true" />
                {companySettings.email}
              </a>
            </div>
          </div>
          <Button
            asChild
            className="self-start bg-primary text-sm font-bold text-primary-foreground hover:bg-primary/90 sm:self-auto"
          >
            <Link href="/contact">
              <span>Contact Us</span>
              <FaArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
