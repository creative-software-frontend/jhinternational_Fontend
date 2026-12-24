import type { IconType } from "react-icons"
import {
  FaBolt,
  FaCamera,
  FaDesktop,
  FaGamepad,
  FaHdd,
  FaHeadphones,
  FaKeyboard,
  FaLaptop,
  FaMemory,
  FaMicrochip,
  FaMobileAlt,
  FaNetworkWired,
  FaPrint,
  FaServer,
  FaTag,
  FaTv,
  FaWifi,
} from "react-icons/fa"
import type { Category } from "@/lib/data/Categories.data"

export interface LiveCategoryDto {
  id: number | string
  name: string
  slug: string
  parent_id?: number | string | null
  icon?: string | null
  display_image?: string | null
  is_featured?: boolean
  image?: string | null
  cover_image?: string | null
  meta_title?: string | null
  meta_description?: string | null
  sort_order?: number | null
  children?: LiveCategoryDto[]
  product_count?: number | null
  products_count?: number | null
}

export interface LiveMegamenuBrandDto {
  name: string
  slug: string
  count?: number | null
}

export interface LiveMegamenuNodeDto {
  name?: string | null
  slug?: string | null
  children?: LiveMegamenuNodeDto[]
  brands?: LiveMegamenuBrandDto[]
}

const ICON_BY_SLUG: Record<string, IconType> = {
  laptops: FaLaptop,
  laptop: FaLaptop,
  desktops: FaDesktop,
  desktop: FaDesktop,
  "computer-components": FaMicrochip,
  components: FaMicrochip,
  processors: FaMicrochip,
  processor: FaMicrochip,
  motherboard: FaMicrochip,
  motherboards: FaMicrochip,
  "graphics-cards": FaGamepad,
  ram: FaMemory,
  "power-supply": FaBolt,
  "power-supplies": FaBolt,
  "cpu-cooler": FaServer,
  "cpu-coolers": FaServer,
  "pc-case": FaDesktop,
  cases: FaDesktop,
  ssd: FaHdd,
  "storage-devices": FaHdd,
  monitors: FaTv,
  monitor: FaTv,
  accessories: FaKeyboard,
  keyboards: FaKeyboard,
  keyboard: FaKeyboard,
  networking: FaNetworkWired,
  cameras: FaCamera,
  "cc-camera": FaCamera,
  "dvr-nvr": FaCamera,
  ups: FaBolt,
  "cables-connectors": FaWifi,
  gadgets: FaMobileAlt,
  "phone-tab": FaMobileAlt,
  "office-equipments": FaPrint,
  headphones: FaHeadphones,
}

function pickIcon(slug: string): IconType {
  return ICON_BY_SLUG[slug.toLowerCase()] ?? FaTag
}

function safeImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  if (!trimmed || /[\s\0-\x1f]/.test(trimmed)) return undefined
  if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) return trimmed
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed
  return undefined
}

export function adaptLiveCategory(dto: LiveCategoryDto): Category {
  const slug = String(dto.slug ?? "").trim()
  const children = Array.isArray(dto.children)
    ? dto.children.map(adaptLiveCategory)
    : undefined

  const count =
    typeof dto.products_count === "number"
      ? dto.products_count
      : typeof dto.product_count === "number"
        ? dto.product_count
        : undefined
  const image = safeImageUrl(dto.image)
  const iconUrl =
    safeImageUrl(dto.icon) ?? safeImageUrl(dto.display_image) ?? image

  return {
    id: String(dto.id),
    name: String(dto.name ?? slug),
    slug,
    icon: pickIcon(slug),
    iconUrl,
    image,
    productCount: count,
    children: children && children.length > 0 ? children : undefined,
  }
}

export function adaptLiveCategoryList(items: unknown): Category[] {
  if (!Array.isArray(items)) return []
  return items
    .filter(
      (item): item is LiveCategoryDto =>
        typeof item === "object" &&
        item !== null &&
        "slug" in item &&
        "name" in item
    )
    .map(adaptLiveCategory)
}

function cleanSlug(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/^\/+|\/+$/g, "") : ""
}

function adaptMegamenuNode(
  node: LiveMegamenuNodeDto,
  path: string[]
): Category | null {
  const slug = cleanSlug(node.slug)
  if (!slug) return null

  const nextPath = [...path, slug]
  const pathKey = nextPath.join("/")
  const name =
    typeof node.name === "string" && node.name.trim()
      ? node.name.trim()
      : slug

  const nested = Array.isArray(node.children)
    ? node.children
        .map((child) => adaptMegamenuNode(child, nextPath))
        .filter((child): child is Category => child !== null)
    : []

  const brands = Array.isArray(node.brands)
    ? node.brands
        .filter(
          (brand): brand is LiveMegamenuBrandDto =>
            typeof brand === "object" &&
            brand !== null &&
            typeof brand.name === "string" &&
            typeof brand.slug === "string" &&
            cleanSlug(brand.slug) !== ""
        )
        .map((brand): Category => {
          const brandSlug = cleanSlug(brand.slug)
          return {
            id: `brand:${pathKey}:${brandSlug}`,
            name: brand.name.trim(),
            slug: brandSlug,
            icon: pickIcon(brandSlug),
            href: `/category/${nextPath.map(encodeURIComponent).join("/")}?brand=${encodeURIComponent(brandSlug)}`,
          }
        })
    : []

  const children = [...nested, ...brands]

  return {
    id: `cat:${pathKey}`,
    name,
    slug,
    icon: pickIcon(slug),
    href: `/category/${nextPath.map(encodeURIComponent).join("/")}`,
    children: children.length > 0 ? children : undefined,
  }
}

export function adaptMegamenu(items: unknown): Category[] {
  if (!Array.isArray(items)) return []
  return items
    .filter(
      (item): item is LiveMegamenuNodeDto =>
        typeof item === "object" && item !== null && "slug" in item
    )
    .map((item) => adaptMegamenuNode(item, []))
    .filter((item): item is Category => item !== null)
}
