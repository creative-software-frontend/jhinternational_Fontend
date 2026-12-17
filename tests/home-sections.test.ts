import { describe, expect, it } from "vitest"
import {
  buildMarqueeBrands,
  hasBrandLogo,
} from "@/components/layout/BrandsMarquee"
import { getVisibleCategories } from "@/components/layout/FeaturedCategories"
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

describe("FeaturedCategories live-data fallbacks", () => {
  it("returns no visible categories for an empty list", () => {
    expect(getVisibleCategories([])).toEqual([])
  })

  it("caps top-level categories at 14", () => {
    const all = Array.from({ length: 20 }, (_, index) =>
      makeCategory({ id: `c-${index}`, slug: `cat-${index}` })
    )

    expect(getVisibleCategories(all)).toHaveLength(14)
    expect(getVisibleCategories(all)[13].slug).toBe("cat-13")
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
