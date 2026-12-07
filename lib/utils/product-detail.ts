import { SITE_CONFIG } from "@/lib/config/site.config"
import type {
  Product,
  ProductFaq,
  ProductMeasurement,
  ProductReview,
  ProductSpecGroup,
  ProductSpecItem,
} from "@/lib/data/types"

export interface ResolvedProductDetails {
  sku: string
  model: string
  warranty: string
  gallery: string[]
  description: string
  measurements: ProductMeasurement
  specGroups: ProductSpecGroup[]
  faqs: ProductFaq[]
  reviews: ProductReview[]
}

interface CategoryProfile {
  warranty: string
  useCase: string
  dimensions: string
  weight: string
  formFactor: string
  screenSize?: string
  extra: ProductSpecItem[]
}

const CATEGORY_PROFILES: Record<string, CategoryProfile> = {
  Laptops: {
    warranty: "2 Years Official Warranty",
    useCase: "everyday productivity, study and creative work",
    dimensions: "Approx. 32.0 × 22.0 × 1.8 cm",
    weight: "Approx. 1.5 kg",
    formFactor: "Clamshell notebook",
    extra: [
      { label: "Body Material", value: "Aluminium / polycarbonate" },
      { label: "Colour", value: "Graphite" },
    ],
  },
  Processors: {
    warranty: "3 Years Official Warranty",
    useCase: "gaming, multitasking and content creation",
    dimensions: "45 × 37.5 mm",
    weight: "Approx. 80 g",
    formFactor: "Desktop processor (LGA1700)",
    extra: [
      { label: "Package", value: "Retail box" },
      { label: "Base Power", value: "65W" },
    ],
  },
  "Graphics Cards": {
    warranty: "3 Years Official Warranty",
    useCase: "high-refresh gaming and GPU-accelerated workflows",
    dimensions: "Approx. 24.0 × 12.0 × 4.0 cm",
    weight: "Approx. 1.1 kg",
    formFactor: "Dual-slot add-in card",
    extra: [
      { label: "Cooling", value: "Triple-fan heatsink" },
      { label: "Power Connector", value: "1x 8-pin PCIe" },
    ],
  },
  Monitors: {
    warranty: "3 Years Official Warranty",
    useCase: "gaming, design and productivity",
    dimensions: "Approx. 61.0 × 45.0 × 22.0 cm (with stand)",
    weight: "Approx. 5.2 kg",
    formFactor: "Flat-panel desktop monitor",
    extra: [
      { label: "VESA Mount", value: "100 × 100 mm" },
      { label: "Tilt", value: "-5° to 20°" },
    ],
  },
  Keyboards: {
    warranty: "1 Year Official Warranty",
    useCase: "gaming, typing and everyday productivity",
    dimensions: "Approx. 36.0 × 13.0 × 4.0 cm",
    weight: "Approx. 780 g",
    formFactor: "Compact mechanical keyboard",
    extra: [
      { label: "Connectivity", value: "USB Type-C" },
      { label: "Backlight", value: "Dynamic RGB" },
    ],
  },
  SSD: {
    warranty: "5 Years Official Warranty",
    useCase: "fast boot times, gaming and heavy file transfers",
    dimensions: "80 × 22 × 3.5 mm",
    weight: "Approx. 10 g",
    formFactor: "M.2 2280 NVMe",
    extra: [
      { label: "Interface", value: "PCIe Gen4 x4" },
      { label: "Heatsink", value: "Aluminium heatsink" },
    ],
  },
  Networking: {
    warranty: "2 Years Official Warranty",
    useCase: "reliable home and office connectivity",
    dimensions: "Approx. 21.0 × 14.0 × 4.0 cm",
    weight: "Approx. 420 g",
    formFactor: "Desktop router",
    extra: [
      { label: "Antennas", value: "External high-gain antennas" },
      { label: "Ports", value: "Gigabit LAN / WAN" },
    ],
  },
  "Power Supply": {
    warranty: "3 Years Official Warranty",
    useCase: "stable and efficient desktop power delivery",
    dimensions: "150 × 140 × 86 mm",
    weight: "Approx. 1.6 kg",
    formFactor: "ATX power supply",
    extra: [
      { label: "Certification", value: "80 PLUS certified" },
      { label: "Cooling", value: "Low-noise fan" },
    ],
  },
  RAM: {
    warranty: "Lifetime Limited Warranty",
    useCase: "gaming, multitasking and memory-heavy applications",
    dimensions: "133 × 34 × 7 mm",
    weight: "Approx. 90 g",
    formFactor: "DIMM memory kit",
    extra: [
      { label: "Profile Support", value: "Intel XMP / AMD EXPO" },
      { label: "Heatspreader", value: "Aluminium heatspreader" },
    ],
  },
  Motherboard: {
    warranty: "3 Years Official Warranty",
    useCase: "gaming, productivity and custom PC builds",
    dimensions: "24.4 × 24.4 cm",
    weight: "Approx. 800 g",
    formFactor: "mATX motherboard",
    extra: [
      { label: "Memory Slots", value: "4x DDR5 DIMM" },
      { label: "Networking", value: "2.5G LAN / Wi-Fi" },
    ],
  },
  "CPU Cooler": {
    warranty: "2 Years Official Warranty",
    useCase: "quiet and efficient CPU thermal management",
    dimensions: "Approx. 12.5 × 8.0 × 15.5 cm",
    weight: "Approx. 660 g",
    formFactor: "Tower air cooler",
    extra: [
      { label: "Heat Pipes", value: "Copper heat pipes" },
      { label: "Fan", value: "120mm PWM fan" },
    ],
  },
  "PC Case": {
    warranty: "1 Year Official Warranty",
    useCase: "clean cable management and high-airflow builds",
    dimensions: "Approx. 48.0 × 23.0 × 49.0 cm",
    weight: "Approx. 6.5 kg",
    formFactor: "Mid-tower ATX case",
    extra: [
      { label: "Motherboard Support", value: "ATX / mATX / Mini-ITX" },
      { label: "Side Panel", value: "Tempered glass" },
    ],
  },
  "CC Camera": {
    warranty: "1 Year Official Warranty",
    useCase: "home and business surveillance",
    dimensions: "Approx. 17.0 × 7.0 × 7.0 cm",
    weight: "Approx. 350 g",
    formFactor: "IP security camera",
    extra: [
      { label: "Weather Rating", value: "IP67 weatherproof" },
      { label: "Night Vision", value: "Infrared LEDs" },
    ],
  },
  "DVR NVR": {
    warranty: "1 Year Official Warranty",
    useCase: "centralised surveillance recording and monitoring",
    dimensions: "Approx. 26.0 × 22.0 × 5.0 cm",
    weight: "Approx. 1.1 kg",
    formFactor: "Desktop NVR",
    extra: [
      { label: "Storage Bays", value: "SATA surveillance HDD support" },
      { label: "Video Output", value: "HDMI / VGA" },
    ],
  },
  "Cables Connectors": {
    warranty: "6 Months Replacement Warranty",
    useCase: "stable networking and CCTV installations",
    dimensions: "Cable length: 30 m",
    weight: "Approx. 600 g",
    formFactor: "Cable / connector kit",
    extra: [
      { label: "Connector", value: "Gold-plated RJ45" },
      { label: "Shielding", value: "UTP construction" },
    ],
  },
  UPS: {
    warranty: "2 Years Official Warranty",
    useCase: "backup power for PCs, routers and surveillance systems",
    dimensions: "Approx. 32.0 × 10.0 × 14.0 cm",
    weight: "Approx. 3.8 kg",
    formFactor: "Offline UPS",
    extra: [
      { label: "Backup Time", value: "Up to 20 minutes" },
      { label: "Protection", value: "Surge and overload protection" },
    ],
  },
}

const DEFAULT_PROFILE: CategoryProfile = {
  warranty: "1 Year Official Warranty",
  useCase: "daily productivity and entertainment",
  dimensions: "Standard retail packaging",
  weight: "Varies by configuration",
  formFactor: "Desktop accessory",
  extra: [
    { label: "Condition", value: "Brand new, sealed" },
    { label: "Origin", value: "Official distribution" },
  ],
}

function getProfile(product: Product): CategoryProfile {
  return CATEGORY_PROFILES[product.category] ?? DEFAULT_PROFILE
}

function toSpecItem(spec: string, index: number): ProductSpecItem {
  const separatorIndex = spec.indexOf(":")
  if (separatorIndex > 0 && separatorIndex <= 18) {
    return {
      label: spec.slice(0, separatorIndex).trim(),
      value: spec.slice(separatorIndex + 1).trim(),
    }
  }

  return { label: `Key Feature ${index + 1}`, value: spec }
}

function extractScreenSize(specs: string[]): string | undefined {
  const match = specs.join(" ").match(/(\d{1,2}(?:\.\d)?)\s*(?:-?inch|")/i)
  return match ? `${match[1]}"` : undefined
}

function deriveModel(product: Product): string {
  const brandTokenCount = product.brand.split(/\s+/).length
  const titleTokens = product.title.replaceAll('"', "").split(/\s+/)
  const model = titleTokens.slice(brandTokenCount, brandTokenCount + 3).join(" ")
  return model || `${product.brand} ${product.category}`
}

function buildMeasurements(
  product: Product,
  profile: CategoryProfile
): ProductMeasurement {
  const override = product.measurements
  return {
    dimensions: override?.dimensions ?? profile.dimensions,
    weight: override?.weight ?? profile.weight,
    screenSize:
      override?.screenSize ??
      extractScreenSize(product.specs) ??
      profile.screenSize,
    formFactor: override?.formFactor ?? profile.formFactor,
    extra: override?.extra?.length ? override.extra : profile.extra,
  }
}

function buildKeySpecItems(product: Product): ProductSpecItem[] {
  const items = product.specs.map(toSpecItem)
  if (items.length > 0) return items

  return [
    { label: "Category", value: product.category },
    { label: "Brand", value: product.brand },
  ]
}

export function getMeasurementItems(
  measurements: ProductMeasurement
): ProductSpecItem[] {
  const items: ProductSpecItem[] = []

  if (measurements.dimensions) {
    items.push({ label: "Dimensions", value: measurements.dimensions })
  }
  if (measurements.weight) {
    items.push({ label: "Weight", value: measurements.weight })
  }
  if (measurements.screenSize) {
    items.push({ label: "Screen Size", value: measurements.screenSize })
  }
  if (measurements.formFactor) {
    items.push({ label: "Form Factor", value: measurements.formFactor })
  }
  if (measurements.extra?.length) {
    items.push(...measurements.extra)
  }

  return items
}

function buildWarrantyItems(warranty: string): ProductSpecItem[] {
  return [
    { label: "Warranty", value: warranty },
    {
      label: "Coverage",
      value: `Official manufacturer warranty with ${SITE_CONFIG.name} support`,
    },
    { label: "Support Hotline", value: SITE_CONFIG.contact.hotlineShort },
  ]
}

function buildDescription(product: Product, warranty: string): string {
  const profile = getProfile(product)
  const highlights = product.specs.slice(0, 3).join(" ")
  const highlightSentence = highlights
    ? ` It brings ${highlights.charAt(0).toLowerCase()}${highlights.slice(1)} to your setup.`
    : ""

  return [
    `The ${product.title} is a ${product.category.toLowerCase()} from ${product.brand} built for ${profile.useCase}.${highlightSentence}`,
    `Every unit is sourced through official channels, quality-checked by ${SITE_CONFIG.name} and backed by ${warranty}. Order online or visit our store for a hands-on demo, expert guidance and nationwide delivery.`,
  ].join("\n\n")
}

function buildFaqs(product: Product, warranty: string): ProductFaq[] {
  return [
    {
      question: `Is the ${product.title} covered by warranty?`,
      answer: `Yes. It is backed by ${warranty}, and ${SITE_CONFIG.name} provides after-sales support for the full warranty period.`,
    },
    {
      question: `Is the ${product.title} original and ready to use?`,
      answer: `Yes. Every ${product.category.toLowerCase()} we sell is sourced through official distribution channels, checked before dispatch and delivered sealed.`,
    },
    {
      question: "Do you deliver across Bangladesh?",
      answer: `Yes. ${SITE_CONFIG.name} delivers nationwide. Inside Dhaka usually arrives within 1-2 business days, while outside Dhaka takes 2-5 business days.`,
    },
    {
      question: "Can I pay through EMI?",
      answer: `Yes. EMI is available on eligible cards for this ${product.category.toLowerCase()}. Visit our EMI policy page or call ${SITE_CONFIG.contact.hotlineShort} to confirm your plan.`,
    },
  ]
}

function buildReviews(product: Product): ProductReview[] {
  const nearestRating = Math.min(5, Math.max(1, Math.round(product.rating)))

  return [
    {
      id: `review-${product.id}-1`,
      author: "Tanvir Ahmed",
      rating: nearestRating,
      date: "2026-09-18",
      comment: `Excellent ${product.category.toLowerCase()} from ${product.brand}. The build quality is exactly what I expected and ${SITE_CONFIG.name} delivered it quickly in secure packaging.`,
    },
    {
      id: `review-${product.id}-2`,
      author: "Nusrat Jahan",
      rating: Math.min(5, Math.max(1, nearestRating - 1)),
      date: "2026-07-04",
      comment: `Great value for the price. ${product.specs[0] ?? "The performance"} makes a real difference in daily use, and the product arrived exactly as described.`,
    },
    {
      id: `review-${product.id}-3`,
      author: "Sabbir Hossain",
      rating: 4,
      date: "2026-04-26",
      comment: `Happy with this purchase. The team answered my questions before ordering and the after-sales support has been helpful.`,
    },
  ]
}

export function getProductReviewCount(product: Product): number {
  if (product.reviewsCount > 0) return product.reviewsCount
  return product.reviews?.length ?? 0
}

export function getProductCategoryHref(category: string): string {
  const slug = category
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

  return `/category/${slug}`
}

export function resolveProductDetails(product: Product): ResolvedProductDetails {
  const profile = getProfile(product)
  const warranty = product.warranty?.trim() || profile.warranty
  const measurements = buildMeasurements(product, profile)
  const description =
    product.description?.trim() || buildDescription(product, warranty)

  const gallery = Array.from(
    new Set([product.image, ...(product.gallery ?? [])].filter(Boolean))
  )

  const providedGroups = (product.specGroups ?? []).filter(
    (group) => group.items.length > 0
  )
  const keyGroup = providedGroups.find((group) =>
    /key\s*spec/i.test(group.group)
  )
  const physicalGroup = providedGroups.find((group) =>
    /physical|measurement|dimension/i.test(group.group)
  )
  const warrantyGroup = providedGroups.find((group) =>
    /warranty/i.test(group.group)
  )
  const otherGroups = providedGroups.filter(
    (group) =>
      group !== keyGroup && group !== physicalGroup && group !== warrantyGroup
  )

  const specGroups: ProductSpecGroup[] = [
    keyGroup ?? {
      group: "Key Specifications",
      items: buildKeySpecItems(product),
    },
    ...otherGroups,
    physicalGroup ?? {
      group: "Physical Specification",
      items: getMeasurementItems(measurements),
    },
    warrantyGroup ?? {
      group: "Warranty Information",
      items: buildWarrantyItems(warranty),
    },
  ]

  return {
    sku: product.sku?.trim() || `JH-${String(product.id).padStart(5, "0")}`,
    model: product.model?.trim() || deriveModel(product),
    warranty,
    gallery: gallery.length > 0 ? gallery : [product.image],
    description,
    measurements,
    specGroups,
    faqs: product.faqs?.length ? product.faqs : buildFaqs(product, warranty),
    reviews: product.reviews?.length ? product.reviews : buildReviews(product),
  }
}
