import { afterEach, describe, expect, it, vi } from "vitest"
import {
  adaptLiveBlog,
  type LiveBlogDto,
} from "@/lib/api/adapters/blog.adapter"
import {
  adaptSocialLinks,
  getDefaultCompanySettings,
  mergeCompanySettings,
  type LiveCompanySettingsDto,
} from "@/lib/api/settings.api"
import {
  adaptLiveCategory,
  adaptMegamenu,
  type LiveCategoryDto,
  type LiveMegamenuNodeDto,
} from "@/lib/api/adapters/category.adapter"

describe("adaptLiveBlog", () => {
  it("adapts a blog list/detail item with HTML content, related products and root related_blogs", () => {
    const raw: LiveBlogDto = {
      id: 10,
      title: "Build Guide",
      slug: "build-guide",
      excerpt: "Short excerpt",
      content:
        "<h2>Hello</h2><p>World <strong>content</strong>.</p><script>alert(1)</script>",
      image: null,
      is_featured: true,
      badge: "Featured Article",
      author_name: "Tanvir Ahmed",
      read_time_minutes: 6,
      read_time: "6 min read",
      published_at: "2026-10-18T10:00:00+06:00",
      published_date: "October 18, 2026",
      category: {
        id: 1,
        name: "PC Building Guides",
        slug: "pc-building-guides",
      },
      related_products: [
        {
          id: 5,
          name: "Intel Core i7-14700K Processor",
          slug: "intel-core-i7-14700k",
          brand: "Intel",
          category: "Processors",
          price: 349,
          compare_price: 399,
          image: "https://cdn.example.test/p.jpg",
          in_stock: true,
          stock_quantity: 2,
        },
      ],
    }

    const rootRelated = [
      {
        id: 11,
        title: "Another Post",
        slug: "another-post",
        excerpt: "x",
        image: "https://cdn.example.test/b.jpg",
        author_name: "Team",
        read_time: "3 min read",
        published_date: "October 10, 2026",
        category: {
          id: 1,
          name: "PC Building Guides",
          slug: "pc-building-guides",
        },
      },
    ]

    const post = adaptLiveBlog(raw, rootRelated)

    expect(post.id).toBe("10")
    expect(post.slug).toBe("build-guide")
    expect(post.category).toBe("PC Building Guides")
    expect(post.author).toBe("Tanvir Ahmed")
    expect(post.date).toBe("October 18, 2026")
    expect(post.readTime).toBe("6 min read")
    expect(post.featured).toBe(true)
    expect(post.image).toBe("/images/icon.png") // null -> safe fallback
    expect(post.content).toContain("Hello")
    expect(post.content).toContain("World")
    expect(post.content).toContain("content")
    expect(post.content).not.toContain("<script")
    expect(post.content).not.toContain("<p>")
    expect(post.content).not.toContain("<strong>")
    expect(post.relatedProducts?.[0]?.title).toBe(
      "Intel Core i7-14700K Processor"
    )
    expect(post.related?.[0]?.slug).toBe("another-post")
  })

  it("falls back safely for missing/relative image and object/string category", () => {
    const post = adaptLiveBlog({
      id: "x1",
      title: "T",
      slug: "t",
      image: "storage/blogs/broken.jpg",
      category: "Tech",
      author_name: null,
      read_time_minutes: null,
      read_time: null,
      published_date: null,
      published_at: "2026-01-02T00:00:00Z",
    })

    expect(post.image).toBe("/images/icon.png")
    expect(post.category).toBe("Tech")
    expect(post.author).toBe("JH International")
    expect(post.date).toContain("2026") // formatted from ISO
  })
})

describe("mergeCompanySettings", () => {
  it("falls back to SITE_CONFIG defaults when fields are null/empty", () => {
    const live: LiveCompanySettingsDto = {
      office_name: null,
      slogan: "  ",
      description: null,
      office_hours: "",
      address: null,
      map_url: null,
      website_label: null,
      website_url: null,
      email: null,
      phone: null,
      phone_2: null,
      whatsapp: null,
      whatsapp_2: null,
      pabx_hotline: null,
      sales_hotline: null,
      career: null,
      corporate_status: null,
      reg_no: null,
      trading_id: null,
    }

    const merged = mergeCompanySettings(live)
    const defaults = getDefaultCompanySettings()

    expect(merged.officeName).toBe(defaults.officeName)
    expect(merged.email).toBe(defaults.email)
    expect(merged.address).toBe(defaults.address)
    expect(merged.officeHours).toBe(defaults.officeHours)
    expect(merged.phones).toEqual(defaults.phones)
    expect(merged.mapEmbedUrl).toBe(defaults.mapEmbedUrl)
  })

  it("uses live non-empty fields and rejects unsafe non-embed map_url", () => {
    const merged = mergeCompanySettings({
      office_name: "JH Live",
      slogan: "Go",
      description: "Desc",
      office_hours: "Sun-Thu 10-6",
      address: "Dhaka",
      map_url: "https://maps.google.com/?q=dhaka", // not embed
      website_label: "Site",
      website_url: "https://example.test",
      email: "live@example.test",
      phone: "01700000000",
      phone_2: "01800000000",
      whatsapp: "01700000000",
      whatsapp_2: null,
      pabx_hotline: null,
      sales_hotline: "01900000000",
      career: "jobs@example.test",
      corporate_status: "Active",
      reg_no: "REG-1",
      trading_id: "TR-1",
    })

    expect(merged.officeName).toBe("JH Live")
    expect(merged.email).toBe("live@example.test")
    expect(merged.address).toBe("Dhaka")
    expect(merged.officeHours).toBe("Sun-Thu 10-6")
    expect(merged.phones[0]).toBe("01700000000")
    expect(merged.phones).toContain("01800000000")
    expect(merged.hotlineShort).toBe("01700000000")
    expect(merged.mapEmbedUrl).toBe(getDefaultCompanySettings().mapEmbedUrl)
    expect(
      merged.mapEmbedUrl.startsWith("https://www.google.com/maps/embed")
    ).toBe(true)
  })

  it("prefers live phones for store-facing settings and does not append stale default phones", () => {
    const merged = mergeCompanySettings({
      office_name: "New Flagship",
      slogan: null,
      description: null,
      office_hours: "Everyday 10-9",
      address: "New Address, Dhaka",
      map_url: null,
      website_label: null,
      website_url: null,
      email: "new@example.test",
      phone: "01111111111",
      phone_2: "02222222222",
      whatsapp: null,
      whatsapp_2: null,
      pabx_hotline: null,
      sales_hotline: null,
      career: null,
      corporate_status: null,
      reg_no: null,
      trading_id: null,
    })

    expect(merged.officeName).toBe("New Flagship")
    expect(merged.address).toBe("New Address, Dhaka")
    expect(merged.officeHours).toBe("Everyday 10-9")
    expect(merged.hotlineShort).toBe("01111111111")
    expect(merged.phones).toEqual(["01111111111", "02222222222"])
  })

  it("accepts a safe google maps embed url", () => {
    const embed = "https://www.google.com/maps/embed?pb=!1m2!3m4"
    const merged = mergeCompanySettings({
      office_name: null,
      slogan: null,
      description: null,
      office_hours: null,
      address: null,
      map_url: embed,
      website_label: null,
      website_url: null,
      email: null,
      phone: null,
      phone_2: null,
      whatsapp: null,
      whatsapp_2: null,
      pabx_hotline: null,
      sales_hotline: null,
      career: null,
      corporate_status: null,
      reg_no: null,
      trading_id: null,
    })
    expect(merged.mapEmbedUrl).toBe(embed)
  })
})

describe("cache directives for settings, categories and brands", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  async function loadLiveApis() {
    vi.resetModules()
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "live")
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test/api/v1")
    return Promise.all([
      import("@/lib/api/settings.api"),
      import("@/lib/api/category.api"),
      import("@/lib/api/brand.api"),
    ])
  }

  function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  }

  function fetchInit(
    fetchSpy: { mock: { calls: unknown[][] } },
    index = 0
  ): RequestInit & { next?: { revalidate?: number | false } } {
    return (fetchSpy.mock.calls[index]?.[1] ?? {}) as RequestInit & {
      next?: { revalidate?: number | false }
    }
  }

  it("uses revalidate 300 by default and no-store for fresh company settings", async () => {
    const [{ getCompanySettings }] = await loadLiveApis()
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ data: null })))

    await getCompanySettings()
    expect(fetchInit(fetchSpy, 0).next).toEqual({ revalidate: 300 })
    expect(fetchInit(fetchSpy, 0).cache).toBeUndefined()

    await getCompanySettings({ fresh: true })
    expect(fetchInit(fetchSpy, 1).cache).toBe("no-store")
    expect(fetchInit(fetchSpy, 1).next).toBeUndefined()
  })

  it("caches categories and brands for 300 seconds", async () => {
    const [, { getCategories }, { getBrands }] = await loadLiveApis()
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(jsonResponse({ data: [] })))

    await getCategories()
    expect(fetchInit(fetchSpy, 0).next).toEqual({ revalidate: 300 })

    await getBrands()
    expect(fetchInit(fetchSpy, 1).next).toEqual({ revalidate: 300 })
  })

  it("caches featured categories and megamenu for 300 seconds", async () => {
    const [, { getFeaturedCategories, getMegamenu }] = await loadLiveApis()
    const requestedUrls: string[] = []
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation((input) => {
        requestedUrls.push(String(input))
        return Promise.resolve(jsonResponse({ data: [] }))
      })

    await getFeaturedCategories()
    expect(fetchInit(fetchSpy, 0).next).toEqual({ revalidate: 300 })
    expect(requestedUrls[0]).toContain("/product-categories/featured")

    await getMegamenu()
    expect(fetchInit(fetchSpy, 1).next).toEqual({ revalidate: 300 })
    expect(requestedUrls[1]).toContain("/megamenu")
  })
})

function makeCategoryDto(
  overrides: Partial<LiveCategoryDto> = {}
): LiveCategoryDto {
  return { id: 1, name: "Laptops", slug: "laptops", ...overrides }
}

describe("adaptLiveCategory icon URLs", () => {
  it("prefers safe icon, then display_image, then image", () => {
    expect(
      adaptLiveCategory(
        makeCategoryDto({
          icon: "https://cdn.example.test/icon.png",
          display_image: "https://cdn.example.test/display.png",
          image: "/storage/images/laptop.png",
        })
      ).iconUrl
    ).toBe("https://cdn.example.test/icon.png")

    expect(
      adaptLiveCategory(
        makeCategoryDto({
          icon: null,
          display_image: "https://cdn.example.test/display.png",
          image: "/storage/images/laptop.png",
        })
      ).iconUrl
    ).toBe("https://cdn.example.test/display.png")

    expect(
      adaptLiveCategory(
        makeCategoryDto({
          icon: null,
          display_image: null,
          image: "/images/a.png",
        })
      )
    ).toMatchObject({ iconUrl: "/images/a.png", image: "/images/a.png" })
  })

  it("rejects unsafe or storage-relative URLs and keeps the React icon fallback", () => {
    const unsafe = [
      "storage/icons/laptop.png",
      "javascript:alert(1)",
      "data:image/png;base64,AAA",
      "//cdn.example.test/icon.png",
    ]

    for (const url of unsafe) {
      const category = adaptLiveCategory(
        makeCategoryDto({
          icon: url,
          display_image: url,
          image: url,
        })
      )
      expect(category.iconUrl).toBeUndefined()
      expect(category.image).toBeUndefined()
      expect(typeof category.icon).toBe("function")
    }
  })

  it("skips an unsafe icon in favor of a safe display_image", () => {
    const category = adaptLiveCategory(
      makeCategoryDto({
        icon: "storage/icons/laptop.png",
        display_image: "https://cdn.example.test/display.png",
      })
    )
    expect(category.iconUrl).toBe("https://cdn.example.test/display.png")
  })
})

describe("adaptMegamenu", () => {
  const menu: LiveMegamenuNodeDto[] = [
    {
      name: "Ledis & Sandle",
      slug: "ledis-sandle",
      children: [
        {
          name: "Jutar Bari",
          slug: "jutar-bari",
          brands: [{ name: "Apex", slug: "apex", count: 4 }],
        },
        {
          name: "Lit/Chair",
          slug: "lit-chair",
          children: [
            {
              name: "Office",
              slug: "office",
              brands: [{ name: "Apex", slug: "apex", count: 1 }],
            },
          ],
          brands: [{ name: "Apex", slug: "apex", count: 2 }],
        },
      ],
    },
  ]

  function collectIds(nodes: ReturnType<typeof adaptMegamenu>): string[] {
    return nodes.flatMap((node) => [
      node.id,
      ...collectIds(node.children ?? []),
    ])
  }

  it("builds deterministic path-based hrefs and unique ids across nested children and brands", () => {
    const result = adaptMegamenu(menu)
    expect(result).toHaveLength(1)

    const [top] = result
    expect(top.id).toBe("cat:ledis-sandle")
    expect(top.href).toBe("/category/ledis-sandle")

    const jutarBari = top.children?.find((c) => c.slug === "jutar-bari")
    expect(jutarBari?.id).toBe("cat:ledis-sandle/jutar-bari")
    expect(jutarBari?.href).toBe("/category/ledis-sandle/jutar-bari")

    const apex = jutarBari?.children?.[0]
    expect(apex?.id).toBe("brand:ledis-sandle/jutar-bari:apex")
    expect(apex?.name).toBe("Apex")
    expect(apex?.href).toBe("/category/ledis-sandle/jutar-bari?brand=apex")

    const office = top.children
      ?.find((c) => c.slug === "lit-chair")
      ?.children?.find((c) => c.slug === "office")
    expect(office?.id).toBe("cat:ledis-sandle/lit-chair/office")
    expect(office?.href).toBe("/category/ledis-sandle/lit-chair/office")
    expect(office?.children?.[0]?.href).toBe(
      "/category/ledis-sandle/lit-chair/office?brand=apex"
    )

    const ids = collectIds(result)
    expect(new Set(ids).size).toBe(ids.length)
    expect(collectIds(adaptMegamenu(menu))).toEqual(ids)
  })

  it("returns an empty list for malformed payloads", () => {
    expect(adaptMegamenu(null)).toEqual([])
    expect(adaptMegamenu([{ name: "Missing slug" }])).toEqual([])
  })
})

describe("adaptSocialLinks", () => {
  it("filters #/null/empty/unsafe URLs, normalizes twitter -> x and keeps display order", () => {
    const links = adaptSocialLinks({
      x: "https://x.com/jhinternational",
      twitter: "https://twitter.com/oldhandle",
      instagram: null,
      linkedin: "",
      youtube: "#",
      messenger: "javascript:alert(1)",
      tiktok: "data:text/html,<script>alert(1)</script>",
      facebook: "  https://www.facebook.com/  ",
      " FACEBOOK ": "https://evil.example.test",
      unknown: "https://example.test",
    })

    expect(links).toEqual([
      { key: "facebook", label: "Facebook", href: "https://www.facebook.com/" },
      { key: "x", label: "X", href: "https://x.com/jhinternational" },
    ])
  })

  it("accepts safe http(s) URLs and rejects whitespace/control chars or non-object payloads", () => {
    expect(
      adaptSocialLinks({
        youtube: "  https://youtube.com/watch?v=1  ",
        instagram: "https://instagram.com/a b",
        linkedin: "ftp://linkedin.com/company/jh",
        tiktok: "https://",
        messenger: "https://m.me/jh\u0000bad",
      })
    ).toEqual([
      {
        key: "youtube",
        label: "YouTube",
        href: "https://youtube.com/watch?v=1",
      },
    ])

    expect(adaptSocialLinks(null)).toEqual([])
    expect(adaptSocialLinks([])).toEqual([])
  })

  it("handles all 7 live backend social keys including pinterest in canonical order", () => {
    const links = adaptSocialLinks({
      pinterest: "https://www.pinterest.com/jhinternational/",
      tiktok: "https://www.tiktok.com/@jhinternational",
      linkedin: "https://www.linkedin.com/company/jhinternational",
      instagram: "https://www.instagram.com/jhinternational",
      youtube: "https://www.youtube.com/@jhinternational",
      twitter: "https://x.com/jhinternational",
      facebook: "https://www.facebook.com/jhinternational",
    })

    expect(links).toEqual([
      {
        key: "facebook",
        label: "Facebook",
        href: "https://www.facebook.com/jhinternational",
      },
      {
        key: "youtube",
        label: "YouTube",
        href: "https://www.youtube.com/@jhinternational",
      },
      {
        key: "instagram",
        label: "Instagram",
        href: "https://www.instagram.com/jhinternational",
      },
      {
        key: "linkedin",
        label: "LinkedIn",
        href: "https://www.linkedin.com/company/jhinternational",
      },
      {
        key: "tiktok",
        label: "TikTok",
        href: "https://www.tiktok.com/@jhinternational",
      },
      { key: "x", label: "X", href: "https://x.com/jhinternational" },
      {
        key: "pinterest",
        label: "Pinterest",
        href: "https://www.pinterest.com/jhinternational/",
      },
    ])
  })

  it("trims and normalizes pinterest keys and rejects unsafe pinterest URLs", () => {
    expect(
      adaptSocialLinks({
        " PINTEREST ": "  https://pinterest.com/jhinternational/  ",
        facebook: "https://www.facebook.com/jhinternational",
      })
    ).toEqual([
      {
        key: "facebook",
        label: "Facebook",
        href: "https://www.facebook.com/jhinternational",
      },
      {
        key: "pinterest",
        label: "Pinterest",
        href: "https://pinterest.com/jhinternational/",
      },
    ])

    expect(adaptSocialLinks({ pinterest: "javascript:alert(1)" })).toEqual([])
    expect(adaptSocialLinks({ pinterest: "#" })).toEqual([])
    expect(adaptSocialLinks({ pinterest: "ftp://pinterest.com/jh" })).toEqual(
      []
    )
    expect(
      adaptSocialLinks({ pinterest: "https://pinterest.com/a b" })
    ).toEqual([])
    expect(adaptSocialLinks({ pinterest: null })).toEqual([])
  })
})

describe("getSocialLinks", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  async function loadLiveSettings() {
    vi.resetModules()
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "live")
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test/api/v1")
    const { getSocialLinks: load } = await import("@/lib/api/settings.api")
    return load
  }

  function jsonResponse(body: unknown, status = 200): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  }

  function fetchInit(
    fetchSpy: { mock: { calls: unknown[][] } },
    index = 0
  ): RequestInit & { next?: { revalidate?: number | false } } {
    return (fetchSpy.mock.calls[index]?.[1] ?? {}) as RequestInit & {
      next?: { revalidate?: number | false }
    }
  }

  it("uses revalidate 300 by default and no-store when fresh", async () => {
    const load = await loadLiveSettings()
    const requestedUrls: string[] = []
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation((input) => {
        requestedUrls.push(String(input))
        return Promise.resolve(
          jsonResponse({
            success: true,
            data: { facebook: "https://www.facebook.com/" },
          })
        )
      })

    expect(await load()).toEqual([
      {
        key: "facebook",
        label: "Facebook",
        href: "https://www.facebook.com/",
      },
    ])
    expect(requestedUrls[0]).toContain("/social-links")
    expect(fetchInit(fetchSpy, 0).next).toEqual({ revalidate: 300 })
    expect(fetchInit(fetchSpy, 0).cache).toBeUndefined()

    await load({ fresh: true })
    expect(fetchInit(fetchSpy, 1).cache).toBe("no-store")
    expect(fetchInit(fetchSpy, 1).next).toBeUndefined()
  })

  it("returns [] on fetch failure", async () => {
    const load = await loadLiveSettings()
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"))

    expect(await load()).toEqual([])
    expect(await load({ fresh: true })).toEqual([])
  })

  it("returns [] in mock mode without fetching", async () => {
    vi.resetModules()
    vi.stubEnv("NODE_ENV", "development")
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "mock")
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined)
    const { getSocialLinks: load } = await import("@/lib/api/settings.api")
    const fetchSpy = vi.spyOn(globalThis, "fetch")

    expect(await load()).toEqual([])
    expect(await load({ fresh: true })).toEqual([])
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
