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
  image?: string | null
  cover_image?: string | null
  meta_title?: string | null
  meta_description?: string | null
  sort_order?: number | null
  children?: LiveCategoryDto[]
  product_count?: number | null
  products_count?: number | null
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
  return {
    id: String(dto.id),
    name: String(dto.name ?? slug),
    slug,
    icon: pickIcon(slug),
    image:
      typeof dto.image === "string" && dto.image.trim()
        ? dto.image.trim()
        : undefined,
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
