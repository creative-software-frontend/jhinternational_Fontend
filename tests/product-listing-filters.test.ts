import { describe, expect, it } from "vitest"
import {
  applyFilterAction,
  buildOptimisticFilterQuery,
} from "@/components/ProductListing"
import { parseFilterParams } from "@/lib/utils/filter-params"

describe("optimistic filter actions", () => {
  it("toggles a brand case-insensitively without duplicating values", () => {
    const initial = parseFilterParams(new URLSearchParams("brand=apex"))

    const removed = applyFilterAction(initial, {
      type: "toggle",
      groupKey: "brand",
      value: "Apex",
    })
    expect(removed.values.brand).toBeUndefined()

    const added = applyFilterAction(initial, {
      type: "toggle",
      groupKey: "availability",
      value: "in_stock",
    })
    expect(added.values.availability).toEqual(["in_stock"])
    expect(added.values.brand).toEqual(["apex"])
  })

  it("preserves both selections for rapid sequential multi-brand toggles", () => {
    let query = ""
    query = buildOptimisticFilterQuery(query, {
      type: "toggle",
      groupKey: "brand",
      value: "Apple",
    })
    expect(query).toContain("brand=Apple")

    query = buildOptimisticFilterQuery(query, {
      type: "toggle",
      groupKey: "brand",
      value: "ASUS",
    })
    expect(parseFilterParams(new URLSearchParams(query)).values.brand).toEqual([
      "Apple",
      "ASUS",
    ])

    // Toggling the same option twice quickly reverts it cleanly.
    let doubleClickQuery = buildOptimisticFilterQuery("", {
      type: "toggle",
      groupKey: "brand",
      value: "Apple",
    })
    doubleClickQuery = buildOptimisticFilterQuery(doubleClickQuery, {
      type: "toggle",
      groupKey: "brand",
      value: "apple",
    })
    expect(doubleClickQuery).toBe("page=1")
    expect(
      parseFilterParams(new URLSearchParams(doubleClickQuery)).values.brand
    ).toBeUndefined()
  })

  it("clears price bounds and all facet values on reset while keeping reserved params", () => {
    const query = buildOptimisticFilterQuery(
      "q=laptop&sort=price_asc&limit=24&page=3&min_price=500&max_price=2000&brand=Apple,ASUS&availability=in_stock&screen_size=15-16",
      { type: "reset" }
    )
    expect(query).toBe("sort=price_asc&limit=24&q=laptop&page=1")

    const afterReset = parseFilterParams(new URLSearchParams(query))
    expect(afterReset.minPrice).toBeUndefined()
    expect(afterReset.maxPrice).toBeUndefined()
    expect(afterReset.values).toEqual({})
  })

  it("composes queued optimistic toggles without duplicating when an earlier transition commits", () => {
    const base = parseFilterParams(new URLSearchParams(""))
    const first = applyFilterAction(base, {
      type: "toggle",
      groupKey: "brand",
      value: "Apple",
    })
    const second = applyFilterAction(first, {
      type: "toggle",
      groupKey: "brand",
      value: "ASUS",
    })
    expect(second.values.brand).toEqual(["Apple", "ASUS"])

    // First transition commits with ?brand=Apple while the second is still pending.
    const committedFirst = parseFilterParams(
      new URLSearchParams("brand=Apple")
    )
    const replayedSecond = applyFilterAction(committedFirst, {
      type: "toggle",
      groupKey: "brand",
      value: "ASUS",
    })
    expect(replayedSecond.values.brand).toEqual(["Apple", "ASUS"])
  })

  it("updates price bounds optimistically", () => {
    const query = buildOptimisticFilterQuery("brand=Apple", {
      type: "price",
      minPrice: 100,
      maxPrice: 900,
    })
    const parsed = parseFilterParams(new URLSearchParams(query))
    expect(parsed.minPrice).toBe(100)
    expect(parsed.maxPrice).toBe(900)
    expect(parsed.values.brand).toEqual(["Apple"])
  })
})
