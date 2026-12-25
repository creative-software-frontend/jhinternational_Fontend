import type { OrderDetails, TrackingStep } from "@/lib/data/types"
import { formatBdt } from "@/lib/utils/format"

export interface LiveOrderItemDto {
  product_id: number | string
  variant_id?: number | string | null
  product_name: string
  quantity: number
  unit_price: number
  line_total: number
}

export interface LiveOrderDto {
  order_number: string
  order_date: string
  order_status: string
  order_status_label?: string | null
  payment_status?: string | null
  customer_name: string
  customer_phone: string
  customer_email?: string | null
  delivery_area: string
  delivery_address: string
  items: LiveOrderItemDto[]
  subtotal: number
  delivery_charge: number
  total_amount: number
  tracking_code?: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function toStringOrEmpty(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

export function formatStatusLabel(rawStatus: string): string {
  const key = rawStatus.trim().toLowerCase()
  if (!key) return "Unknown"
  const known: Record<string, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
    pickup_cancelled: "Pickup Cancelled",
    in_review: "In Review",
    hold: "On Hold",
  }
  if (known[key]) return known[key]
  return rawStatus.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

function buildTimelineSteps(rawStatus: string, orderDate = ""): TrackingStep[] {
  const status = rawStatus.trim().toLowerCase()
  const base: TrackingStep[] = [
    {
      title: "Order Placed",
      date: orderDate || "Completed",
      completed: false,
      current: false,
      desc: "Order received.",
    },
    {
      title: "Confirmed",
      date: "Pending",
      completed: false,
      current: false,
      desc: "Order confirmed by our team.",
    },
    {
      title: "Processing",
      date: "Pending",
      completed: false,
      current: false,
      desc: "Items are being prepared for dispatch.",
    },
    {
      title: "Shipped",
      date: "Pending",
      completed: false,
      current: false,
      desc: "Handed over to delivery partner.",
    },
    {
      title: "Out for Delivery",
      date: "Pending",
      completed: false,
      current: false,
      desc: "Courier rider is on the way.",
    },
    {
      title: "Delivered",
      date: "Pending",
      completed: false,
      current: false,
      desc: "Package delivered successfully.",
    },
  ]

  if (status === "cancelled" || status === "pickup_cancelled") {
    return [
      {
        title: "Order Cancelled",
        date: "Now",
        completed: true,
        current: true,
        desc: "This order was cancelled.",
      },
    ]
  }

  const order: string[] = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "out_for_delivery",
    "delivered",
  ]
  const idx = order.indexOf(status)

  if (idx === -1) {
    return [
      {
        title: "Order Placed",
        date: orderDate || "Completed",
        completed: true,
        current: false,
        desc: "Order received.",
      },
      {
        title: formatStatusLabel(rawStatus),
        date: "Now",
        completed: false,
        current: true,
        desc: "Current status from courier/system.",
      },
    ]
  }

  return base.map((step, i) => {
    const isCurrent = i === idx
    const isDeliveredCurrent = isCurrent && status === "delivered"
    const completed = i < idx || isDeliveredCurrent

    let date = "Pending"
    if (i === 0) {
      date = orderDate || "Completed"
    } else if (completed) {
      date = "Completed"
    } else if (isCurrent) {
      date = "In Progress"
    }

    return {
      ...step,
      date,
      completed,
      current: isCurrent,
    }
  })
}

export function adaptLiveOrder(raw: LiveOrderDto | OrderDetails): OrderDetails {
  // If already looks like normalized OrderDetails (has orderId and steps), pass through.
  if (
    isRecord(raw) &&
    typeof (raw as OrderDetails).orderId === "string" &&
    Array.isArray((raw as OrderDetails).steps)
  ) {
    return raw as OrderDetails
  }

  const dto = raw as LiveOrderDto
  const rawStatus = toStringOrEmpty(dto.order_status) || "pending"
  const statusLabel =
    toStringOrEmpty(dto.order_status_label) || formatStatusLabel(rawStatus)
  const orderDate = toStringOrEmpty(dto.order_date)

  const items = Array.isArray(dto.items)
    ? dto.items.map((item) => ({
        name: toStringOrEmpty(item.product_name) || "Item",
        qty: toNumber(item.quantity, 1),
        price: formatBdt(toNumber(item.line_total, 0)),
        productId: item.product_id,
        variantId: item.variant_id ?? null,
        unitPrice: toNumber(item.unit_price, 0),
      }))
    : []

  const steps = buildTimelineSteps(rawStatus, orderDate)
  const courier = dto.tracking_code
    ? `Tracking: ${dto.tracking_code}`
    : "Awaiting courier assignment"

  const adapted: OrderDetails = {
    orderId: toStringOrEmpty(dto.order_number),
    date: orderDate,
    status: statusLabel,
    rawStatus,
    statusLabel,
    paymentStatus: toStringOrEmpty(dto.payment_status) || undefined,
    courier,
    estimatedDelivery: "",
    shippingAddress: [
      toStringOrEmpty(dto.delivery_address),
      toStringOrEmpty(dto.delivery_area),
    ]
      .filter(Boolean)
      .join(", "),
    items,
    steps,
    customerName: toStringOrEmpty(dto.customer_name) || undefined,
    customerPhone: toStringOrEmpty(dto.customer_phone) || undefined,
    customerEmail: toStringOrEmpty(dto.customer_email) || undefined,
    deliveryArea: toStringOrEmpty(dto.delivery_area) || undefined,
    subtotal: toNumber(dto.subtotal, 0),
    deliveryCharge: toNumber(dto.delivery_charge, 0),
    totalAmount: toNumber(dto.total_amount, 0),
    trackingCode: toStringOrEmpty(dto.tracking_code) || undefined,
  }

  return adapted
}
