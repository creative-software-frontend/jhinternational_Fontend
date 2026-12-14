import { ApiError, apiFetch, isMockMode } from "@/lib/api/client"
import { SITE_CONFIG } from "@/lib/config/site.config"
import { formatBdt, products } from "@/lib/data/products.data"
import type { OrderDetails, Product } from "@/lib/data/types"
import { STORAGE_KEYS } from "@/lib/storageKeys"

export type ShippingZone = "inside-dhaka" | "outside-dhaka"
export type PaymentMethod = "cod" | "bkash" | "ssl" | "upay"

export interface ShippingZoneCity {
  id: string
  name: string
  areas: string[]
  shippingZone: ShippingZone
}

export interface ShippingZonesResponse {
  freeShippingThreshold: number
  cities: ShippingZoneCity[]
}

export interface CouponItem {
  productId: string | number
  quantity: number
}

export interface CouponValidationPayload {
  code: string
  items: CouponItem[]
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
  productId: string | number
  quantity: number
}

export interface CreateOrderCustomer {
  name: string
  phone: string
  email?: string
  address: string
  city: string
  area: string
  note?: string
}

export interface CreateOrderPayload {
  customer: CreateOrderCustomer
  shippingMethod: ShippingZone
  paymentMethod: PaymentMethod
  items: CreateOrderItem[]
  couponCode?: string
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

interface ApiCreateOrderData {
  orderNumber?: string
  orderId?: string
  status: string
  subtotal: number
  discountAmount?: number
  shippingFee?: number
  total?: number
  totalAmount?: number
  paymentMethod?: PaymentMethod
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
    shippingZone: "outside-dhaka",
    areas: ["Chashara", "Fatullah", "Siddhirganj", "Rupganj", "Araihazar"],
  },
]

export const FALLBACK_SHIPPING_ZONES: ShippingZonesResponse = {
  freeShippingThreshold: SITE_CONFIG.shipping.freeShippingThreshold,
  cities: BD_SHIPPING_CITIES,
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

function getCityName(cityId: string): string {
  return BD_SHIPPING_CITIES.find((city) => city.id === cityId)?.name ?? cityId
}

function getAreaName(cityId: string, area: string): string {
  const city = BD_SHIPPING_CITIES.find((item) => item.id === cityId)
  return area || city?.areas[0] || area
}

function buildMockOrder(
  payload: CreateOrderPayload,
  orderNumber: string
): OrderDetails {
  const lines = payload.items.map((item) => {
    const product = findProduct(item.productId)
    if (!product) {
      throw new ApiError(422, `Product ${item.productId} is unavailable.`)
    }

    const quantity = Math.max(1, item.quantity)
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
    courier: "Awaiting courier assignment",
    estimatedDelivery: "Within 2-3 business days",
    shippingAddress: `${payload.customer.address}, ${getAreaName(
      payload.customer.city,
      payload.customer.area
    )}, ${getCityName(payload.customer.city)}`,
    items: lines.map((line) => ({
      name: line.product.title,
      qty: line.quantity,
      price: formatBdt(line.lineTotal),
    })),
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
        title: "Processing & Packaging",
        date: "Pending",
        completed: false,
        current: true,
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
        title: "Out for Delivery",
        date: "Pending",
        completed: false,
        current: false,
        desc: "Courier rider will contact you before delivery.",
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

/**
 * Returns the available delivery cities and their areas.
 * Falls back to the local Bangladesh dataset when the API is not configured.
 */
export async function getShippingZones(): Promise<ShippingZonesResponse> {
  if (isMockMode()) return FALLBACK_SHIPPING_ZONES

  // Live backend currently does not expose /shipping/methods or /shipping/zones
  // (returns 404 as of this integration). Use local BD delivery config to keep
  // checkout functional; switch to /shipping/methods once deployed.
  return FALLBACK_SHIPPING_ZONES
}

/**
 * Validates a coupon against the current cart items.
 * In mock mode SAVE10 and WELCOME500 are supported.
 */
export async function validateCoupon(
  payload: CouponValidationPayload
): Promise<CouponValidationResponse> {
  const code = payload.code.trim().toUpperCase()
  const subtotal = getSubtotalFromItems(payload.items)

  if (!isMockMode()) {
    try {
      const response = await apiFetch<ApiCouponData>("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code, subtotal }),
      })
      const data = response.data
      const discountAmount = typeof data.discountAmount === "number" ? data.discountAmount : 0
      const valid = discountAmount >= 0 && (data.code ?? code).length > 0

      return {
        valid,
        code: data.code ?? code,
        discountAmount,
        message: data.message ?? (valid ? "Coupon applied" : "Invalid coupon code"),
        type: data.type,
        value: data.value,
        minimumSubtotal: data.minimumSubtotal,
      }
    } catch (error) {
      // Backend validation errors (e.g. invalid/expired coupon) should not crash checkout.
      if (error instanceof ApiError && (error.status === 404 || error.status === 409 || error.status === 422)) {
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
    const response = await apiFetch<ApiCreateOrderData>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
      // TODO(backend): enable when /orders requires auth on live.
      requiresAuth: false,
    })
    const data = response.data
    const orderNumber = data.orderNumber ?? data.orderId

    if (!orderNumber) {
      throw new ApiError(500, "Order number missing from API response.")
    }

    return {
      orderNumber,
      status: data.status,
      subtotal: data.subtotal,
      discountAmount: data.discountAmount ?? 0,
      shippingFee: data.shippingFee ?? 0,
      totalAmount: data.totalAmount ?? data.total ?? data.subtotal,
      paymentMethod: data.paymentMethod ?? payload.paymentMethod,
      paymentUrl: data.paymentUrl,
      estimatedDelivery: data.estimatedDelivery,
    }
  }

  const subtotal = getSubtotalFromItems(
    payload.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }))
  )

  if (subtotal <= 0) {
    throw new ApiError(422, "One or more products are unavailable.")
  }

  const coupon = payload.couponCode
    ? validateMockCoupon(payload.couponCode.trim().toUpperCase(), subtotal)
    : null
  const discountAmount = coupon?.valid ? coupon.discountAmount : 0
  const shippingFee =
    subtotal >= SITE_CONFIG.shipping.freeShippingThreshold
      ? 0
      : payload.shippingMethod === "inside-dhaka"
        ? SITE_CONFIG.shipping.insideDhaka
        : SITE_CONFIG.shipping.outsideDhaka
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
    paymentMethod: payload.paymentMethod,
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
    // Live mode must never serve mock TC-* orders.
    const response = await apiFetch<OrderDetails>(
      `/orders/track/${encodeURIComponent(normalized)}`,
      { query: phone ? { phone } : undefined }
    )
    return response.data
  }

  const order = findMockOrder(normalized)
  if (!order) {
    throw new ApiError(404, `No order found with ID "${normalized}".`)
  }

  return order
}
