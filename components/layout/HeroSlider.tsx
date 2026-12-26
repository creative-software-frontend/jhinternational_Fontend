"use client"

import Image from "next/image"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { FaChevronLeft, FaChevronRight } from "react-icons/fa6"
import type { BannerItem } from "@/lib/data/types"

interface HeroSliderProps {
  slides: BannerItem[]
}

const AUTO_ADVANCE_MS = 5000

function SlideImage({
  slide,
  priority,
}: {
  slide: BannerItem
  priority: boolean
}) {
  return (
    <Image
      src={slide.photo}
      alt={slide.title}
      fill
      priority={priority}
      sizes="(max-width: 1024px) 100vw, 66vw"
      className="object-cover"
    />
  )
}

function SlideContent({
  slide,
  priority,
}: {
  slide: BannerItem
  priority: boolean
}) {
  const image = <SlideImage slide={slide} priority={priority} />

  if (!slide.href) {
    return <div className="relative block h-full w-full">{image}</div>
  }

  if (slide.isExternal) {
    return (
      <a
        href={slide.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={slide.title}
        className="relative block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
      >
        {image}
      </a>
    )
  }

  return (
    <Link
      href={slide.href}
      aria-label={slide.title}
      className="relative block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
    >
      {image}
    </Link>
  )
}

export default function HeroSlider({ slides }: HeroSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const count = slides.length
  const safeIndex = count === 0 ? 0 : Math.min(activeIndex, count - 1)

  const goTo = useCallback(
    (index: number) => {
      if (count <= 1) return
      const next = ((index % count) + count) % count
      setActiveIndex(next)
    },
    [count]
  )

  const goNext = useCallback(() => {
    goTo(safeIndex + 1)
  }, [goTo, safeIndex])

  const goPrev = useCallback(() => {
    goTo(safeIndex - 1)
  }, [goTo, safeIndex])

  useEffect(() => {
    if (count <= 1 || isPaused) return

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (((current + 1) % count) + count) % count)
    }, AUTO_ADVANCE_MS)

    return () => window.clearInterval(timer)
  }, [count, isPaused])

  const handleBlurCapture = (event: React.FocusEvent<HTMLElement>) => {
    const nextTarget = event.relatedTarget
    if (
      nextTarget instanceof Node &&
      event.currentTarget.contains(nextTarget)
    ) {
      return
    }
    setIsPaused(false)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (count <= 1) return
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      goPrev()
      return
    }
    if (event.key === "ArrowRight") {
      event.preventDefault()
      goNext()
    }
  }

  if (count === 0) return null

  const showControls = count > 1

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Promotional banners"
      tabIndex={0}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={handleBlurCapture}
      onKeyDown={handleKeyDown}
      className="relative h-full min-h-64 overflow-hidden rounded-xl border border-border/50 bg-card shadow-md outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:min-h-80 lg:min-h-100"
    >
      <div className="relative h-full min-h-64 overflow-hidden sm:min-h-80 lg:min-h-100">
        <div
          className="flex h-full transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              className="relative min-h-64 w-full shrink-0 sm:min-h-80 lg:min-h-100"
              aria-hidden={index === safeIndex ? undefined : true}
            >
              <SlideContent slide={slide} priority={index === 0} />
            </div>
          ))}
        </div>
      </div>

      {showControls ? (
        <>
          <button
            type="button"
            aria-label="Previous banner"
            onClick={goPrev}
            className="absolute top-1/2 left-3 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:left-4 sm:h-11 sm:w-11"
          >
            <FaChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={goNext}
            className="absolute top-1/2 right-3 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:right-4 sm:h-11 sm:w-11"
          >
            <FaChevronRight aria-hidden="true" />
          </button>

          <div className="absolute inset-x-0 bottom-3 z-20 flex items-center justify-center gap-2 sm:bottom-4">
            {slides.map((slide, index) => {
              const isActive = index === safeIndex
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Go to banner ${index + 1}`}
                  aria-pressed={isActive}
                  onClick={() => goTo(index)}
                  className={
                    isActive
                      ? "h-2.5 w-7 rounded-full bg-primary shadow-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      : "h-2.5 w-2.5 rounded-full bg-background/80 shadow-sm transition-all hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  }
                />
              )
            })}
          </div>
        </>
      ) : null}
    </section>
  )
}
