"use client"

import { usePathname } from "next/navigation"
import Header from "./layout/Header"
import Footer from "./layout/Footer"
import MockModeBanner from "./MockModeBanner"

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode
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
      <Header />
      <MockModeBanner />
      <main className="min-h-screen pt-48">{children}</main>
      <Footer />
    </>
  )
}
