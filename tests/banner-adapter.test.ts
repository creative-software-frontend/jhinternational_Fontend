import { describe, expect, it } from "vitest"
import {
  adaptLiveBanners,
  resolveBannerLink,
} from "@/lib/api/adapters/banner.adapter"

describe("resolveBannerLink", () => {
  it("resolves product, category, and brand links to internal routes", () => {
    expect(resolveBannerLink("product", "corsair-vengeance-rgb-32gb")).toEqual({
      href: "/product/corsair-vengeance-rgb-32gb",
      isExternal: false,
    })
    expect(resolveBannerLink("category", "storage-devices/ssd")).toEqual({
      href: "/category/storage-devices/ssd",
      isExternal: false,
    })
    expect(resolveBannerLink("brand", "asus rog")).toEqual({
      href: "/brands/asus%20rog",
      isExternal: false,
    })
  })

  it("allows safe custom links and rejects unsafe or empty links", () => {
    expect(resolveBannerLink("custom", "/products?sort=new")).toEqual({
      href: "/products?sort=new",
      isExternal: false,
    })
    expect(resolveBannerLink("custom", "https://example.com/deals")).toEqual({
      href: "https://example.com/deals",
      isExternal: true,
    })

    expect(resolveBannerLink("custom", "javascript:alert(1)")).toBeNull()
    expect(resolveBannerLink("custom", "data:text/html,<h1>x</h1>")).toBeNull()
    expect(resolveBannerLink("custom", "//evil.example.com")).toBeNull()
    expect(resolveBannerLink("product", "")).toBeNull()
    expect(resolveBannerLink("unknown", "/x")).toBeNull()
  })
})

describe("adaptLiveBanners", () => {
  it("groups banners by position, sorts stably, and keeps first right-side slot", () => {
    const result = adaptLiveBanners({
      data: [
        {
          id: 8,
          title: "Slider B",
          description: "B",
          photo: "https://cdn.example.test/b-2.webp",
          position: "slider",
          link_type: "custom",
          link_value: "https://example.com/b",
          sort_order: 2,
        },
        {
          id: 4,
          title: "Slider A null",
          description: "A",
          photo: "https://cdn.example.test/a-null.webp",
          position: "slider",
          link_type: "category",
          link_value: "storage-devices",
          sort_order: null,
        },
        {
          id: 2,
          title: "Slider C first",
          description: "C",
          photo: "https://cdn.example.test/c-1.webp",
          position: "slider",
          link_type: "custom",
          link_value: "/latest-products",
          sort_order: 1,
        },
        {
          id: 9,
          title: "Slider D tie",
          description: "D",
          photo: "https://cdn.example.test/d-2.webp",
          position: "slider",
          link_type: "custom",
          link_value: "/products",
          sort_order: 2,
        },
        {
          id: 6,
          title: "Right bottom first",
          description: "RB",
          photo: "https://cdn.example.test/rb.webp",
          position: "right_bottom",
          link_type: "category",
          link_value: "computer",
          sort_order: null,
        },
        {
          id: 7,
          title: "Right bottom second",
          description: "RB2",
          photo: "https://cdn.example.test/rb2.webp",
          position: "right_bottom",
          link_type: "category",
          link_value: "laptops",
          sort_order: null,
        },
        {
          id: 5,
          title: "Right top",
          description: "RT",
          photo: "https://cdn.example.test/rt.webp",
          position: "right_top",
          link_type: "product",
          link_value: "corsair-vengeance-rgb-32gb-ddr5-desktop-ram",
          sort_order: null,
        },
      ],
    })

    expect(result.sliders.map((item) => item.id)).toEqual([2, 8, 9, 4])
    expect(result.rightTop?.id).toBe(5)
    expect(result.rightTop?.href).toBe(
      "/product/corsair-vengeance-rgb-32gb-ddr5-desktop-ram"
    )
    expect(result.rightBottom?.id).toBe(6)
    expect(result.rightBottom?.isExternal).toBe(false)
  })

  it("filters invalid payloads and unsafe banner data", () => {
    const result = adaptLiveBanners({
      data: [
        null,
        "bad",
        { id: 1, position: "slider", photo: "ftp://bad.example/x.png" },
        { id: 2, position: "unknown", photo: "https://ok.example/x.png" },
        {
          id: 3,
          title: "Bad custom link",
          description: "",
          position: "slider",
          photo: "https://ok.example/x.png",
          link_type: "custom",
          link_value: "javascript:alert(1)",
          sort_order: 1,
        },
        {
          id: 4,
          title: "Safe relative",
          description: "",
          position: "right_top",
          photo: "/images/banner.png",
          link_type: "custom",
          link_value: "/products",
          sort_order: 5,
        },
      ],
    })

    expect(result.sliders).toHaveLength(1)
    expect(result.sliders[0].id).toBe(3)
    expect(result.sliders[0].href).toBeUndefined()
    expect(result.rightTop?.id).toBe(4)
    expect(result.rightTop?.isExternal).toBe(false)
    expect(result.rightBottom).toBeUndefined()
  })

  it("handles empty and malformed payloads safely", () => {
    expect(adaptLiveBanners(null)).toEqual({ sliders: [] })
    expect(adaptLiveBanners({})).toEqual({ sliders: [] })
    expect(adaptLiveBanners([])).toEqual({ sliders: [] })
  })
})
