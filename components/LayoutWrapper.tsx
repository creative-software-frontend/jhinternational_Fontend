"use client"

import { usePathname } from "next/navigation"
import type { Category } from "@/lib/data/Categories.data"
import Header from "./layout/Header"
import Footer from "./layout/Footer"
import MockModeBanner from "./MockModeBanner"

export default function LayoutWrapper({
  children,
  categories,
}: {
  children: React.ReactNode
  categories?: Category[]
}) {
  const pathname = usePathname()

  const isPrintPage =
    pathname.startsWith("/pc-builder/print") ||
    pathname.startsWith("/cc-builder/print")

  if (isPrintPage) {
    return <main className="min-h-screen bg-background">{children}</main>
  }

  return (
    <>
      <Header categories={categories} />
      <MockModeBanner />
      <main className="min-h-screen pt-48">{children}</main>
      <Footer />
    </>
  )
}
