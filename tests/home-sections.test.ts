import type { ReactNode } from "react"
import Image from "next/image"
import { describe, expect, it } from "vitest"
import {
  buildMarqueeBrands,
  hasBrandLogo,
} from "@/components/layout/BrandsMarquee"
import FeaturedCategories, {
  getVisibleCategories,
} from "@/components/layout/FeaturedCategories"
import type { Brand } from "@/lib/data/types"
import type { Category } from "@/lib/data/Categories.data"

function makeBrand(overrides: Partial<Brand> = {}): Brand {
  return {
    id: "1",
    name: "Brand",
    slug: "brand",
    productCount: 0,
    category: "Brand",
    ...overrides,
  }
}

function makeCategory(overrides: Partial<Category> = {}): Category {
  return { id: "c", name: "Category", slug: "category", ...overrides }
}

type PassedImageProps = {
  children?: ReactNode
  src?: string
  alt?: string
  width?: number
  height?: number
  className?: string
}

function collectRenderedImages(node: ReactNode): PassedImageProps[] {
  const images: PassedImageProps[] = []
  const visit = (current: ReactNode): void => {
    if (Array.isArray(current)) {
      for (const child of current) visit(child)
      return
    }
    if (!current || typeof current !== "object" || !("props" in current)) return
    const element = current as { type?: unknown; props?: PassedImageProps }
    const props = element.props ?? {}
    if (
      element.type === Image &&
      typeof props.src === "string" &&
      "alt" in props
    ) {
      images.push(props)
    }
    if (props.children !== undefined) visit(props.children)
  }
  visit(node)
  return images
}

describe("FeaturedCategories live-data fallbacks", () => {
  it("returns no visible categories for an empty list", () => {
    expect(getVisibleCategories([])).toEqual([])
  })

  it("caps top-level categories at 16", () => {
    const all = Array.from({ length: 20 }, (_, index) =>
      makeCategory({ id: `c-${index}`, slug: `cat-${index}` })
    )

    expect(getVisibleCategories(all)).toHaveLength(16)
    expect(getVisibleCategories(all)[15].slug).toBe("cat-15")
  })

  it("renders iconUrl before image and falls back to a React icon", () => {
    const tree = FeaturedCategories({
      categories: [
        makeCategory({
          id: "a",
          slug: "a",
          iconUrl: "https://cdn.example.test/icons/a.png",
          image: "/products/a.png",
        }),
        makeCategory({ id: "b", slug: "b", image: "/products/b.png" }),
        makeCategory({ id: "c", slug: "c" }),
      ],
    })

    expect(collectRenderedImages(tree)).toEqual([
      {
        children: undefined,
        src: "https://cdn.example.test/icons/a.png",
        alt: "Category",
        width: 56,
        height: 56,
        className: "size-14 object-contain",
      },
      {
        children: undefined,
        src: "/products/b.png",
        alt: "Category",
        width: 56,
        height: 56,
        className: "size-14 object-contain",
      },
    ])
  })
})

describe("BrandsMarquee live-data fallbacks", () => {
  it("produces no marquee items for an empty brand list", () => {
    expect(buildMarqueeBrands([])).toEqual([])
  })

  it("repeats a small brand list and duplicates it into two equal halves", () => {
    const brands = [
      makeBrand(),
      makeBrand({ id: "2", name: "Second", slug: "second" }),
    ]
    const track = buildMarqueeBrands(brands)
    const half = track.length / 2

    expect(half).toBeGreaterThanOrEqual(10)
    expect(track.length % 2).toBe(0)
    expect(track.slice(0, half)).toEqual(track.slice(half))
  })

  it("does not duplicate a large brand list beyond the two halves", () => {
    const brands = Array.from({ length: 12 }, (_, index) =>
      makeBrand({ id: `b-${index}`, slug: `brand-${index}` })
    )
    const track = buildMarqueeBrands(brands)

    expect(track).toHaveLength(24)
  })

  it("treats missing, empty and whitespace-only logos as absent", () => {
    expect(hasBrandLogo(undefined)).toBe(false)
    expect(hasBrandLogo("")).toBe(false)
    expect(hasBrandLogo("   ")).toBe(false)
    expect(hasBrandLogo("https://cdn.test/logo.png")).toBe(true)
  })
})
