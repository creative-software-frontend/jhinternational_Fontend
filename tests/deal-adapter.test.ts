import { describe, expect, it } from "vitest"
import { adaptLiveDeals } from "@/lib/api/adapters/deal.adapter"

describe("adaptLiveDeals", () => {
  it("groups deals by deal_left and deal_right positions", () => {
    const result = adaptLiveDeals({
      data: [
        {
          id: 1,
          title: "Left deal",
          description: "Baked into image",
          photo: "https://cdn.example.test/left.webp",
          position: "deal_left",
          link_type: "custom",
          link_value: "/products?deal=left",
          sort_order: 1,
        },
        {
          id: 2,
          title: "Right deal",
          description: "Baked into image",
          photo: "/images/right.webp",
          position: "deal_right",
          link_type: "category",
          link_value: "audio-devices/earbuds",
          sort_order: 2,
        },
      ],
    })

    expect(result.left).toEqual({
      id: 1,
      title: "Left deal",
      photo: "https://cdn.example.test/left.webp",
      position: "deal_left",
      href: "/products?deal=left",
      isExternal: false,
    })
    expect(result.right).toEqual({
      id: 2,
      title: "Right deal",
      photo: "/images/right.webp",
      position: "deal_right",
      href: "/category/audio-devices/earbuds",
      isExternal: false,
    })
  })

  it("sorts by sort_order (nulls last) then id and picks the first of each slot", () => {
    const result = adaptLiveDeals([
      {
        id: 30,
        title: "Left null order",
        photo: "https://cdn.example.test/l-null.webp",
        position: "deal_left",
        sort_order: null,
      },
      {
        id: 11,
        title: "Left tie higher id",
        photo: "https://cdn.example.test/l-tie-2.webp",
        position: "deal_left",
        sort_order: 2,
      },
      {
        id: 5,
        title: "Left tie lower id",
        photo: "https://cdn.example.test/l-tie-1.webp",
        position: "deal_left",
        sort_order: 2,
      },
      {
        id: 4,
        title: "Left first",
        photo: "https://cdn.example.test/l-first.webp",
        position: "deal_left",
        sort_order: 1,
      },
      {
        id: 20,
        title: "Right null order",
        photo: "https://cdn.example.test/r-null.webp",
        position: "deal_right",
      },
      {
        id: 9,
        title: "Right first",
        photo: "https://cdn.example.test/r-first.webp",
        position: "deal_right",
        sort_order: "3",
      },
    ])

    expect(result.left?.id).toBe(4)
    expect(result.right?.id).toBe(9)
  })

  it("resolves safe internal links", () => {
    const result = adaptLiveDeals({
      data: [
        {
          id: 1,
          title: "Product link",
          photo: "https://cdn.example.test/one.webp",
          position: "deal_left",
          link_type: "product",
          link_value: "gaming-headset",
        },
        {
          id: 2,
          title: "Brand link",
          photo: "https://cdn.example.test/two.webp",
          position: "deal_right",
          link_type: "brand",
          link_value: "asus rog",
        },
      ],
    })

    expect(result.left?.href).toBe("/product/gaming-headset")
    expect(result.left?.isExternal).toBe(false)
    expect(result.right?.href).toBe("/brands/asus%20rog")
    expect(result.right?.isExternal).toBe(false)
  })

  it("resolves safe external links and omits unsafe ones", () => {
    const result = adaptLiveDeals({
      data: [
        {
          id: 1,
          title: "Unsafe custom link",
          photo: "https://cdn.example.test/four.webp",
          position: "deal_left",
          link_type: "custom",
          link_value: "javascript:alert(1)",
        },
        {
          id: 2,
          title: "External link",
          photo: "https://cdn.example.test/three.webp",
          position: "deal_right",
          link_type: "custom",
          link_value: "https://example.com/deals?utm=home",
        },
      ],
    })

    expect(result.left?.href).toBeUndefined()
    expect(result.left?.isExternal).toBe(false)
    expect(result.right?.href).toBe("https://example.com/deals?utm=home")
    expect(result.right?.isExternal).toBe(true)
  })

  it("filters invalid ids, unknown positions, and unsafe photo URLs", () => {
    const result = adaptLiveDeals({
      data: [
        null,
        "bad",
        [],
        { id: "not-a-number", position: "deal_left", photo: "/ok.webp" },
        { id: 1, position: "slider", photo: "https://ok.example/1.webp" },
        { id: 2, position: "deal_left", photo: "javascript:alert(1)" },
        { id: 3, position: "deal_right", photo: "//evil.example/x.webp" },
        { id: 4, position: "deal_right", photo: "ftp://bad.example/x.webp" },
        { id: 5, position: "deal_right", photo: "/images/safe.webp" },
      ],
    })

    expect(result.left).toBeUndefined()
    expect(result.right?.id).toBe(5)
  })

  it("falls back to a default title when title is blank", () => {
    const result = adaptLiveDeals({
      data: [
        {
          id: 7,
          title: "   ",
          photo: "/images/blank-title.webp",
          position: "deal_left",
          link_type: "custom",
          link_value: "/deals",
        },
      ],
    })

    expect(result.left?.title).toBe("Promotional deal")
    expect(result.right).toBeUndefined()
  })

  it("handles null, empty, and malformed payloads safely", () => {
    expect(adaptLiveDeals(null)).toEqual({})
    expect(adaptLiveDeals(undefined)).toEqual({})
    expect(adaptLiveDeals({})).toEqual({})
    expect(adaptLiveDeals([])).toEqual({})
    expect(adaptLiveDeals({ data: null })).toEqual({})
    expect(adaptLiveDeals({ data: "invalid" })).toEqual({})
    expect(adaptLiveDeals(42)).toEqual({})
  })
})
