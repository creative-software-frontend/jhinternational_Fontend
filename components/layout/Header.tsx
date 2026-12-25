"use client"

import { SITE_CONFIG } from "@/lib/config/site.config"
import Link from "next/link"
import {
  FaBangladeshiTakaSign,
  FaClock,
  FaPhone,
  FaStore,
  FaTruck,
  FaMagnifyingGlass,
  FaScrewdriverWrench,
  FaUser,
  FaChevronDown,
  FaDesktop,
  FaVideo,
  FaHeart,
  FaRightFromBracket,
  FaLaptop,
} from "react-icons/fa6"

import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Separator } from "../ui/separator"
import { Avatar, AvatarFallback } from "../ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu"
import CategoriesSidebar from "./CategoriesSidebar"
import Image from "next/image"
import LogoImage from "@/public/images/logo.png"
import { useAuth } from "@/context/AuthContext"
import { logout as logoutSession } from "@/lib/api/auth.api"
import type { Category } from "@/lib/data/Categories.data"
import type { ResolvedCompanySettings } from "@/lib/api/settings.api"
import { FaGift } from "react-icons/fa"

// const trendingKeywords: string[] = [
//   "RTX 4080 Super",
//   "MacBook Pro M3",
//   "240Hz OLED Display",
//   "64GB DDR5",
// ]

export default function Header({
  categories,
  companySettings,
}: {
  categories?: Category[]
  companySettings: ResolvedCompanySettings
}) {
  const { user, openLoginModal, logout } = useAuth()

  const primaryPhone =
    companySettings.phones[0] ?? SITE_CONFIG.contact.hotlineShort
  const secondaryPhone = companySettings.phones[1]

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"

  const handleLogout = () => {
    void logoutSession()
      .catch(() => undefined)
      .finally(logout)
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-inverse-surface border-b-card bg-black shadow-xs backdrop-blur-md">
      {/* 1. Utility Bar */}
      {/* bg-inverse-surface */}
      <div className="page-shell text-inverse-on-surface">
        <div className="mx-auto flex h-9 items-center justify-between gap-2 px-4 text-xs font-medium sm:gap-4 sm:px-6">
          <div className="flex items-center gap-6">
            <a
              href={`tel:${companySettings.hotlineShort}`}
              className="flex items-center gap-1.5 transition-opacity hover:opacity-80"
              aria-label={`Call hotline ${companySettings.hotlineShort}`}
            >
              <FaPhone className="size-4" />
              <span>Hotline:</span>
              <strong>{primaryPhone}</strong>
              {secondaryPhone && (
                <span className="hidden sm:inline">/ {secondaryPhone}</span>
              )}
            </a>

            <span className="hidden items-center gap-1.5 opacity-75 md:flex">
              <FaClock className="size-4" />
              {companySettings.officeHours}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/stores"
              className="hidden items-center gap-1 transition-opacity hover:opacity-80 min-[360px]:flex"
            >
              <FaStore className="size-4" />
              Store Locator
            </Link>

            <Separator
              orientation="vertical"
              className="hidden h-4 bg-inverse-on-surface/30 min-[390px]:flex"
            />

            <Link
              href="/track-order"
              className="flex items-center gap-1 transition-opacity hover:opacity-80"
            >
              <FaTruck className="size-4" />
              Track Order
            </Link>

            <Separator
              orientation="vertical"
              className="hidden h-4 bg-inverse-on-surface/30 sm:flex"
            />

            <span className="hidden items-center gap-1 sm:flex">
              <FaBangladeshiTakaSign className="size-4" />
              {SITE_CONFIG.currency.code} ({SITE_CONFIG.currency.symbol}) /{" "}
              {SITE_CONFIG.currency.locale}
            </span>
          </div>
        </div>
      </div>
      {/* 2. Brand, Search and Actions */}
      <div className="page-shell border-b border-inverse-surface/80 text-inverse-on-surface">
        <div className="mx-auto flex h-20 items-center justify-between gap-4 px-4 sm:px-6 lg:gap-6">
          {/* Brand */}
          <Link
            href="/"
            // className="flex shrink-0 flex-col rounded-lg bg-card px-3 py-1.5"
            aria-label={`${SITE_CONFIG.name} home`}
          >
            {/* logo */}
            <Image
              className="h-10 w-auto sm:h-15"
              src={LogoImage}
              alt="Logo"
              width={300}
              height={300}
            />
          </Link>

          <div className="flex flex-1 items-center justify-end gap-4 lg:justify-between lg:gap-6">
            {/* Search */}
            <div className="hidden max-w-2xl flex-1 flex-col gap-1 lg:flex">
              <form
                action="/search"
                method="GET"
                role="search"
                className="flex h-11 items-stretch rounded-lg bg-transparent transition-colors focus-within:ring-2 focus-within:ring-primary/50"
              >
                <label htmlFor="desktop-search" className="sr-only">
                  Search products
                </label>

                <div className="flex flex-1 items-center rounded-l-lg bg-background pl-3">
                  <FaMagnifyingGlass className="mr-2 size-4 shrink-0 text-muted-foreground" />

                  <Input
                    id="desktop-search"
                    name="q"
                    type="search"
                    placeholder="Search components, laptops, displays..."
                    className="h-full flex-1 border-0 bg-transparent px-0 pr-3 text-sm text-foreground shadow-none outline-0 focus-visible:ring-0"
                  />
                </div>

                <Button
                  type="submit"
                  className="-ml-px h-full w-12 shrink-0 rounded-l-none rounded-r-lg border-0 p-0"
                  aria-label="Search products"
                >
                  <FaMagnifyingGlass className="size-4" />
                </Button>
              </form>

              {/* Trending Keywords */}
              {/* <div className="flex items-center gap-2 overflow-hidden text-xs whitespace-nowrap">
        <span className="shrink-0 text-sm font-bold text-muted-foreground uppercase">
          Trending:
        </span>

        {trendingKeywords.map((keyword) => (
          <Link
            key={keyword}
            href={`/search?q=${encodeURIComponent(keyword)}`}
            className="rounded bg-surface-container px-1.5 py-0.5 font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            {keyword}
          </Link>
        ))}
      </div> */}
            </div>

            {/* Header Actions */}
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {/* Mobile Search */}
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Search"
              >
                <Link href="/search">
                  <FaMagnifyingGlass className="size-5" />
                </Link>
              </Button>

              {/* offers */}
              <Button
                asChild
                className="offers-shine hidden h-10 rounded-full px-4 text-sm font-medium text-white transition-transform duration-200 hover:scale-[1.02] sm:inline-flex"
              >
                <Link href="/flash-deals">
                  <FaGift className="size-4" />
                  Offers
                </Link>
              </Button>
              <Button
                asChild
                className="hidden h-10 rounded-full border border-primary/30 bg-primary px-4 text-sm font-medium text-white transition-colors sm:inline-flex"
              >
                <Link href="/flash-deals">
                  <FaLaptop className="size-4" />
                  IT Solution
                </Link>
              </Button>

              {/* PC Builder */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="hidden h-10 rounded-full border-primary/30 bg-primary px-4 text-sm font-medium text-white sm:inline-flex">
                    <FaScrewdriverWrench className="size-4" />
                    System Builder
                    <FaChevronDown className="ml-1 size-3" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={8}
                  className="w-(--radix-dropdown-menu-trigger-width) min-w-0 rounded-md"
                >
                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-3 px-2.5 py-1.5"
                  >
                    <Link href="/pc-builder">
                      <FaDesktop className="size-5" />
                      <span className="text-xs font-semibold">PC BUILDER</span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    asChild
                    className="cursor-pointer gap-3 px-2.5 py-1.5"
                  >
                    <Link href="/cc-builder">
                      <FaVideo className="size-5" />
                      <span className="text-xs font-semibold">CC BUILDER</span>
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Compare */}
              {/* <Button asChild variant="ghost" size="icon" className="relative">
        <Link href="/compare" aria-label="Compare products">
          <FaArrowRightArrowLeft className="size-5" />
          {compareItemsCount > 0 && (
            <Badge className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full p-0 text-xs">
              {compareItemsCount}
            </Badge>
          )}
        </Link>
      </Button> */}

              {/* favorite list */}
              {/* <Button asChild variant="ghost" size="icon" className="relative">
        <Link href="/favorites" aria-label="favorites">
          <FaRegHeart className="size-5" />
          {favoriteItemCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full p-0 text-xs"
            >
              {favoriteItemCount}
            </Badge>
          )}
        </Link>
      </Button> */}

              {/* Cart */}
              {/* <HeaderCartButton /> */}

              {/* User */}
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="hidden size-10 rounded-full sm:flex"
                      aria-label="Account menu"
                    >
                      <Avatar className="size-10">
                        <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    sideOffset={8}
                    className="w-56"
                  >
                    <div className="px-2.5 py-2">
                      <p className="truncate text-xs font-bold text-foreground">
                        {user.name.trim() || "Account"}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {user.identifier}
                      </p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer gap-2 px-2.5 py-1.5"
                    >
                      <Link href="/favorites">
                        <FaHeart className="size-4" />
                        <span className="text-xs font-semibold">
                          My Favorites
                        </span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer gap-2 px-2.5 py-1.5"
                    >
                      <Link href="/track-order">
                        <FaTruck className="size-4" />
                        <span className="text-xs font-semibold">
                          Track Order
                        </span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={handleLogout}
                      className="cursor-pointer gap-2 px-2.5 py-1.5 text-destructive focus:text-destructive"
                    >
                      <FaRightFromBracket className="size-4" />
                      <span className="text-xs font-semibold">Logout</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  onClick={() => openLoginModal("login")}
                  className="hidden h-10 rounded-full border border-primary/30 bg-primary px-4 text-sm font-medium text-white transition-colors sm:inline-flex"
                  aria-label="Login or register"
                >
                  Account
                  {/* <Avatar className="size-10">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      <FaUser className="size-4" />
                    </AvatarFallback>
                  </Avatar> */}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* 3. Categories and Navigation */}
      <div className="relative border-b bg-card shadow-xs">
        <div className="page-shell mx-auto flex items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center">
            {/* Categories Navigation Bar (Desktop & Mobile) */}
            <CategoriesSidebar categories={categories} />
          </div>
        </div>
      </div>
    </header>
  )
}
