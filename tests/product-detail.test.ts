import { describe, expect, it } from "vitest"
import { getSubmissionErrorInfo } from "@/components/product-detail/ProductDetailView"
import { ApiError } from "@/lib/api/client"
import {
  adaptLiveFaqList,
  adaptLiveProduct,
  adaptLiveReviewsResponse,
} from "@/lib/api/adapters/product.adapter"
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

  it("keeps key_features separate from resolved specGroups", () => {
    const product = adaptLiveProduct({
      id: 20,
      name: 'HP M22f 22" FHD IPS Monitor',
      slug: "hp-m22f-22-fhd-ips-monitor",
      brand: "HP",
      category: "Monitor",
      price: 13400,
      image: "https://example.test/monitor.jpg",
      key_features: [
        { key: "Resolution:", value: "FHD (1920 x 1080)" },
        { name: "Panel", value: "IPS" },
      ],
      specifications: [
        { key: "Resolution:", value: "FHD (1920 x 1080)" },
        { key: "Display:", value: "IPS, 75Hz, 5ms" },
      ],
    })

    expect(product.keyFeatures).toEqual([
      "Resolution: FHD (1920 x 1080)",
      "Panel: IPS",
    ])
    expect(resolveProductDetails(product).specGroups).toEqual([
      {
        group: "Specifications",
        items: [
          { label: "Resolution", value: "FHD (1920 x 1080)" },
          { label: "Display", value: "IPS, 75Hz, 5ms" },
        ],
      },
    ])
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

describe("adaptLiveFaqList", () => {
  it("extracts faq items and keeps id when present", () => {
    const faqs = adaptLiveFaqList({
      data: [
        { id: 1, question: "  Q1?  ", answer: "  A1  " },
        { question: "Q2?", answer: "A2" },
      ],
    })

    expect(faqs).toEqual([
      { id: 1, question: "Q1?", answer: "A1" },
      { question: "Q2?", answer: "A2" },
    ])
  })

  it("filters malformed or empty faq items", () => {
    const faqs = adaptLiveFaqList({
      data: [
        null,
        { question: "", answer: "A" },
        { question: "Q", answer: "   " },
        { question: "Q3", answer: "A3", id: "faq-3" },
      ],
    })

    expect(faqs).toEqual([{ id: "faq-3", question: "Q3", answer: "A3" }])
  })

  it("returns empty array for unexpected payload", () => {
    expect(adaptLiveFaqList(null)).toEqual([])
    expect(adaptLiveFaqList({})).toEqual([])
  })
})

describe("adaptLiveReviewsResponse", () => {
  it("normalizes summary, breakdown (5..1), pagination and reviews", () => {
    const page = adaptLiveReviewsResponse({
      summary: {
        average: 5,
        count: 1,
        breakdown: [
          { star: 5, total: 1 },
          { star: 3, total: 0 },
        ],
      },
      data: [
        { name: "  ", rating: 5, comment: "Great", date: "2026-12-24", id: 9 },
        {
          author: "Real Name",
          rating: 4.4,
          comment: "Ok",
          created_at: "2026-12-20",
        },
      ],
      meta: { current_page: 2, last_page: 4 },
    })

    expect(page.summary).toEqual({
      average: 5,
      count: 1,
      breakdown: [
        { star: 5, total: 1 },
        { star: 4, total: 0 },
        { star: 3, total: 0 },
        { star: 2, total: 0 },
        { star: 1, total: 0 },
      ],
    })
    expect(page.currentPage).toBe(2)
    expect(page.lastPage).toBe(4)
    expect(page.reviews).toHaveLength(2)
    expect(page.reviews[0]).toMatchObject({
      id: "9",
      author: "Customer",
      rating: 5,
      comment: "Great",
      date: "2026-12-24",
    })
    expect(page.reviews[1].author).toBe("Real Name")
    expect(page.reviews[1].rating).toBe(4)
    expect(page.reviews[1].date).toBe("2026-12-20")
    expect(page.reviews[1].id).toMatch(/^review-p2-2-/)
  })

  it("handles malformed inputs safely", () => {
    const page = adaptLiveReviewsResponse({
      data: [null, { rating: "bad" }, {}],
      meta: {},
    })
    expect(page).toEqual({
      reviews: [],
      summary: undefined,
      currentPage: 1,
      lastPage: 1,
    })
  })

  it("dedupes missing ids deterministically within a page and across pages", () => {
    const page1 = adaptLiveReviewsResponse({
      data: [
        { name: "A", rating: 5, comment: "x", date: "" },
        { name: "A", rating: 4, comment: "y", date: "" },
      ],
      meta: { current_page: 1, last_page: 2 },
    })
    const page2 = adaptLiveReviewsResponse({
      data: [{ name: "A", rating: 3, comment: "z", date: "" }],
      meta: { current_page: 2, last_page: 2 },
    })

    expect(page1.reviews[0].id).not.toBe(page1.reviews[1].id)
    expect(page1.reviews[0].id).toContain("review-p1-1-")
    expect(page1.reviews[1].id).toContain("review-p1-2-")
    expect(page2.reviews[0].id).toContain("review-p2-1-")
    expect(page2.reviews[0].id).not.toBe(page1.reviews[0].id)
  })
})

describe("getSubmissionErrorInfo", () => {
  const options = { fallback: "Please try again." }

  it("shows rate-limit wait copy for 429", () => {
    expect(
      getSubmissionErrorInfo(new ApiError(429, "Too Many Requests"), options)
    ).toEqual({
      message: "Too many attempts. Please wait a moment before trying again.",
      showTrackOrderLink: false,
    })
  })

  it("never exposes raw Server Error for 5xx responses", () => {
    expect(
      getSubmissionErrorInfo(new ApiError(500, "Server Error"), options)
    ).toEqual({
      message: "Something went wrong on our side. Please try again shortly.",
      showTrackOrderLink: false,
    })
    expect(
      getSubmissionErrorInfo(new ApiError(503, "Service Unavailable"), options)
    ).toEqual({
      message: "Something went wrong on our side. Please try again shortly.",
      showTrackOrderLink: false,
    })
  })

  it("shows delivered-order guidance and track-order link for 403 review submissions", () => {
    expect(
      getSubmissionErrorInfo(new ApiError(403, "Forbidden"), {
        ...options,
        reviewSubmit: true,
      })
    ).toEqual({
      message:
        "Reviews are available once an order for this product placed with your signed-in account is marked as delivered.",
      showTrackOrderLink: true,
    })
    expect(
      getSubmissionErrorInfo(new ApiError(403, "Forbidden"), options)
    ).toEqual({
      message: "Forbidden",
      showTrackOrderLink: false,
    })
  })

  it("uses API message for other errors and falls back for blank or Server Error messages", () => {
    expect(
      getSubmissionErrorInfo(new ApiError(422, "Invalid input"), options)
    ).toEqual({
      message: "Invalid input",
      showTrackOrderLink: false,
    })
    expect(
      getSubmissionErrorInfo(new ApiError(400, "Server Error"), options)
    ).toEqual({
      message: "Please try again.",
      showTrackOrderLink: false,
    })
    expect(getSubmissionErrorInfo(new Error("Network down"), options)).toEqual({
      message: "Please try again.",
      showTrackOrderLink: false,
    })
  })
})
