import { describe, expect, it } from "vitest"
import { adaptLiveProduct } from "@/lib/api/adapters/product.adapter"
import { resolveProductDetails } from "@/lib/utils/product-detail"
import type { Product } from "@/lib/data/types"

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 20,
    slug: "hp-m22f-22-fhd-ips-monitor",
    brand: "HP",
    title: 'HP M22f 22" FHD IPS Monitor',
    category: "Monitor",
    subcategory: "HP",
    specs: [],
    price: 13400,
    discount: 0,
    rating: 0,
    reviewsCount: 0,
    stock: "inStock",
    sections: [],
    image: "https://example.test/monitor.jpg",
    claimedPercent: 0,
    ...overrides,
  }
}

describe("resolveProductDetails (honest mode)", () => {
  it("returns no fabricated content when backend fields are missing", () => {
    const details = resolveProductDetails(makeProduct())

    expect(details.sku).toBeUndefined()
    expect(details.model).toBeUndefined()
    expect(details.warranty).toBeUndefined()
    expect(details.description).toBeUndefined()
    expect(details.measurements).toEqual({})
    expect(details.specGroups).toEqual([])
    expect(details.faqs).toEqual([])
    expect(details.reviews).toEqual([])
    expect(details.gallery).toEqual(["https://example.test/monitor.jpg"])

    const serialized = JSON.stringify(details)
    expect(serialized).not.toContain("Official Warranty")
    expect(serialized).not.toContain("JH-")
    expect(serialized).not.toContain("65W")
    expect(serialized).not.toContain("Tanvir")
    expect(serialized).not.toContain("Nusrat")
    expect(serialized).not.toContain("Sabbir")
    expect(serialized).not.toContain("Verified Purchase")
  })

  it("preserves real backend-provided fields without inventing others", () => {
    const details = resolveProductDetails(
      makeProduct({
        sku: "HP-M22F",
        model: "M22f",
        warranty: "3 Years",
        description: "Real description.",
        measurements: { dimensions: "10 x 10 x 10 cm" },
        specGroups: [
          { group: "Display", items: [{ label: "Size", value: "22 inch" }] },
        ],
        faqs: [{ question: "Q?", answer: "A." }],
        reviews: [
          {
            id: "r1",
            author: "Real User",
            rating: 5,
            date: "2026-01-01",
            comment: "Good.",
          },
        ],
      })
    )

    expect(details.sku).toBe("HP-M22F")
    expect(details.model).toBe("M22f")
    expect(details.warranty).toBe("3 Years")
    expect(details.description).toBe("Real description.")
    expect(details.measurements).toEqual({ dimensions: "10 x 10 x 10 cm" })
    expect(details.specGroups).toEqual([
      { group: "Specifications", items: [{ label: "Size", value: "22 inch" }] },
    ])
    expect(details.faqs).toHaveLength(1)
    expect(details.reviews).toHaveLength(1)
  })
})

describe("adaptLiveProduct category/spec normalization", () => {
  it("uses real category (not subcategory) and strips trailing colon from spec keys", () => {
    const product = adaptLiveProduct({
      id: 20,
      name: 'HP M22f 22" FHD IPS Monitor',
      slug: "hp-m22f-22-fhd-ips-monitor",
      category: "Monitor",
      subcategory: "HP",
      brand: "HP",
      price: 13400,
      image: "https://example.test/monitor.jpg",
      specifications: [{ key: "Resolution:", value: "FHD (1920 x 1080)" }],
    })

    expect(product.category).toBe("Monitor")
    expect(product.subcategory).toBe("HP")
    expect(product.specs).toContain("Category: Monitor")
    expect(product.specs).not.toContain("Category: HP")
    expect(product.specs.some((spec) => spec.startsWith("Subcategory:"))).toBe(
      false
    )
    expect(product.specs).toContain("Resolution: FHD (1920 x 1080)")
    expect(product.specs.some((spec) => spec.includes("Resolution::"))).toBe(
      false
    )
    expect(product.specGroups?.[0]?.items[0]).toEqual({
      label: "Resolution",
      value: "FHD (1920 x 1080)",
    })
  })

  it("omits Category line when category is missing/null", () => {
    const product = adaptLiveProduct({
      id: 1,
      name: "Unknown Thing",
      category: null,
      subcategory: "HP",
      brand: "HP",
      price: 100,
      image: "https://example.test/x.jpg",
      specifications: [],
    })

    expect(product.specs.some((spec) => spec.startsWith("Category:"))).toBe(
      false
    )
  })
})
