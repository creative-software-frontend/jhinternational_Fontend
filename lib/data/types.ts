export type ProductSection =
  "bestSellers" | "newArrivals" | "topDeals" | "featured"

export type StockStatus = "inStock" | "outOfStock" | "upComing" | "preOrder"

export interface ProductSpecItem {
  label: string
  value: string
}

export interface ProductSpecGroup {
  group: string
  items: ProductSpecItem[]
}

export interface ProductVariant {
  id: number | string
  name: string
  options: Record<string, string>
  sku?: string | null
  price: number
  stockQuantity: number
  image?: string | null
}

export interface ProductSpecListItem {
  name: string
  slug: string
  value: string | string[]
  unit?: string | null
}

export interface ProductMeasurement {
  dimensions?: string
  weight?: string
  screenSize?: string
  formFactor?: string
  extra?: ProductSpecItem[]
}

export interface ProductFaq {
  id?: string | number
  question: string
  answer: string
}

export interface ProductReview {
  id: string
  author: string
  rating: number
  date: string
  comment: string
}

export interface ProductReviewBreakdownItem {
  star: number
  total: number
}

export interface ProductReviewSummary {
  average: number
  count: number
  breakdown: ProductReviewBreakdownItem[]
}

export interface ProductReviewsPage {
  reviews: ProductReview[]
  summary?: ProductReviewSummary
  currentPage: number
  lastPage: number
}

export interface Product {
  id: string | number
  slug?: string
  brand: string
  title: string
  category: string
  subcategory?: string
  specs: string[]
  keyFeatures?: string[]
  price: number
  oldPrice?: number
  discount: number
  rating: number
  reviewsCount: number
  stock: StockStatus
  badge?: string
  sections: ProductSection[]
  image: string
  claimedPercent: number
  sold?: number
  total?: number
  save?: number
  sku?: string
  model?: string
  warranty?: string
  wattage?: number
  gallery?: string[]
  description?: string
  measurements?: ProductMeasurement
  specGroups?: ProductSpecGroup[]
  faqs?: ProductFaq[]
  reviews?: ProductReview[]
  productType?: "single" | "variant" | string
  stockQuantity?: number
  variants?: ProductVariant[]
  specList?: ProductSpecListItem[]
  priceRange?: string
}

export interface Brand {
  id: string
  name: string
  slug: string
  logo?: string
  productCount: number
  category: string
  featured?: boolean
  bannerImage?: string
}

export type BannerPosition = "slider" | "right_top" | "right_bottom"

export type BannerLinkType = "product" | "category" | "brand" | "custom"

export interface BannerItem {
  id: number
  title: string
  description: string
  photo: string
  position: BannerPosition
  href?: string
  isExternal: boolean
}

export interface ResolvedBanners {
  sliders: BannerItem[]
  rightTop?: BannerItem
  rightBottom?: BannerItem
}

export type DealPosition = "deal_left" | "deal_right"

export interface DealItem {
  id: number
  title: string
  photo: string
  position: DealPosition
  href?: string
  isExternal: boolean
}

export interface ResolvedDeals {
  left?: DealItem
  right?: DealItem
}

export interface OrderItem {
  name: string
  qty: number
  price: string
  productId?: string | number
  variantId?: string | number | null
  unitPrice?: number
}

export interface TrackingStep {
  title: string
  date: string
  completed: boolean
  current: boolean
  desc: string
}

export interface OrderDetails {
  orderId: string
  date: string
  status: string
  rawStatus?: string
  statusLabel?: string
  paymentStatus?: string
  courier: string
  estimatedDelivery: string
  shippingAddress: string
  items: OrderItem[]
  steps: TrackingStep[]
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  deliveryArea?: string
  subtotal?: number
  deliveryCharge?: number
  totalAmount?: number
  trackingCode?: string | null
}
