"use client"

import { useEffect, useState } from "react"
import { FaChevronUp, FaPhoneAlt, FaWhatsapp } from "react-icons/fa"
import { SITE_CONFIG } from "@/lib/config/site.config"

const SHOW_SCROLL_TOP_AT = 400

export default function FloatingActionButtons() {
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    let frameId = 0

    const updateVisibility = () => {
      frameId = 0
      setShowScrollTop(window.scrollY > SHOW_SCROLL_TOP_AT)
    }

    const handleScroll = () => {
      if (frameId === 0) {
        frameId = window.requestAnimationFrame(updateVisibility)
      }
    }

    updateVisibility()
    window.addEventListener("scroll", handleScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", handleScroll)
      if (frameId !== 0) {
        window.cancelAnimationFrame(frameId)
      }
    }
  }, [])

  const phoneNumber = SITE_CONFIG.contact.hotlineShort
  const phoneDigits = phoneNumber.replace(/\D/g, "")
  const nationalPhoneNumber = phoneDigits.replace(/^880/, "")
  const internationalPhoneNumber = `880${nationalPhoneNumber}`

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    })
  }

  return (
    <nav
      aria-label="Quick actions"
      className="fixed right-4 bottom-20 z-40 flex flex-col items-center gap-2 sm:right-4 sm:bottom-12 print:hidden"
    >
      {/* sm:bottom-44 */}
      <a
        href={`tel:+${internationalPhoneNumber}`}
        aria-label={`Call hotline ${phoneNumber}`}
        className="group relative flex size-14 min-h-14 min-w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg ring-1 shadow-black/20 ring-white/40 transition-transform duration-200 hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary active:translate-y-0"
      >
        <span className="pointer-events-none absolute right-full mr-2 rounded-sm bg-slate-900 px-2 py-1 text-sm font-medium whitespace-nowrap text-white opacity-0 shadow transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          Call Us: {phoneNumber}
        </span>
        <FaPhoneAlt className="size-5" aria-hidden="true" />
      </a>
      <a
        href={`https://wa.me/${internationalPhoneNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat with JH International on WhatsApp at ${phoneNumber}`}
        className="group relative flex size-14 min-h-14 min-w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg ring-1 shadow-black/20 ring-white/40 transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#20bd5a] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary active:translate-y-0"
      >
        <span className="pointer-events-none absolute right-full mr-2 rounded-sm bg-slate-900 px-2 py-1 text-sm font-medium whitespace-nowrap text-white opacity-0 shadow transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          Chat With Us: {phoneNumber}
        </span>
        <FaWhatsapp className="size-6" aria-hidden="true" />
      </a>
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Scroll to top"
        aria-hidden={!showScrollTop}
        tabIndex={showScrollTop ? 0 : -1}
        className={`group relative flex size-14 min-h-14 min-w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg ring-1 shadow-black/20 ring-white/40 transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-primary active:translate-y-0 ${
          showScrollTop
            ? "visible translate-y-0 opacity-100"
            : "pointer-events-none invisible translate-y-3 opacity-0"
        }`}
      >
        <span className="pointer-events-none absolute right-full mr-2 rounded-sm bg-slate-900 px-2 py-1 text-sm font-medium whitespace-nowrap text-white opacity-0 shadow transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          Back to top
        </span>
        <FaChevronUp className="size-5" aria-hidden="true" />
      </button>
    </nav>
  )
}
