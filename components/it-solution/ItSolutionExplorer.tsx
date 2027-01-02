"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  FaArrowRight,
  FaBolt,
  FaCircleCheck,
  FaCircleInfo,
  FaChevronDown,
  FaChevronLeft,
  FaChevronRight,
  FaCopy,
  FaDatabase,
  FaEnvelope,
  FaLaptop,
  FaMagnifyingGlass,
  FaNetworkWired,
  FaPhone,
  FaPrint,
  FaScrewdriverWrench,
  FaShieldHalved,
  FaVideo,
  FaXmark,
} from "react-icons/fa6"
import type { IconType } from "react-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type {
  ItSolutionIconKey,
  ResolvedItSolutionService,
} from "@/lib/api/it-solution.api"

interface ItSolutionExplorerProps {
  services: ResolvedItSolutionService[]
  hotlineShort: string
  email: string
}

const ICONS: Record<ItSolutionIconKey, IconType> = {
  laptop: FaLaptop,
  network: FaNetworkWired,
  database: FaDatabase,
  video: FaVideo,
  phone: FaPhone,
  printer: FaPrint,
  copy: FaCopy,
  zap: FaBolt,
  shield: FaShieldHalved,
  wrench: FaScrewdriverWrench,
}

const ALL_CATEGORY = "all"

function countLabel(count: number): string {
  if (count === 0) return "Custom"
  return `${count} ${count === 1 ? "item" : "items"}`
}

function matchesService(
  service: ResolvedItSolutionService,
  normalizedQuery: string
): boolean {
  if (!normalizedQuery) return true
  return (
    service.title.toLowerCase().includes(normalizedQuery) ||
    (service.summary !== null &&
      service.summary.toLowerCase().includes(normalizedQuery)) ||
    service.items.some((item) => item.toLowerCase().includes(normalizedQuery))
  )
}

function readHashSlug(): string | null {
  if (typeof window === "undefined") return null
  const raw = window.location.hash.replace(/^#/, "")
  if (!raw) return null
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export default function ItSolutionExplorer({
  services,
  hotlineShort,
  email,
}: ItSolutionExplorerProps) {
  const [query, setQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY)
  const [selectedSlug, setSelectedSlug] = useState(services[0]?.slug ?? "")
  const [expandedSlugs, setExpandedSlugs] = useState<Set<string>>(
    () => new Set(services[0] ? [services[0].slug] : [])
  )
  const categoryScrollRef = useRef<HTMLDivElement>(null)
  const [canScrollCategoriesLeft, setCanScrollCategoriesLeft] = useState(false)
  const [canScrollCategoriesRight, setCanScrollCategoriesRight] =
    useState(false)

  useEffect(() => {
    const scrollElement = categoryScrollRef.current
    if (!scrollElement) return

    const updateScrollButtons = () => {
      const maxScrollLeft =
        scrollElement.scrollWidth - scrollElement.clientWidth
      setCanScrollCategoriesLeft(scrollElement.scrollLeft > 2)
      setCanScrollCategoriesRight(
        maxScrollLeft > 2 && scrollElement.scrollLeft < maxScrollLeft - 2
      )
    }

    updateScrollButtons()
    scrollElement.addEventListener("scroll", updateScrollButtons, {
      passive: true,
    })

    const resizeObserver = new ResizeObserver(updateScrollButtons)
    resizeObserver.observe(scrollElement)

    return () => {
      scrollElement.removeEventListener("scroll", updateScrollButtons)
      resizeObserver.disconnect()
    }
  }, [services.length])

  const scrollCategories = (direction: -1 | 1) => {
    categoryScrollRef.current?.scrollBy({
      left: direction * 240,
      behavior: "smooth",
    })
  }

  const normalizedQuery = query.trim().toLowerCase()

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      if (
        selectedCategory !== ALL_CATEGORY &&
        service.slug !== selectedCategory
      ) {
        return false
      }
      return matchesService(service, normalizedQuery)
    })
  }, [services, selectedCategory, normalizedQuery])

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery)
    const nextNormalized = nextQuery.trim().toLowerCase()
    if (!nextNormalized) return

    // Auto-expand matching cards so search hits are immediately visible.
    const matchingSlugs = services
      .filter((service) => matchesService(service, nextNormalized))
      .map((service) => service.slug)
    setExpandedSlugs((previous) => {
      const next = new Set(previous)
      for (const slug of matchingSlugs) next.add(slug)
      return next
    })
  }

  // Deep links from the footer / external anchors (#service-slug).
  useEffect(() => {
    const syncFromHash = () => {
      const slug = readHashSlug()
      if (!slug) return
      const matched = services.find((service) => service.slug === slug)
      if (!matched) return

      setQuery("")
      setSelectedCategory(ALL_CATEGORY)
      setSelectedSlug(matched.slug)
      setExpandedSlugs((previous) => new Set(previous).add(matched.slug))
      requestAnimationFrame(() => {
        document
          .getElementById(matched.slug)
          ?.scrollIntoView({ behavior: "smooth", block: "start" })
      })
    }

    syncFromHash()
    window.addEventListener("hashchange", syncFromHash)
    return () => window.removeEventListener("hashchange", syncFromHash)
  }, [services])

  const allVisibleExpanded =
    filteredServices.length > 0 &&
    filteredServices.every((service) => expandedSlugs.has(service.slug))

  const toggleExpanded = (slug: string) => {
    setSelectedSlug(slug)
    setExpandedSlugs((previous) => {
      const next = new Set(previous)
      if (next.has(slug)) {
        next.delete(slug)
      } else {
        next.add(slug)
      }
      return next
    })
  }

  const toggleAll = () => {
    setExpandedSlugs(
      allVisibleExpanded
        ? new Set<string>()
        : new Set(filteredServices.map((service) => service.slug))
    )
  }

  const resetFilters = () => {
    setQuery("")
    setSelectedCategory(ALL_CATEGORY)
    setSelectedSlug(services[0]?.slug ?? "")
  }

  const jumpToService = (service: ResolvedItSolutionService) => {
    setQuery("")
    setSelectedCategory(ALL_CATEGORY)
    setSelectedSlug(service.slug)
    setExpandedSlugs((previous) => new Set(previous).add(service.slug))
    requestAnimationFrame(() => {
      document
        .getElementById(service.slug)
        ?.scrollIntoView({ behavior: "smooth", block: "start" })
    })
  }

  return (
    <section
      aria-labelledby="it-solution-explorer-heading"
      className="space-y-6"
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2
              id="it-solution-explorer-heading"
              className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Our IT Service Areas
            </h2>
            <p
              aria-live="polite"
              className="mt-1 text-xs text-muted-foreground"
            >
              Showing {filteredServices.length} of {services.length} services
              {normalizedQuery ? ` for "${query.trim()}"` : ""}
            </p>
          </div>
          {filteredServices.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleAll}
              className="self-start text-xs font-semibold sm:self-auto"
            >
              {allVisibleExpanded ? "Collapse All" : "Expand All"}
            </Button>
          ) : null}
        </div>

        <div role="search" className="min-w-0">
          <label htmlFor="it-solution-search" className="sr-only">
            Search IT services
          </label>
          <div className="relative min-w-0">
            <FaMagnifyingGlass
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="it-solution-search"
              type="search"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="Search services, issues, or solutions..."
              className="h-10 rounded-xl border-border bg-card pr-10 pl-10 text-sm shadow-xs [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <FaXmark aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="relative min-w-0">
          {canScrollCategoriesLeft ? (
            <div className="absolute inset-y-0 left-0 z-20 flex items-center bg-gradient-to-r from-background via-background/90 to-transparent pr-5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => scrollCategories(-1)}
                aria-label="Scroll service categories left"
                className="size-8 rounded-full border-border/80 bg-card shadow-sm hover:bg-primary hover:text-primary-foreground"
              >
                <FaChevronLeft aria-hidden="true" className="size-3" />
              </Button>
            </div>
          ) : null}

          <div
            ref={categoryScrollRef}
            role="group"
            aria-label="Filter services by category"
            className="flex snap-x snap-mandatory [scrollbar-width:none] gap-2 overflow-x-auto scroll-smooth [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === ALL_CATEGORY}
              onClick={() => setSelectedCategory(ALL_CATEGORY)}
              className={`shrink-0 cursor-pointer snap-start rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap shadow-sm transition-all hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                selectedCategory === ALL_CATEGORY
                  ? "border-primary bg-primary text-primary-foreground shadow-primary/20"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-muted hover:text-foreground"
              }`}
            >
              All Services
            </button>
            {services.map((service) => {
              const isActive = selectedCategory === service.slug
              return (
                <button
                  key={service.slug}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setSelectedCategory(service.slug)
                    setSelectedSlug(service.slug)
                    setExpandedSlugs((previous) =>
                      new Set(previous).add(service.slug)
                    )
                  }}
                  className={`shrink-0 cursor-pointer snap-start rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap shadow-sm transition-all hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    isActive
                      ? "border-primary bg-primary text-primary-foreground shadow-primary/20"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {service.title}
                </button>
              )
            })}
          </div>

          {canScrollCategoriesRight ? (
            <div className="absolute inset-y-0 right-0 z-20 flex items-center bg-gradient-to-l from-background via-background/90 to-transparent pl-5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => scrollCategories(1)}
                aria-label="Scroll service categories right"
                className="size-8 rounded-full border-border/80 bg-card shadow-sm hover:bg-primary hover:text-primary-foreground"
              >
                <FaChevronRight aria-hidden="true" className="size-3" />
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside
          aria-label="Service index"
          className="order-2 min-w-0 lg:order-1 lg:col-span-4"
        >
          <div className="lg:sticky lg:top-44">
            <Card className="border-border bg-card py-0">
              <div className="border-b border-border px-4 py-3 sm:px-5">
                <h3 className="font-heading flex items-center gap-2 text-sm font-bold text-foreground">
                  <FaScrewdriverWrench
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  Service Index
                </h3>
              </div>
              <nav aria-label="IT service categories" className="p-2">
                <ul className="space-y-1">
                  {services.map((service) => {
                    const Icon = ICONS[service.icon]
                    const isSelected = selectedSlug === service.slug
                    return (
                      <li key={service.slug}>
                        <button
                          type="button"
                          onClick={() => jumpToService(service)}
                          aria-current={isSelected ? "true" : undefined}
                          className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                            isSelected
                              ? "bg-primary text-primary-foreground"
                              : "text-foreground hover:bg-muted"
                          }`}
                        >
                          <Icon
                            aria-hidden="true"
                            className="size-4 shrink-0"
                          />
                          <span className="min-w-0 flex-1 truncate text-xs font-semibold sm:text-sm">
                            {service.title}
                          </span>
                          <Badge
                            variant={isSelected ? "secondary" : "outline"}
                            className={
                              isSelected
                                ? "border-transparent bg-white/20 text-inverse-on-surface"
                                : "text-[10px]"
                            }
                          >
                            {countLabel(service.items.length)}
                          </Badge>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </nav>
            </Card>
          </div>
        </aside>

        <div className="order-1 min-w-0 space-y-4 lg:order-2 lg:col-span-8">
          {filteredServices.length === 0 ? (
            <Card className="border-border bg-surface-container py-0">
              <CardContent className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                <span
                  aria-hidden="true"
                  className="flex size-12 items-center justify-center rounded-full bg-tertiary-fixed text-on-tertiary-fixed"
                >
                  <FaMagnifyingGlass className="size-5" />
                </span>
                <h3 className="font-heading text-lg font-bold text-foreground">
                  No matching services
                </h3>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Try another keyword or reset the filters to browse all IT
                  service areas.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={resetFilters}
                  className="mt-1 text-xs font-semibold"
                >
                  Reset Filters
                </Button>
              </CardContent>
            </Card>
          ) : (
            filteredServices.map((service) => {
              const Icon = ICONS[service.icon]
              const isExpanded = expandedSlugs.has(service.slug)
              const matchingItemCount = normalizedQuery
                ? service.items.filter((item) =>
                    item.toLowerCase().includes(normalizedQuery)
                  ).length
                : 0
              const panelId = `it-solution-panel-${service.slug}`
              const triggerId = `it-solution-trigger-${service.slug}`

              return (
                <Card
                  key={service.slug}
                  id={service.slug}
                  className={`scroll-mt-44 border-border bg-card py-0 transition-colors ${
                    isExpanded ? "border-primary/40 ring-1 ring-primary/20" : ""
                  }`}
                >
                  <button
                    type="button"
                    id={triggerId}
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    onClick={() => toggleExpanded(service.slug)}
                    className="flex w-full cursor-pointer items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-6 sm:py-5"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tertiary-fixed text-on-tertiary-fixed"
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="font-heading block text-base font-bold text-foreground sm:text-lg">
                        {service.title}
                      </span>
                      {service.summary ? (
                        <span className="mt-0.5 block text-xs text-muted-foreground sm:text-sm">
                          {service.summary}
                        </span>
                      ) : null}
                      {normalizedQuery && matchingItemCount > 0 ? (
                        <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                          <FaMagnifyingGlass
                            aria-hidden="true"
                            className="size-3"
                          />
                          {matchingItemCount} matching{" "}
                          {matchingItemCount === 1 ? "item" : "items"}
                        </span>
                      ) : null}
                    </span>
                    <Badge
                      variant="outline"
                      className="hidden text-[10px] sm:inline-flex"
                    >
                      {countLabel(service.items.length)}
                    </Badge>
                    <FaChevronDown
                      aria-hidden="true"
                      className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!isExpanded}
                    inert={!isExpanded}
                    className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${
                      isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <CardContent className="space-y-4 border-t border-border pt-4 pb-5">
                        {service.items.length > 0 ? (
                          <ul className="space-y-2">
                            {service.items.map((item, index) => (
                              <li
                                key={`${service.slug}-${index}`}
                                className="flex items-start gap-3 rounded-lg bg-surface-container/70 px-3 py-2.5 text-sm text-foreground"
                              >
                                <FaCircleCheck
                                  aria-hidden="true"
                                  className="mt-0.5 size-4 shrink-0 text-primary"
                                />
                                <span className="min-w-0 flex-1">{item}</span>
                                <span
                                  aria-hidden="true"
                                  className="text-[11px] font-semibold text-muted-foreground/70"
                                >
                                  {String(index + 1).padStart(2, "0")}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/60 px-3 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                            <span className="flex items-start gap-2">
                              <FaCircleInfo
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-primary"
                              />
                              Contact our team for detailed scope and custom
                              support options.
                            </span>
                            <a
                              href={`mailto:${email}?subject=${encodeURIComponent(`${service.title} Inquiry`)}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                            >
                              <FaEnvelope
                                aria-hidden="true"
                                className="size-3.5"
                              />
                              Email us
                            </a>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                          <Button
                            asChild
                            size="sm"
                            className="text-xs font-semibold"
                          >
                            <Link
                              href={`/contact?service=${encodeURIComponent(service.title)}`}
                            >
                              Request This Service
                              <FaArrowRight
                                aria-hidden="true"
                                className="size-3.5"
                              />
                            </Link>
                          </Button>
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="text-xs font-semibold"
                          >
                            <a
                              href={`tel:${hotlineShort}`}
                              aria-label={`Call hotline ${hotlineShort} about ${service.title}`}
                            >
                              <FaPhone
                                aria-hidden="true"
                                className="size-3.5"
                              />
                              Call Hotline
                            </a>
                          </Button>
                        </div>
                      </CardContent>
                    </div>
                  </div>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </section>
  )
}
