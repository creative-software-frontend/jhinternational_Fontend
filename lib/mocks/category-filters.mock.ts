import type { FilterGroup } from "@/lib/types/filter"

const COMMON_AVAILABILITY: FilterGroup = {
  key: "availability",
  label: "Availability",
  type: "checkbox",
  defaultOpen: true,
  options: [
    { value: "in_stock", label: "In Stock", count: 42 },
    { value: "pre_order", label: "Pre Order", count: 5 },
    { value: "upcoming", label: "Upcoming", count: 3 },
  ],
}

export const CATEGORY_FILTERS_MOCK: Record<string, FilterGroup[]> = {
  monitors: [
    {
      key: "price",
      label: "Price Range",
      type: "range",
      min: 0,
      max: 1135000,
      step: 500,
      defaultOpen: true,
    },
    COMMON_AVAILABILITY,
    {
      key: "brand",
      label: "Brand",
      type: "checkbox",
      defaultOpen: true,
      searchable: true,
      options: [
        { value: "msi", label: "MSI", count: 14 },
        { value: "aoc", label: "AOC", count: 9 },
        { value: "benq", label: "BenQ", count: 7 },
        { value: "asus", label: "ASUS", count: 16 },
        { value: "acer", label: "Acer", count: 8 },
        { value: "dell", label: "Dell", count: 11 },
        { value: "xiaomi", label: "Xiaomi", count: 5 },
        { value: "hp", label: "HP", count: 10 },
        { value: "gigabyte", label: "GIGABYTE", count: 6 },
      ],
    },
    {
      key: "screen_size",
      label: "Screen Size",
      type: "checkbox",
      defaultOpen: true,
      options: [
        { value: "21-22", label: "21–22 inch", count: 8 },
        { value: "23-25", label: "23–25 inch", count: 29 },
        { value: "26-30", label: "26–30 inch", count: 19 },
        { value: "31-40", label: "31–40 inch", count: 7 },
        { value: "41-plus", label: "41 inch & Above", count: 0 },
      ],
    },
    {
      key: "resolution",
      label: "Resolution",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "fhd", label: "FHD", count: 36 },
        { value: "2k-qhd", label: "2K QHD", count: 18 },
        { value: "4k-uhd", label: "4K UHD", count: 9 },
        { value: "5k", label: "5K", count: 1 },
      ],
    },
    {
      key: "panel_type",
      label: "Panel Type",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "ips", label: "IPS", count: 38 },
        { value: "va", label: "VA", count: 17 },
        { value: "tn", label: "TN", count: 3 },
        { value: "oled", label: "OLED", count: 4 },
        { value: "mini-led", label: "Mini LED", count: 2 },
      ],
    },
    {
      key: "refresh_rate",
      label: "Refresh Rate",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "up-to-75hz", label: "Up to 75 Hz", count: 12 },
        { value: "100hz", label: "100 Hz", count: 15 },
        { value: "144hz", label: "144 Hz", count: 9 },
        { value: "165hz", label: "165 Hz", count: 11 },
        { value: "180hz", label: "180 Hz", count: 14 },
      ],
    },
  ],

  desktops: [
    {
      key: "price",
      label: "Price Range",
      type: "range",
      min: 0,
      max: 2028498,
      step: 1000,
      defaultOpen: true,
    },
    COMMON_AVAILABILITY,
    {
      key: "processor_brand",
      label: "Processor",
      type: "checkbox",
      defaultOpen: true,
      options: [
        { value: "intel", label: "Intel", count: 28 },
        { value: "amd", label: "AMD", count: 22 },
        { value: "apple", label: "Apple", count: 4 },
      ],
    },
    {
      key: "ram",
      label: "RAM",
      type: "checkbox",
      defaultOpen: true,
      options: [
        { value: "8gb", label: "8 GB", count: 14 },
        { value: "16gb", label: "16 GB", count: 27 },
        { value: "32gb", label: "32 GB", count: 11 },
        { value: "128gb", label: "128 GB", count: 2 },
      ],
    },
    {
      key: "ssd",
      label: "SSD",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "256gb", label: "256 GB", count: 12 },
        { value: "512gb", label: "512 GB", count: 26 },
        { value: "1tb", label: "1 TB", count: 13 },
        { value: "2tb", label: "2 TB", count: 3 },
      ],
    },
    {
      key: "graphics",
      label: "Graphics",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "integrated", label: "Shared / Integrated", count: 24 },
        { value: "dedicated-6gb", label: "Dedicated 6 GB", count: 6 },
        { value: "dedicated-8gb", label: "Dedicated 8 GB", count: 14 },
        { value: "dedicated-12gb", label: "Dedicated 12 GB", count: 7 },
        { value: "dedicated-16gb", label: "Dedicated 16 GB", count: 3 },
      ],
    },
  ],

  laptops: [
    {
      key: "price",
      label: "Price Range",
      type: "range",
      min: 0,
      max: 865000,
      step: 1000,
      defaultOpen: true,
    },
    COMMON_AVAILABILITY,
    {
      key: "series",
      label: "Series",
      type: "checkbox",
      defaultOpen: true,
      options: [
        { value: "consumer", label: "Consumer", count: 31 },
        { value: "business", label: "Business", count: 19 },
        { value: "gaming", label: "Gaming", count: 24 },
        { value: "ultrabook", label: "Premium Ultrabook", count: 12 },
      ],
    },
    {
      key: "brand",
      label: "Brand",
      type: "checkbox",
      defaultOpen: true,
      searchable: true,
      options: [
        { value: "apple", label: "Apple", count: 9 },
        { value: "hp", label: "HP", count: 21 },
        { value: "dell", label: "Dell", count: 15 },
        { value: "lenovo", label: "Lenovo", count: 22 },
        { value: "asus", label: "ASUS", count: 18 },
        { value: "acer", label: "Acer", count: 11 },
        { value: "msi", label: "MSI", count: 10 },
      ],
    },
    {
      key: "processor_brand",
      label: "Processor Brand",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "intel", label: "Intel", count: 52 },
        { value: "amd", label: "AMD", count: 23 },
        { value: "apple", label: "Apple", count: 9 },
        { value: "snapdragon", label: "Snapdragon", count: 2 },
      ],
    },
    {
      key: "processor_tier",
      label: "Processor Tier",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "core-i3", label: "Core i3", count: 9 },
        { value: "core-i5", label: "Core i5", count: 24 },
        { value: "core-i7", label: "Core i7", count: 16 },
        { value: "core-ultra-5", label: "Core Ultra 5", count: 8 },
        { value: "core-ultra-7", label: "Core Ultra 7", count: 11 },
      ],
    },
    {
      key: "ram",
      label: "RAM Size",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "8gb", label: "8 GB", count: 19 },
        { value: "16gb", label: "16 GB", count: 44 },
        { value: "24gb", label: "24 GB", count: 6 },
        { value: "32gb", label: "32 GB", count: 14 },
      ],
    },
    {
      key: "os",
      label: "Operating System",
      type: "checkbox",
      defaultOpen: false,
      options: [
        { value: "free-dos", label: "Free DOS", count: 27 },
        { value: "windows", label: "Windows", count: 50 },
        { value: "macos", label: "macOS", count: 9 },
      ],
    },
  ],

  default: [
    {
      key: "price",
      label: "Price Range",
      type: "range",
      min: 0,
      max: 500000,
      step: 500,
      defaultOpen: true,
    },
    COMMON_AVAILABILITY,
  ],
}

export function getMockFiltersByCategory(slug: string): FilterGroup[] {
  return CATEGORY_FILTERS_MOCK[slug] ?? CATEGORY_FILTERS_MOCK.default
}
