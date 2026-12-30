import { describe, expect, it } from "vitest"
import {
  adaptCategorySpecFilters,
  adaptLiveFilters,
  mergeFilterGroups,
} from "@/lib/api/adapters/filter.adapter"
import type { CheckboxFilterGroup, FilterGroup } from "@/lib/types/filter"

describe("adaptCategorySpecFilters", () => {
  it("returns [] when spec_enabled is false", () => {
    const result = adaptCategorySpecFilters({
      spec_enabled: false,
      spec_filters: [
        {
          id: 1,
          name: "RAM",
          slug: "ram",
          type: "select",
          unit: null,
          options: ["4GB"],
        },
      ],
    })
    expect(result).toEqual([])
  })

  it("returns [] when spec_filters is missing or empty", () => {
    expect(adaptCategorySpecFilters({ spec_enabled: true })).toEqual([])
    expect(
      adaptCategorySpecFilters({ spec_enabled: true, spec_filters: [] })
    ).toEqual([])
  })

  it("adapts spec_filters with unit (label formatted, value raw)", () => {
    const result = adaptCategorySpecFilters({
      spec_enabled: true,
      spec_filters: [
        {
          id: 10,
          name: "Screen Size",
          slug: "screen_size",
          type: "select",
          unit: "inch",
          options: [
            "20",
            24,
            { label: "27", value: "27", count: 3 },
            { label: "32 inch", value: "32", count: 1 },
          ],
        },
      ],
    })

    expect(result).toHaveLength(1)
    const group = result[0]
    expect(group.key).toBe("screen_size")
    expect(group.label).toBe("Screen Size")
    expect(group.type).toBe("checkbox")
    expect(group.options).toEqual([
      { value: "20", label: "20 inch", count: undefined },
      { value: "24", label: "24 inch", count: undefined },
      { value: "27", label: "27 inch", count: 3 },
      { value: "32", label: "32 inch", count: 1 },
    ])
  })

  it("supports envelope shape { data: { ... } }", () => {
    const result = adaptCategorySpecFilters({
      data: {
        spec_enabled: true,
        spec_filters: [
          {
            name: "Storage",
            slug: "storage",
            options: ["32GB", "64GB"],
          },
        ],
      },
    })

    expect(result).toHaveLength(1)
    expect(result[0].key).toBe("storage")
    expect(result[0].options.map((o) => o.value)).toEqual(["32GB", "64GB"])
  })

  it("ignores malformed inputs safely", () => {
    expect(adaptCategorySpecFilters(null)).toEqual([])
    expect(adaptCategorySpecFilters("nope")).toEqual([])
    expect(
      adaptCategorySpecFilters({
        spec_enabled: true,
        spec_filters: [
          null,
          "bad",
          { slug: "", name: "X", options: ["A"] },
          { slug: "ok", name: "", options: [] },
          { slug: "ram", name: "RAM", options: ["", { label: "", value: "" }] },
        ],
      })
    ).toEqual([])
  })
})

describe("mergeFilterGroups", () => {
  it("keeps price/availability/brand from base and appends/replaces spec groups without duplicate keys", () => {
    const base: FilterGroup[] = [
      {
        key: "price",
        label: "Price Range",
        type: "range",
        min: 0,
        max: 1000,
      },
      {
        key: "availability",
        label: "Availability",
        type: "checkbox",
        options: [{ value: "inStock", label: "In Stock" }],
      },
      {
        key: "brand",
        label: "Brand",
        type: "checkbox",
        options: [{ value: "HP", label: "HP" }],
      },
      {
        key: "ram",
        label: "Old RAM",
        type: "checkbox",
        options: [{ value: "2GB", label: "2GB" }],
      },
    ]

    const specGroups: CheckboxFilterGroup[] = [
      {
        key: "ram",
        label: "RAM",
        type: "checkbox",
        options: [{ value: "4GB", label: "4GB" }],
      },
      {
        key: "storage",
        label: "Storage",
        type: "checkbox",
        options: [{ value: "64GB", label: "64GB" }],
      },
    ]

    const merged = mergeFilterGroups(base, specGroups)

    expect(merged.map((g) => g.key)).toEqual([
      "price",
      "availability",
      "brand",
      "ram",
      "storage",
    ])

    const ram = merged.find((g) => g.key === "ram")
    expect(ram && ram.type === "checkbox" ? ram.label : "").toBe("RAM")
    expect(ram && ram.type === "checkbox" ? ram.options[0].value : "").toBe(
      "4GB"
    )

    const brand = merged.find((g) => g.key === "brand")
    expect(brand && brand.type === "checkbox" ? brand.options[0].value : "").toBe(
      "HP"
    )
  })

  it("returns base when spec groups are empty", () => {
    const base: FilterGroup[] = [
      { key: "price", label: "Price Range", type: "range", min: 0, max: 10 },
    ]
    expect(mergeFilterGroups(base, [])).toBe(base)
  })
})

describe("adaptLiveFilters", () => {
  it("keeps existing /filters spec adaptation working", () => {
    const groups = adaptLiveFilters({
      specs: [
        {
          slug: "ram",
          name: "RAM",
          options: ["4GB", { label: "8GB", value: "8GB", count: 2 }],
        },
      ],
    })

    const ram = groups.find((g) => g.key === "ram")
    expect(ram?.type).toBe("checkbox")
    if (ram?.type === "checkbox") {
      expect(ram.options).toEqual([
        { value: "4GB", label: "4GB", count: undefined },
        { value: "8GB", label: "8GB", count: 2 },
      ])
    }
  })
})
