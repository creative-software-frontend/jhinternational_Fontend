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
      sizes="(max-width: 1024px) 100vw, 70vw"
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
      className="relative aspect-[1260/485] w-full overflow-hidden rounded-xl border border-border/50 bg-card shadow-md outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-full"
    >
      <div className="relative h-full w-full overflow-hidden">
        <div
          className="flex h-full transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              className="relative h-full w-full shrink-0"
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
            className="absolute top-1/2 left-2 z-20 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-background/80 text-foreground shadow-md backdrop-blur-xs transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:left-3 sm:h-10 sm:w-10"
          >
            <FaChevronLeft aria-hidden="true" className="size-3.5 sm:size-4" />
          </button>
          <button
            type="button"
            aria-label="Next banner"
            onClick={goNext}
            className="absolute top-1/2 right-2 z-20 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-background/80 text-foreground shadow-md backdrop-blur-xs transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:right-3 sm:h-10 sm:w-10"
          >
            <FaChevronRight aria-hidden="true" className="size-3.5 sm:size-4" />
          </button>

          <div className="absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-center gap-2 sm:bottom-3.5">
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
                      ? "h-2 w-6 rounded-full bg-primary shadow-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-2.5 sm:w-7"
                      : "h-2 w-2 rounded-full bg-background/80 shadow-sm transition-all hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-2.5 sm:w-2.5"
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
