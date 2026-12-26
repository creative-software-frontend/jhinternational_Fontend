import { describe, expect, it } from "vitest"
import {
  adaptLiveOrder,
  formatStatusLabel,
} from "@/lib/api/adapters/order.adapter"
import type { LiveOrderDto } from "@/lib/api/adapters/order.adapter"

describe("formatStatusLabel", () => {
  it("maps known statuses", () => {
    expect(formatStatusLabel("pending")).toBe("Pending")
    expect(formatStatusLabel("pickup_cancelled")).toBe("Pickup Cancelled")
    expect(formatStatusLabel("in_review")).toBe("In Review")
    expect(formatStatusLabel("hold")).toBe("On Hold")
  })

  it("falls back to title-cased raw status", () => {
    expect(formatStatusLabel("custom_status")).toBe("Custom Status")
  })
})

describe("adaptLiveOrder", () => {
  it("adapts a real-style order payload with variant and tracking code", () => {
    const raw: LiveOrderDto = {
      order_number: "OD261215-1",
      order_date: "2026-12-15 11:47:05",
      order_status: "pickup_cancelled",
      order_status_label: null,
      payment_status: "unpaid",
      customer_name: "Test User",
      customer_phone: "01712345678",
      customer_email: "test@example.com",
      delivery_area: "Dhaka",
      delivery_address: "Test address, Dhaka",
      items: [
        {
          product_id: 8,
          variant_id: 57,
          product_name: "boys-juta - White / S",
          quantity: 1,
          unit_price: 2500,
          line_total: 2500,
        },
      ],
      subtotal: 2500,
      delivery_charge: 80,
      total_amount: 2580,
      tracking_code: "RX-889320",
    }

    const order = adaptLiveOrder(raw)

    expect(order.orderId).toBe("OD261215-1")
    expect(order.status).toBe("Pickup Cancelled")
    expect(order.rawStatus).toBe("pickup_cancelled")
    expect(order.trackingCode).toBe("RX-889320")
    expect(order.courier).toContain("RX-889320")
    expect(order.subtotal).toBe(2500)
    expect(order.deliveryCharge).toBe(80)
    expect(order.totalAmount).toBe(2580)
    expect(order.items[0]?.variantId).toBe(57)
    expect(order.items[0]?.price).toContain("2,500")
  })

  it("uses provided status label when present", () => {
    const raw: LiveOrderDto = {
      order_number: "OD1",
      order_date: "2026-01-01 00:00:00",
      order_status: "cancelled",
      order_status_label: "Cancelled by User",
      payment_status: "unpaid",
      customer_name: "A",
      customer_phone: "01700000000",
      customer_email: null,
      delivery_area: "Dhaka",
      delivery_address: "Addr",
      items: [],
      subtotal: 0,
      delivery_charge: 0,
      total_amount: 0,
      tracking_code: null,
    }
    const order = adaptLiveOrder(raw)
    expect(order.status).toBe("Cancelled by User")
    expect(order.courier).toBe("Awaiting courier assignment")
  })
  it("updates timeline step dates honestly for confirmed orders", () => {
    const raw: LiveOrderDto = {
      order_number: "OD2",
      order_date: "2026-12-20 10:00:00",
      order_status: "confirmed",
      customer_name: "A",
      customer_phone: "01700000000",
      delivery_area: "Dhaka",
      delivery_address: "Addr",
      items: [],
      subtotal: 100,
      delivery_charge: 80,
      total_amount: 180,
    }
    const order = adaptLiveOrder(raw)
    expect(order.steps[0]).toMatchObject({
      title: "Order Placed",
      date: "2026-12-20 10:00:00",
      completed: true,
      current: false,
    })
    expect(order.steps[1]).toMatchObject({
      title: "Confirmed",
      date: "In Progress",
      completed: false,
      current: true,
    })
    expect(order.steps[2]).toMatchObject({
      title: "Processing",
      date: "Pending",
      completed: false,
      current: false,
    })
  })

  it("marks delivered step as completed", () => {
    const raw: LiveOrderDto = {
      order_number: "OD3",
      order_date: "2026-12-20 10:00:00",
      order_status: "delivered",
      customer_name: "A",
      customer_phone: "01700000000",
      delivery_area: "Dhaka",
      delivery_address: "Addr",
      items: [],
      subtotal: 100,
      delivery_charge: 80,
      total_amount: 180,
    }
    const order = adaptLiveOrder(raw)
    const last = order.steps.at(-1)
    expect(last).toMatchObject({
      title: "Delivered",
      date: "Completed",
      completed: true,
      current: true,
    })
  })
})
