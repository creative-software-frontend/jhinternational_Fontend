import { describe, expect, it } from "vitest"
import type { Product } from "@/lib/data/types"
import { applyProductQuery } from "@/lib/utils/product-query"
import {
  buildFilterParams,
  parseFilterParams,
} from "@/lib/utils/filter-params"

type ProductSeed = Pick<Product, "id" | "title" | "price"> & Partial<Product>

function makeProduct(seed: ProductSeed): Product {
  return {
    brand: "Generic",
    category: "Components",
    specs: [],
    discount: 0,
    rating: 0,
    reviewsCount: 0,
    stock: "inStock",
    sections: [],
    image: "/images/icon.png",
    claimedPercent: 0,
    ...seed,
  }
}

const products: Product[] = [
  makeProduct({
    id: 1,
    title: "Intel Core i7 Processor",
    brand: "Intel",
    category: "Processors",
    price: 349,
    rating: 4.8,
    stock: "inStock",
    specs: ["20 cores"],
  }),
  makeProduct({
    id: 2,
    title: "ASUS ROG Laptop",
    brand: "ASUS",
    category: "Laptops",
    price: 1499,
    rating: 4.5,
    stock: "outOfStock",
    specs: ["16GB RAM"],
  }),
  makeProduct({
    id: 3,
    title: "Intel NUC Mini PC",
    brand: "Intel",
    category: "Desktops",
    price: 699,
    rating: 4.2,
    stock: "preOrder",
    specs: ["Mini PC"],
  }),
]

function ids(list: Product[]): Array<Product["id"]> {
  return list.map((product) => product.id)
}

describe("applyProductQuery", () => {
  it("filters by search query across title, brand and specs", () => {
    expect(ids(applyProductQuery(products, { q: "intel" }))).toEqual([1, 3])
    expect(ids(applyProductQuery(products, { q: "core i7" }))).toEqual([1])
    expect(ids(applyProductQuery(products, { q: "nonexistent" }))).toEqual([])
  })

  it("filters by inclusive price bounds", () => {
    expect(ids(applyProductQuery(products, { minPrice: 400, maxPrice: 800 }))).toEqual([3])
    expect(ids(applyProductQuery(products, { maxPrice: 349 }))).toEqual([1])
    expect(ids(applyProductQuery(products, { minPrice: 1500 }))).toEqual([])
  })

  it("matches normalised availability tokens and leaves unknown casing unmatched", () => {
    expect(ids(applyProductQuery(products, { availability: ["inStock"] }))).toEqual([1])
    expect(ids(applyProductQuery(products, { availability: ["in stock"] }))).toEqual([1])
    expect(ids(applyProductQuery(products, { availability: ["In stock"] }))).toEqual([1])
    expect(ids(applyProductQuery(products, { availability: ["preOrder"] }))).toEqual([3])
  })

  it("matches all availability values emitted by the live filter adapter", () => {
    const withUpcoming = [
      ...products,
      makeProduct({
        id: 4,
        title: "Upcoming Tablet",
        category: "Tablets",
        price: 299,
        stock: "upComing",
      }),
    ]

    expect(ids(applyProductQuery(products, { availability: ["outOfStock"] }))).toEqual([2])
    expect(ids(applyProductQuery(withUpcoming, { availability: ["upComing"] }))).toEqual([4])
    expect(ids(applyProductQuery(products, { availability: ["pre-order"] }))).toEqual([3])
  })

  it("filters by single and comma-separated brands", () => {
    expect(ids(applyProductQuery(products, { brand: "Intel" }))).toEqual([1, 3])
    expect(ids(applyProductQuery(products, { brand: "Intel, ASUS" }))).toEqual([1, 2, 3])
  })

  it("sorts by price and rating without mutating the input", () => {
    expect(ids(applyProductQuery(products, { sort: "price_asc" }))).toEqual([1, 3, 2])
    expect(ids(applyProductQuery(products, { sort: "price_desc" }))).toEqual([2, 3, 1])
    expect(ids(applyProductQuery(products, { sort: "rating_desc" }))).toEqual([1, 2, 3])
    expect(ids(applyProductQuery(products, {}))).toEqual([1, 2, 3])
    expect(ids(products)).toEqual([1, 2, 3])
  })
})

describe("filter-params collection handling", () => {
  it("ignores collection as a sidebar filter facet", () => {
    const parsed = parseFilterParams(
      new URLSearchParams("collection=featured&sort=price_asc")
    )
    expect(parsed.values).toEqual({})
    expect(parsed.minPrice).toBeUndefined()
    expect(parsed.maxPrice).toBeUndefined()
  })

  it("preserves collection across filter updates and resets", () => {
    const current = new URLSearchParams("collection=featured&sort=price_asc")

    const withBrand = buildFilterParams(current, {
      minPrice: undefined,
      maxPrice: undefined,
      values: { brand: ["Intel"] },
    })
    expect(new URLSearchParams(withBrand).get("collection")).toBe("featured")
    expect(new URLSearchParams(withBrand).get("brand")).toBe("Intel")
    expect(new URLSearchParams(withBrand).get("sort")).toBe("price_asc")

    const reset = buildFilterParams(new URLSearchParams(withBrand), {
      minPrice: undefined,
      maxPrice: undefined,
      values: {},
    })
    expect(new URLSearchParams(reset).get("collection")).toBe("featured")
    expect(new URLSearchParams(reset).has("brand")).toBe(false)
    expect(new URLSearchParams(reset).get("page")).toBe("1")
  })
})
