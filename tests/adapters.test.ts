import { describe, expect, it } from "vitest"
import {
  adaptLiveProduct,
  adaptLiveProductList,
  stripHtmlToParagraphs,
  type LiveProductDto,
} from "@/lib/api/adapters/product.adapter"
import {
  adaptLiveCategoryList,
  type LiveCategoryDto,
} from "@/lib/api/adapters/category.adapter"
import {
  adaptLiveBrandList,
  type LiveBrandDto,
} from "@/lib/api/adapters/brand.adapter"
import { adaptLiveFilters } from "@/lib/api/adapters/filter.adapter"

type FilterGroup = ReturnType<typeof adaptLiveFilters>[number]

function requireGroup(groups: FilterGroup[], key: string): FilterGroup {
  const group = groups.find((item) => item.key === key)
  if (!group) throw new Error(`Missing filter group: ${key}`)
  return group
}

/** Live list-response shape from the API docs (id 5 style). */
const singleLiveProduct: LiveProductDto = {
  id: 5,
  name: "Intel Core i7-14700K Processor",
  slug: "intel-core-i7-14700k",
  sku: "CPU-I7-14700K",
  brand: "Intel",
  category: "Processors",
  subcategory: "CPU",
  short_description: "20-core desktop processor for high-performance builds.",
  description: "<p>20 cores. <strong>Unlocked</strong>.</p>",
  price: 349,
  compare_price: 399,
  discount_percent: 13,
  in_stock: true,
  stock_quantity: 12,
  image: "https://cdn.example.test/products/i7-14700k.jpg",
  gallery: [
    "https://cdn.example.test/products/i7-14700k.jpg",
    "https://cdn.example.test/products/i7-14700k-2.jpg",
  ],
  rating: "4.8",
  reviews_count: 42,
  badge: "Best Seller",
  is_featured: true,
  created_at: "2026-01-10T00:00:00Z",
}

/** Live detail-response shape from the API docs (id 8 style). */
const variantLiveProduct: LiveProductDto = {
  id: 8,
  name: "Gaming Laptop Pro 16",
  slug: "gaming-laptop-pro-16",
  brand: { name: "ASUS", slug: "asus" },
  category: { name: "Laptops", slug: "laptops" },
  subcategory: { name: "Gaming Laptops", slug: "gaming-laptops" },
  price: 1499,
  compare_price: 1699,
  in_stock: true,
  image: null,
  gallery: [
    "https://cdn.example.test/products/laptop-main.jpg",
    "https://cdn.example.test/products/laptop-side.jpg",
  ],
  description: "<script>alert(1)</script><h2>Title</h2><p>Body</p>",
  spec_list: [
    { name: "Processor", slug: "processor", value: "Intel Core i9" },
    { name: "Connectivity", slug: "connectivity", value: ["pc", "cc"] },
  ],
  specifications: [
    { key: "Warranty", value: "2 years", group_name: "General" },
  ],
  variants: [
    {
      id: 101,
      name: "16GB / 1TB",
      sku: "GLP16-16-1TB",
      price: 1499,
      stock_quantity: 5,
      image: null,
      options: { RAM: "16GB", Storage: "1TB" },
    },
    {
      id: 102,
      name: "32GB / 1TB",
      sku: "GLP16-32-1TB",
      price: 1599,
      stock_quantity: 0,
      image: null,
      attributes: { RAM: "32GB", Storage: "1TB" },
    },
  ],
}

describe("adaptLiveProduct / adaptLiveProductList", () => {
  it("adapts a single live product into the production Product shape", () => {
    const product = adaptLiveProduct(singleLiveProduct)

    expect(product).toMatchObject({
      id: 5,
      slug: "intel-core-i7-14700k",
      title: "Intel Core i7-14700K Processor",
      brand: "Intel",
      category: "Processors",
      subcategory: "CPU",
      price: 349,
      oldPrice: 399,
      discount: 13,
      save: 50,
      rating: 4.8,
      reviewsCount: 42,
      stock: "inStock",
      stockQuantity: 12,
      badge: "Best Seller",
      sections: ["featured"],
      productType: "single",
      image: "https://cdn.example.test/products/i7-14700k.jpg",
      gallery: [
        "https://cdn.example.test/products/i7-14700k.jpg",
        "https://cdn.example.test/products/i7-14700k-2.jpg",
      ],
    })
    expect(product.specs).toEqual([
      "20-core desktop processor for high-performance builds.",
      "Brand: Intel",
      "Category: Processors",
    ])
    expect(product.description).toContain("20 cores")
  })

  it("adapts a list response and ignores non-object entries", () => {
    const products = adaptLiveProductList([
      singleLiveProduct,
      null,
      "not an object",
      singleLiveProduct,
    ])

    expect(products).toHaveLength(2)
    expect(products.map((product) => product.id)).toEqual([5, 5])
    expect(adaptLiveProductList("not an array")).toEqual([])
  })

  it("adapts a detail product with spec_list, specifications and variants", () => {
    const product = adaptLiveProduct(variantLiveProduct)

    expect(product.specList).toEqual([
      {
        name: "Processor",
        slug: "processor",
        value: "Intel Core i9",
        unit: null,
      },
      {
        name: "Connectivity",
        slug: "connectivity",
        value: ["pc", "cc"],
        unit: null,
      },
    ])
    expect(product.specGroups).toEqual([
      {
        group: "Key Specifications",
        items: [
          { label: "Processor", value: "Intel Core i9" },
          { label: "Connectivity", value: "pc, cc" },
        ],
      },
    ])
    expect(product.specs).toContain("Connectivity: pc, cc")
    expect(product.productType).toBe("variant")
    expect(product.variants).toEqual([
      {
        id: 101,
        name: "16GB / 1TB",
        options: { RAM: "16GB", Storage: "1TB" },
        sku: "GLP16-16-1TB",
        price: 1499,
        stockQuantity: 5,
        image: null,
      },
      {
        id: 102,
        name: "32GB / 1TB",
        options: { RAM: "32GB", Storage: "1TB" },
        sku: "GLP16-32-1TB",
        price: 1599,
        stockQuantity: 0,
        image: null,
      },
    ])
    expect(product.rating).toBe(0)
    expect(product.reviewsCount).toBe(0)
  })

  it("adds the bestSellers section when is_best_seller is true", () => {
    const bestSeller = adaptLiveProduct({
      id: 42,
      name: "Best Selling SSD",
      price: 8900,
      is_best_seller: true,
    })
    expect(bestSeller.sections).toEqual(["bestSellers"])

    const combined = adaptLiveProduct({
      id: 43,
      name: "Featured Best Seller",
      price: 12000,
      is_featured: true,
      is_best_seller: true,
      sections: ["newArrivals"],
    })
    expect(combined.sections).toEqual(["newArrivals", "featured", "bestSellers"])
  })

  it("strips HTML tags from descriptions without leaking markup", () => {
    const html =
      "<script>alert(1)</script><style>.x{color:red}</style><h2>Title</h2><p>Body</p>"
    const product = adaptLiveProduct({ id: 8, price: 1499, description: html })

    expect(stripHtmlToParagraphs(html)).toBe("Title\n\nBody")
    expect(stripHtmlToParagraphs(html)).not.toContain("alert(1)")
    expect(product.description).toBe("Title\n\nBody")
    expect(product.description).not.toMatch(/<[^>]+>/)
    expect(stripHtmlToParagraphs(null)).toBe("")
  })

  it("falls back to the first gallery image, then to the placeholder", () => {
    const fromGallery = adaptLiveProduct(variantLiveProduct)
    expect(fromGallery.image).toBe(
      "https://cdn.example.test/products/laptop-main.jpg"
    )

    const placeholder = adaptLiveProduct({ id: 9, price: 99 })
    expect(placeholder.image).toBe("/images/icon.png")
    expect(placeholder.gallery).toEqual(["/images/icon.png"])
  })
})

describe("adaptLiveProduct key_features normalization", () => {
  it("normalizes key_features with colon stripping, name keys, strings and dedupe without leaking into specGroups", () => {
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
        { name: "Panel:", value: "IPS" },
        "  HDMI 1.4  ",
        { key: "Resolution", value: "FHD (1920 x 1080)" },
        { key: "Empty", value: "  " },
        "   ",
      ],
      specifications: [
        { key: "Resolution:", value: "FHD (1920 x 1080)" },
        { key: "Display:", value: "IPS, 75Hz, 5ms" },
      ],
    })

    expect(product.keyFeatures).toEqual([
      "Resolution: FHD (1920 x 1080)",
      "Panel: IPS",
      "HDMI 1.4",
    ])
    expect(product.specGroups).toEqual([
      {
        group: "Specifications",
        items: [
          { label: "Resolution", value: "FHD (1920 x 1080)" },
          { label: "Display", value: "IPS, 75Hz, 5ms" },
        ],
      },
    ])
    expect(JSON.stringify(product.specGroups)).not.toContain("Panel")
    expect(JSON.stringify(product.specGroups)).not.toContain("HDMI 1.4")
  })

  it("leaves keyFeatures undefined when key_features is empty while specs remain populated", () => {
    const product = adaptLiveProduct({
      id: 31,
      name: "Laptop Pro",
      brand: "ASUS",
      category: "Laptops",
      price: 75000,
      key_features: [],
      specifications: [
        { key: "Processor", value: "AMD Ryzen 5 7520U" },
        { key: "Memory", value: "16GB" },
      ],
    })

    expect(product.keyFeatures).toBeUndefined()
    expect(product.specs).toContain("Processor: AMD Ryzen 5 7520U")
    expect(product.specs).toContain("Category: Laptops")
    expect(product.specGroups).toEqual([
      {
        group: "Specifications",
        items: [
          { label: "Processor", value: "AMD Ryzen 5 7520U" },
          { label: "Memory", value: "16GB" },
        ],
      },
    ])
  })

  it("passes through cleaned normalized keyFeatures without touching specGroups", () => {
    const product = adaptLiveProduct({
      id: 32,
      title: "Normalized Product",
      brand: "HP",
      category: "Monitor",
      specs: ["Resolution: FHD (1920 x 1080)"],
      specGroups: [
        {
          group: "Specifications",
          items: [{ label: "Display", value: "IPS" }],
        },
      ],
      keyFeatures: ["  Resolution: FHD (1920 x 1080)  ", "", "IPS Panel"],
      sections: [],
      price: 100,
      discount: 0,
      rating: 0,
      reviewsCount: 0,
      stock: "inStock",
      image: "/images/icon.png",
      claimedPercent: 0,
    })

    expect(product.keyFeatures).toEqual([
      "Resolution: FHD (1920 x 1080)",
      "IPS Panel",
    ])
    expect(product.specGroups).toEqual([
      {
        group: "Specifications",
        items: [{ label: "Display", value: "IPS" }],
      },
    ])
  })
})

describe("adaptLiveProduct warranty extraction", () => {
  it("extracts warranty from specifications, stripping trailing colons and spaces", () => {
    const product = adaptLiveProduct({
      id: 50,
      name: "Gaming Monitor",
      price: 25000,
      specifications: [
        { key: "Display:", value: "27-inch IPS" },
        { key: "Warranty :", value: "Lifetime" },
      ],
    })

    expect(product.warranty).toBe("Lifetime")
  })

  it("extracts warranty from spec_list by name or slug", () => {
    const fromName = adaptLiveProduct({
      id: 51,
      name: "Mechanical Keyboard",
      price: 6500,
      spec_list: [
        { name: "Warranty :", slug: "coverage", value: "2 years" },
      ],
    })
    expect(fromName.warranty).toBe("2 years")

    const fromSlug = adaptLiveProduct({
      id: 52,
      name: "Wireless Mouse",
      price: 2200,
      spec_list: [{ name: "Coverage", slug: "warranty", value: "Three Years" }],
    })
    expect(fromSlug.warranty).toBe("Three Years")
  })

  it("prefers top-level dto.warranty over spec sources", () => {
    const product = adaptLiveProduct({
      id: 53,
      name: "Laptop",
      price: 95000,
      warranty: " 3 Years ",
      spec_list: [{ name: "Warranty", slug: "warranty", value: "1 year" }],
      specifications: [{ key: "Warranty", value: "2 years" }],
    })

    expect(product.warranty).toBe("3 Years")
  })

  it("leaves warranty undefined when no source provides one", () => {
    const product = adaptLiveProduct({
      id: 54,
      name: "USB Cable",
      price: 450,
      spec_list: [{ name: "Length", slug: "length", value: "1.5m" }],
      specifications: [{ key: "Color", value: "Black" }],
    })

    expect(product.warranty).toBeUndefined()
  })
})

describe("adaptLiveCategoryList", () => {
  it("maps products_count and recursive children", () => {
    const categories: LiveCategoryDto[] = [
      {
        id: 3,
        name: "Laptops",
        slug: "laptops",
        products_count: 24,
        children: [
          {
            id: 4,
            name: "Gaming Laptops",
            slug: "gaming-laptops",
            product_count: 8,
          },
        ],
      },
    ]

    const result = adaptLiveCategoryList(categories)

    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({
      id: "3",
      name: "Laptops",
      slug: "laptops",
      productCount: 24,
    })
    expect(typeof result[0].icon).toBe("function")
    expect(result[0].children).toHaveLength(1)
    expect(result[0].children?.[0]).toMatchObject({
      id: "4",
      name: "Gaming Laptops",
      slug: "gaming-laptops",
      productCount: 8,
    })
    expect(adaptLiveCategoryList({})).toEqual([])
  })
})

describe("adaptLiveBrandList", () => {
  it("maps image to logo and carries products_count", () => {
    const brands: LiveBrandDto[] = [
      {
        id: 7,
        name: "Intel",
        slug: "intel",
        image: "https://cdn.example.test/brands/intel.png",
        banner_image: "https://cdn.example.test/brands/intel-banner.png",
        products_count: 15,
      },
    ]

    expect(adaptLiveBrandList(brands)).toEqual([
      {
        id: "7",
        name: "Intel",
        slug: "intel",
        logo: "https://cdn.example.test/brands/intel.png",
        bannerImage: "https://cdn.example.test/brands/intel-banner.png",
        productCount: 15,
        category: "Brand",
      },
    ])
    expect(adaptLiveBrandList([])).toEqual([])
  })
})

describe("adaptLiveFilters", () => {
  it("maps price, availability, brands and specs into filter groups", () => {
    const groups = adaptLiveFilters({
      price: { min: 100, max: 2500 },
      availability: ["in stock", "upcoming"],
      brands: [
        { name: "Intel", count: 12 },
        { name: "ASUS", count: 7 },
      ],
      specs: [
        {
          slug: "processor",
          name: "Processor",
          options: ["i5", "i7", { label: "i9", value: "i9", count: 3 }],
        },
        {
          slug: "connectivity",
          options: [
            { label: "PC", value: "pc", count: 2 },
            { label: "CC", value: "cc", count: 1 },
          ],
        },
      ],
    })

    expect(groups.map((group) => group.key)).toEqual([
      "price",
      "availability",
      "brand",
      "processor",
      "connectivity",
    ])
    expect(requireGroup(groups, "price")).toMatchObject({
      label: "Price Range",
      type: "range",
      min: 100,
      max: 2500,
      step: 100,
      defaultOpen: true,
    })
    expect(requireGroup(groups, "availability")).toMatchObject({
      label: "Availability",
      type: "checkbox",
      defaultOpen: true,
      options: [
        { value: "inStock", label: "in stock", count: undefined },
        { value: "upComing", label: "upcoming", count: undefined },
      ],
    })
    expect(requireGroup(groups, "brand")).toMatchObject({
      label: "Brand",
      type: "checkbox",
      searchable: false,
      options: [
        { value: "Intel", label: "Intel", count: 12 },
        { value: "ASUS", label: "ASUS", count: 7 },
      ],
    })
    expect(requireGroup(groups, "processor")).toMatchObject({
      label: "Processor",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "i5", label: "i5", count: undefined },
        { value: "i7", label: "i7", count: undefined },
        { value: "i9", label: "i9", count: 3 },
      ],
    })
    expect(requireGroup(groups, "connectivity")).toMatchObject({
      label: "Connectivity",
      options: [
        { value: "pc", label: "PC", count: 2 },
        { value: "cc", label: "CC", count: 1 },
      ],
    })
  })

  it("leaves counts undefined when the live API omits them", () => {
    const groups = adaptLiveFilters({
      availability: ["In Stock", "Out of stock", "Pre-order", "Upcoming"],
      brands: [{ name: "Unknown Count" }],
      specs: [
        {
          slug: "memory",
          options: ["16GB", { label: "DDR5", value: "ddr5" }],
        },
      ],
    })

    const availability = requireGroup(groups, "availability")
    if (availability.type !== "checkbox") {
      throw new Error("Expected availability checkbox group")
    }
    expect(availability.options).toEqual([
      { value: "inStock", label: "In Stock", count: undefined },
      { value: "outOfStock", label: "Out of stock", count: undefined },
      { value: "preOrder", label: "Pre-order", count: undefined },
      { value: "upComing", label: "Upcoming", count: undefined },
    ])

    const brand = requireGroup(groups, "brand")
    if (brand.type !== "checkbox") {
      throw new Error("Expected brand checkbox group")
    }
    expect(brand.options).toEqual([
      { value: "Unknown Count", label: "Unknown Count", count: undefined },
    ])

    const memory = requireGroup(groups, "memory")
    if (memory.type !== "checkbox") {
      throw new Error("Expected memory checkbox group")
    }
    expect(memory.options).toEqual([
      { value: "16GB", label: "16GB", count: undefined },
      { value: "ddr5", label: "DDR5", count: undefined },
    ])
  })

  it("returns no groups for empty or malformed payloads", () => {
    expect(adaptLiveFilters({})).toEqual([])
    expect(adaptLiveFilters(null)).toEqual([])
  })
})
