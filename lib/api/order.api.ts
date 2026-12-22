import { ApiError, apiFetch, getAuthToken, isMockMode } from "@/lib/api/client"
import { SITE_CONFIG } from "@/lib/config/site.config"
import { products } from "@/lib/data/products.data"
import { formatBdt } from "@/lib/utils/format"
import type { OrderDetails, Product } from "@/lib/data/types"
import { STORAGE_KEYS } from "@/lib/storageKeys"
import {
  adaptLiveOrder,
  type LiveOrderDto,
} from "@/lib/api/adapters/order.adapter"

export type ShippingZone = "inside-dhaka" | "sub-dhaka" | "outside-dhaka"
export type PaymentMethod = "cod" | "bkash" | "ssl" | "upay"

export interface ShippingMethod {
  id: number | string
  name: string
  fee: number
  baseFee: number
  freeDelivery: boolean
  districts: string[]
  isFallback: boolean
}

export interface ShippingZoneCity {
  id: string
  name: string
  areas: string[]
  shippingZone: ShippingZone
}

export interface ShippingZonesResponse {
  freeShippingThreshold: number | null
  methods: ShippingMethod[]
  cities: ShippingZoneCity[]
  source: "live" | "mock"
}

export interface CouponItem {
  productId: string | number
  quantity: number
}

export interface CouponValidationPayload {
  code: string
  items: CouponItem[]
  subtotal?: number
}

export interface CouponValidationResponse {
  valid: boolean
  code: string
  discountAmount: number
  message: string
  type?: "fixed" | "percent"
  value?: number
  minimumSubtotal?: number
}

export interface CreateOrderItem {
  product_id: string | number
  variant_id?: string | number | null
  qty: number
}

export interface CreateOrderPayload {
  customer_name: string
  customer_phone: string
  customer_email?: string
  delivery_area: string
  delivery_address: string
  items: CreateOrderItem[]
  coupon_code?: string
}

export interface CreateOrderResponse {
  orderNumber: string
  status: string
  subtotal: number
  discountAmount: number
  shippingFee: number
  totalAmount: number
  paymentMethod: PaymentMethod
  paymentUrl?: string
  estimatedDelivery?: string
}

interface ApiCouponData {
  code?: string
  type?: "fixed" | "percent"
  value?: number
  discountAmount: number
  minimumSubtotal?: number
  message?: string
}

interface MockCoupon {
  type: "fixed" | "percent"
  value: number
  minimumSubtotal: number
  message: string
}

const MOCK_COUPONS: Record<string, MockCoupon> = {
  SAVE10: {
    type: "percent",
    value: 10,
    minimumSubtotal: 1000,
    message: "10% coupon applied.",
  },
  WELCOME500: {
    type: "fixed",
    value: 500,
    minimumSubtotal: 2000,
    message: "BDT 500 coupon applied.",
  },
}

export const BD_SHIPPING_CITIES: ShippingZoneCity[] = [
  {
    id: "dhaka",
    name: "Dhaka",
    shippingZone: "inside-dhaka",
    areas: [
      "Mirpur",
      "Gulshan",
      "Banani",
      "Dhanmondi",
      "Uttara",
      "Mohammadpur",
      "Badda",
      "Motijheel",
      "Paltan",
      "Bashundhara R/A",
      "Wari",
      "Khilgaon",
    ],
  },
  {
    id: "chattogram",
    name: "Chattogram",
    shippingZone: "outside-dhaka",
    areas: [
      "Agrabad",
      "GEC Circle",
      "Khulshi",
      "Pahartali",
      "Halishahar",
      "Chawkbazar",
      "Panchlaish",
      "Muradpur",
    ],
  },
  {
    id: "rajshahi",
    name: "Rajshahi",
    shippingZone: "outside-dhaka",
    areas: [
      "Shaheb Bazar",
      "Boalia",
      "Motihar",
      "Rajpara",
      "Kazla",
      "Uposhohor",
    ],
  },
  {
    id: "sylhet",
    name: "Sylhet",
    shippingZone: "outside-dhaka",
    areas: [
      "Zindabazar",
      "Amberkhana",
      "Tilagor",
      "Subid Bazar",
      "Shahjalal Uposhohor",
      "Kumarpara",
    ],
  },
  {
    id: "khulna",
    name: "Khulna",
    shippingZone: "outside-dhaka",
    areas: [
      "Sonadanga",
      "Khalishpur",
      "Daulatpur",
      "Tutpara",
      "Boyra",
      "Nirala",
    ],
  },
  {
    id: "narayanganj",
    name: "Narayanganj",
    shippingZone: "sub-dhaka",
    areas: ["Chashara", "Fatullah", "Siddhirganj", "Rupganj", "Araihazar"],
  },
]

function slugifyDistrict(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug || "district"
}

function inferZoneFromMethod(method: ShippingMethod): ShippingZone {
  if (method.isFallback) return "outside-dhaka"
  const name = method.name.toLowerCase()
  if (name.includes("sub")) return "sub-dhaka"
  if (name.includes("inside")) return "inside-dhaka"
  // Non-fallback, non-sub/inside named method: treat as outside-like unless districts indicate Dhaka.
  return "outside-dhaka"
}

export function buildCitiesFromShippingMethods(
  methods: ShippingMethod[]
): ShippingZoneCity[] {
  const knownByName = new Map<string, ShippingZoneCity>()
  for (const city of BD_SHIPPING_CITIES) {
    knownByName.set(city.name.toLowerCase(), city)
  }

  const result: ShippingZoneCity[] = []
  const seen = new Set<string>()

  for (const method of methods) {
    if (method.isFallback) continue
    const zone = inferZoneFromMethod(method)
    for (const district of method.districts) {
      const key = district.trim().toLowerCase()
      if (!key || seen.has(key)) continue
      seen.add(key)
      const known = knownByName.get(key)
      if (known) {
        result.push({
          ...known,
          shippingZone: zone,
        })
      } else {
        result.push({
          id: slugifyDistrict(district),
          name: district.trim(),
          areas: [],
          shippingZone: zone,
        })
      }
    }
  }

  const fallbackMethod = methods.find((m) => m.isFallback) ?? null
  if (fallbackMethod) {
    for (const city of BD_SHIPPING_CITIES) {
      const key = city.name.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      // Keep known major cities selectable; they resolve to fallback method.
      result.push({
        ...city,
        shippingZone: "outside-dhaka",
      })
    }
  }

  return result
}

export function resolveShippingMethodForCity(
  cityName: string,
  methods: ShippingMethod[]
): ShippingMethod | null {
  const normalized = cityName.trim().toLowerCase()
  if (normalized) {
    for (const method of methods) {
      if (method.isFallback) continue
      const matches = method.districts.some(
        (district) => district.trim().toLowerCase() === normalized
      )
      if (matches) return method
    }
  }
  return methods.find((method) => method.isFallback) ?? null
}

export function calculateShippingFee(params: {
  method: ShippingMethod | null
  subtotal: number
  freeShippingThreshold: number | null
}): number | null {
  const { method, subtotal, freeShippingThreshold } = params
  if (!method) return null
  if (method.freeDelivery === true) return 0
  if (
    typeof freeShippingThreshold === "number" &&
    Number.isFinite(freeShippingThreshold) &&
    freeShippingThreshold > 0 &&
    subtotal >= freeShippingThreshold
  ) {
    return 0
  }
  return method.fee
}

const FALLBACK_SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: "mock-inside-dhaka",
    name: "Inside Dhaka",
    fee: SITE_CONFIG.shipping.insideDhaka,
    baseFee: SITE_CONFIG.shipping.insideDhaka,
    freeDelivery: false,
    districts: ["Dhaka"],
    isFallback: false,
  },
  {
    id: "mock-sub-dhaka",
    name: "Sub-Dhaka",
    fee: SITE_CONFIG.shipping.subDhaka,
    baseFee: SITE_CONFIG.shipping.subDhaka,
    freeDelivery: false,
    districts: ["Gazipur", "Savar", "Narayanganj", "Keraniganj", "Tongi"],
    isFallback: false,
  },
  {
    id: "mock-outside-dhaka",
    name: "Outside Dhaka",
    fee: SITE_CONFIG.shipping.outsideDhaka,
    baseFee: SITE_CONFIG.shipping.outsideDhaka,
    freeDelivery: false,
    districts: [],
    isFallback: true,
  },
]

export const FALLBACK_SHIPPING_ZONES: ShippingZonesResponse = {
  freeShippingThreshold: SITE_CONFIG.shipping.freeShippingThreshold,
  methods: FALLBACK_SHIPPING_METHODS,
  cities: buildCitiesFromShippingMethods(FALLBACK_SHIPPING_METHODS),
  source: "mock",
}

const MOCK_ORDERS: Record<string, OrderDetails> = {
  "TC-98421": {
    orderId: "TC-98421",
    date: "October 18, 2026",
    status: "Out for Delivery",
    courier: "RedX Express (Tracking: RX-889320)",
    estimatedDelivery: "Today, by 5:00 PM",
    shippingAddress: "House 42, Road 11, Banani, Dhaka",
    items: [
      {
        name: "Zotac Gaming GeForce RTX 5060 AMP",
        qty: 1,
        price: "৳45,999",
      },
      {
        name: "Redragon K522 RGB Mechanical Keyboard",
        qty: 1,
        price: "৳3,200",
      },
    ],
    steps: [
      {
        title: "Order Placed",
        date: "Oct 18, 10:30 AM",
        completed: true,
        current: false,
        desc: "Order successfully verified and confirmed.",
      },
      {
        title: "Processing & Packaging",
        date: "Oct 18, 02:15 PM",
        completed: true,
        current: false,
        desc: `Items packed securely at ${SITE_CONFIG.shortName} warehouse.`,
      },
      {
        title: "Shipped / Handed over to Courier",
        date: "Oct 19, 09:00 AM",
        completed: true,
        current: false,
        desc: "Dispatched via RedX logistics partner.",
      },
      {
        title: "Out for Delivery",
        date: "Today, 09:30 AM",
        completed: false,
        current: true,
        desc: "Courier rider is on the way to your delivery address.",
      },
      {
        title: "Delivered",
        date: "Pending",
        completed: false,
        current: false,
        desc: "Package handed over to recipient.",
      },
    ],
  },
  "TC-54320": {
    orderId: "TC-54320",
    date: "October 16, 2026",
    status: "Delivered",
    courier: "Steadfast Courier (Tracking: ST-442109)",
    estimatedDelivery: "Delivered on Oct 17, 2:30 PM",
    shippingAddress: "Sector 3, Uttara, Dhaka",
    items: [
      {
        name: "Apple MacBook Air M5 (16GB/512GB)",
        qty: 1,
        price: "৳135,000",
      },
    ],
    steps: [
      {
        title: "Order Placed",
        date: "Oct 16, 11:00 AM",
        completed: true,
        current: false,
        desc: "Order confirmed.",
      },
      {
        title: "Processing & Packaging",
        date: "Oct 16, 04:00 PM",
        completed: true,
        current: false,
        desc: "Quality check passed.",
      },
      {
        title: "Shipped",
        date: "Oct 17, 10:00 AM",
        completed: true,
        current: false,
        desc: "Dispatched.",
      },
      {
        title: "Out for Delivery",
        date: "Oct 17, 01:00 PM",
        completed: true,
        current: false,
        desc: "Out for delivery.",
      },
      {
        title: "Delivered",
        date: "Oct 17, 02:30 PM",
        completed: true,
        current: true,
        desc: "Successfully delivered to customer.",
      },
    ],
  },
}

function findProduct(productId: string | number): Product | undefined {
  return products.find((product) => String(product.id) === String(productId))
}

function getSubtotalFromItems(items: CouponItem[]): number {
  return items.reduce((sum, item) => {
    const product = findProduct(item.productId)
    if (!product) return sum
    return sum + product.price * Math.max(1, item.quantity)
  }, 0)
}

function calculateDiscount(coupon: MockCoupon, subtotal: number): number {
  if (coupon.type === "percent") {
    return Math.min(subtotal, Math.floor((subtotal * coupon.value) / 100))
  }
  return Math.min(subtotal, coupon.value)
}

function validateMockCoupon(
  code: string,
  subtotal: number
): CouponValidationResponse {
  const coupon = MOCK_COUPONS[code]

  if (!coupon) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      message: "Invalid coupon code",
    }
  }

  if (subtotal < coupon.minimumSubtotal) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      message: `This coupon requires a minimum order of ${formatBdt(coupon.minimumSubtotal)}.`,
      type: coupon.type,
      value: coupon.value,
      minimumSubtotal: coupon.minimumSubtotal,
    }
  }

  return {
    valid: true,
    code,
    discountAmount: calculateDiscount(coupon, subtotal),
    message: coupon.message,
    type: coupon.type,
    value: coupon.value,
    minimumSubtotal: coupon.minimumSubtotal,
  }
}

function readStoredMockOrders(): Record<string, OrderDetails> {
  if (typeof window === "undefined") return {}

  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.MOCK_ORDERS)
    if (!raw) return {}

    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object") return {}

    return parsed as Record<string, OrderDetails>
  } catch {
    return {}
  }
}

function saveMockOrder(order: OrderDetails): void {
  if (typeof window === "undefined") return

  try {
    const stored = readStoredMockOrders()
    stored[order.orderId.toUpperCase()] = order
    window.localStorage.setItem(
      STORAGE_KEYS.MOCK_ORDERS,
      JSON.stringify(stored)
    )
  } catch {
    // Storage can be unavailable (private mode / quota). Tracking mock orders
    // still works for the built-in examples; persistence is best-effort.
  }
}

function findMockOrder(orderNumber: string): OrderDetails | null {
  const normalized = orderNumber.trim().toUpperCase()
  const builtIn = MOCK_ORDERS[normalized]
  if (builtIn) return builtIn

  const stored = readStoredMockOrders()
  return stored[normalized] ?? null
}

function buildMockOrderNumber(): string {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `JH-${Math.floor(10000 + Math.random() * 90000)}`
    if (!findMockOrder(candidate)) return candidate
  }

  return `JH-${Date.now().toString().slice(-5)}`
}

function buildMockOrder(
  payload: CreateOrderPayload,
  orderNumber: string
): OrderDetails {
  const lines = payload.items.map((item) => {
    const product = findProduct(item.product_id)
    if (!product) {
      throw new ApiError(422, `Product ${item.product_id} is unavailable.`)
    }

    const quantity = Math.max(1, item.qty)
    return {
      product,
      quantity,
      lineTotal: product.price * quantity,
    }
  })

  const now = new Date()
  const date = now.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  return {
    orderId: orderNumber,
    date,
    status: "Confirmed",
    rawStatus: "confirmed",
    statusLabel: "Confirmed",
    courier: "Awaiting courier assignment",
    estimatedDelivery: "Within 2-3 business days",
    shippingAddress: payload.delivery_address,
    deliveryArea: payload.delivery_area,
    customerName: payload.customer_name,
    customerPhone: payload.customer_phone,
    customerEmail: payload.customer_email,
    items: lines.map((line) => ({
      name: line.product.title,
      qty: line.quantity,
      price: formatBdt(line.lineTotal),
      productId: line.product.id,
      variantId: null,
      unitPrice: line.product.price,
    })),
    subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
    deliveryCharge: 0,
    totalAmount: lines.reduce((s, l) => s + l.lineTotal, 0),
    steps: [
      {
        title: "Order Placed",
        date: `${now.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })}, ${now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        })}`,
        completed: true,
        current: false,
        desc: "Order received and confirmed.",
      },
      {
        title: "Confirmed",
        date: `${now.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })}, ${now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        })}`,
        completed: true,
        current: true,
        desc: "Order confirmed by our team.",
      },
      {
        title: "Processing & Packaging",
        date: "Pending",
        completed: false,
        current: false,
        desc: "Our team is preparing your items for dispatch.",
      },
      {
        title: "Shipped / Handed over to Courier",
        date: "Pending",
        completed: false,
        current: false,
        desc: "Your parcel will be handed to our delivery partner.",
      },
      {
        title: "Delivered",
        date: "Pending",
        completed: false,
        current: false,
        desc: "Package handed over to recipient.",
      },
    ],
  }
}

interface LiveShippingMethodDto {
  id?: unknown
  name?: unknown
  fee?: unknown
  base_fee?: unknown
  free_delivery?: unknown
  districts?: unknown
  is_fallback?: unknown
}

function normalizeShippingMethod(dto: unknown): ShippingMethod | null {
  if (!dto || typeof dto !== "object") return null
  const record = dto as LiveShippingMethodDto
  const name = typeof record.name === "string" ? record.name.trim() : ""
  if (!name) return null

  const id =
    typeof record.id === "number" || typeof record.id === "string"
      ? record.id
      : name
  const fee =
    typeof record.fee === "number" && Number.isFinite(record.fee)
      ? record.fee
      : null
  const baseFeeRaw =
    typeof record.base_fee === "number" && Number.isFinite(record.base_fee)
      ? record.base_fee
      : fee
  if (fee === null || baseFeeRaw === null) return null

  const freeDelivery = record.free_delivery === true
  const isFallback = record.is_fallback === true
  const districts = Array.isArray(record.districts)
    ? record.districts
        .filter((d): d is string => typeof d === "string")
        .map((d) => d.trim())
        .filter((d) => d.length > 0)
    : []

  return {
    id,
    name,
    fee,
    baseFee: baseFeeRaw,
    freeDelivery,
    districts,
    isFallback,
  }
}

function extractFreeAbove(meta: unknown): number | null {
  if (!meta || typeof meta !== "object") return null
  const record = meta as { free_above?: unknown }
  const value = record.free_above
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value
  }
  return null
}

/**
 * Returns available delivery methods/cities from live backend.
 * Live mode NEVER falls back to hardcoded fake rates on failure.
 */
export async function getShippingZones(): Promise<ShippingZonesResponse> {
  if (isMockMode()) return FALLBACK_SHIPPING_ZONES

  const response = await apiFetch<unknown>("/shipping/methods")
  const rawData = response.data
  const methodDtos = Array.isArray(rawData) ? rawData : []
  const methods = methodDtos
    .map(normalizeShippingMethod)
    .filter((method): method is ShippingMethod => method !== null)

  if (methods.length === 0) {
    throw new ApiError(502, "Shipping methods are unavailable right now.")
  }

  const freeShippingThreshold = extractFreeAbove(response.meta)

  return {
    freeShippingThreshold,
    methods,
    cities: buildCitiesFromShippingMethods(methods),
    source: "live",
  }
}

/**
 * Validates a coupon against the current cart items.
 * In mock mode SAVE10 and WELCOME500 are supported.
 */
export async function validateCoupon(
  payload: CouponValidationPayload
): Promise<CouponValidationResponse> {
  const code = payload.code.trim().toUpperCase()

  if (!isMockMode()) {
    const subtotal = payload.subtotal
    if (
      typeof subtotal !== "number" ||
      !Number.isFinite(subtotal) ||
      subtotal <= 0
    ) {
      return {
        valid: false,
        code,
        discountAmount: 0,
        message: "Cart subtotal is required to validate a coupon.",
      }
    }

    try {
      const response = await apiFetch<ApiCouponData>("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code, subtotal }),
      })
      const data = response.data
      const discountAmount =
        typeof data.discountAmount === "number" ? data.discountAmount : 0
      const valid = discountAmount >= 0 && (data.code ?? code).length > 0

      return {
        valid,
        code: data.code ?? code,
        discountAmount,
        message:
          data.message ?? (valid ? "Coupon applied" : "Invalid coupon code"),
        type: data.type,
        value: data.value,
        minimumSubtotal: data.minimumSubtotal,
      }
    } catch (error) {
      // Backend validation errors (e.g. invalid/expired coupon) should not crash checkout.
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.status === 409 || error.status === 422)
      ) {
        return {
          valid: false,
          code,
          discountAmount: 0,
          message: error.message || "Invalid coupon code",
        }
      }
      throw error
    }
  }

  const subtotal =
    typeof payload.subtotal === "number" && Number.isFinite(payload.subtotal)
      ? payload.subtotal
      : getSubtotalFromItems(payload.items)

  return validateMockCoupon(code, subtotal)
}

/**
 * Creates an order using product identifiers and quantities only.
 * The client never sends prices; mock mode calculates totals from the catalog.
 */
export async function createOrder(
  payload: CreateOrderPayload
): Promise<CreateOrderResponse> {
  if (!isMockMode()) {
    const response = await apiFetch<LiveOrderDto>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
      requiresAuth: false,
    })
    const order = adaptLiveOrder(response.data)
    return {
      orderNumber: order.orderId,
      status: order.statusLabel ?? order.status,
      subtotal: order.subtotal ?? 0,
      discountAmount: 0,
      shippingFee: order.deliveryCharge ?? 0,
      totalAmount: order.totalAmount ?? 0,
      paymentMethod: "cod",
      estimatedDelivery: order.estimatedDelivery,
    }
  }

  const subtotal = getSubtotalFromItems(
    payload.items.map((item) => ({
      productId: item.product_id,
      quantity: item.qty,
    }))
  )

  if (subtotal <= 0) {
    throw new ApiError(422, "One or more products are unavailable.")
  }

  const coupon = payload.coupon_code
    ? validateMockCoupon(payload.coupon_code.trim().toUpperCase(), subtotal)
    : null
  const discountAmount = coupon?.valid ? coupon.discountAmount : 0
  // Mock mode uses configured defaults (aligned with live values) and Inside Dhaka as baseline.
  const shippingFee =
    subtotal >= SITE_CONFIG.shipping.freeShippingThreshold
      ? 0
      : SITE_CONFIG.shipping.insideDhaka
  const totalAmount = subtotal - discountAmount + shippingFee

  const orderNumber = buildMockOrderNumber()
  const orderDetails = buildMockOrder(payload, orderNumber)
  saveMockOrder(orderDetails)

  return {
    orderNumber,
    status: "Confirmed",
    subtotal,
    discountAmount,
    shippingFee,
    totalAmount,
    paymentMethod: "cod",
    estimatedDelivery: orderDetails.estimatedDelivery,
  }
}

/**
 * Looks up an order by its human-readable order number.
 * Newly placed mock orders are persisted locally and remain trackable.
 */
export async function trackOrder(
  orderNumber: string,
  phone?: string
): Promise<OrderDetails> {
  const normalized = orderNumber.trim().toUpperCase()

  if (!isMockMode()) {
    if (!phone || !phone.trim()) {
      throw new ApiError(422, "Phone number is required to track this order.")
    }
    const response = await apiFetch<LiveOrderDto>(
      `/orders/track/${encodeURIComponent(normalized)}`,
      { query: { phone: phone.trim() } }
    )
    return adaptLiveOrder(response.data)
  }

  const order = findMockOrder(normalized)
  if (!order) {
    throw new ApiError(404, `No order found with ID "${normalized}".`)
  }

  return order
}

export async function cancelOrder(
  orderNumber: string,
  phone: string
): Promise<OrderDetails> {
  const normalized = orderNumber.trim().toUpperCase()
  if (!phone || !phone.trim()) {
    throw new ApiError(422, "Phone number is required to cancel this order.")
  }

  if (!isMockMode()) {
    const response = await apiFetch<LiveOrderDto>(
      `/orders/${encodeURIComponent(normalized)}/cancel`,
      {
        method: "POST",
        body: JSON.stringify({ phone: phone.trim() }),
        requiresAuth: false,
      }
    )
    return adaptLiveOrder(response.data)
  }

  // Mock mode: update local mock order if exists
  const existing = findMockOrder(normalized)
  if (!existing) {
    throw new ApiError(404, `No order found with ID "${normalized}".`)
  }
  const now = new Date()
  const cancelled: OrderDetails = {
    ...existing,
    status: "Cancelled",
    rawStatus: "cancelled",
    statusLabel: "Cancelled",
    steps: [
      {
        title: "Order Cancelled",
        date: `${now.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
        completed: true,
        current: true,
        desc: "This order was cancelled.",
      },
    ],
  }
  saveMockOrder(cancelled)
  return cancelled
}

export async function getMyOrders(): Promise<OrderDetails[]> {
  if (typeof window === "undefined") return []
  const token = getAuthToken()
  if (!token) return []

  if (isMockMode()) return []

  const response = await apiFetch<LiveOrderDto[]>("/orders", {
    method: "GET",
    requiresAuth: true,
  })
  const list = Array.isArray(response.data) ? response.data : []
  return list.map((item) => adaptLiveOrder(item))
}
