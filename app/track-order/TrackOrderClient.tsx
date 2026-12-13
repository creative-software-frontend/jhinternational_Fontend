"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import {
  FaTruck,
  FaSearch,
  FaCheckCircle,
  FaBox,
  FaClock,
  FaArrowRight,
  FaHeadset,
  FaExclamationCircle,
} from "react-icons/fa"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import BreadcrumbComponent from "@/components/BreadCrumb"
import { ApiError } from "@/lib/api/client"
import { trackOrder } from "@/lib/api/order.api"
import type { OrderDetails, OrderItem, TrackingStep } from "@/lib/data/types"

const DEMO_ORDER_IDS = ["TC-98421", "TC-54320"]

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export default function TrackOrderClient({
  initialOrderId,
}: {
  initialOrderId?: string
}) {
  const startingOrderId = initialOrderId?.trim() ?? ""
  const [orderIdInput, setOrderIdInput] = useState(startingOrderId)
  const [searchedOrder, setSearchedOrder] = useState<OrderDetails | null>(null)
  const [hasSearched, setHasSearched] = useState(Boolean(startingOrderId))
  const [isLoading, setIsLoading] = useState(Boolean(startingOrderId))
  const [errorMessage, setErrorMessage] = useState("")

  useEffect(() => {
    if (!startingOrderId) return

    let active = true

    const lookup = async () => {
      try {
        const order = await trackOrder(startingOrderId)
        if (!active) return
        setSearchedOrder(order)
        setErrorMessage("")
      } catch (error) {
        if (!active) return
        setSearchedOrder(null)
        setErrorMessage(
          getErrorMessage(error, "Could not load this order right now.")
        )
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void lookup()

    return () => {
      active = false
    }
  }, [startingOrderId])

  const runSearch = async (rawOrderId: string) => {
    const trimmed = rawOrderId.trim()

    if (!trimmed) {
      setSearchedOrder(null)
      setErrorMessage("Please enter an order ID.")
      setHasSearched(true)
      return
    }

    setIsLoading(true)
    setErrorMessage("")

    try {
      const order = await trackOrder(trimmed)
      setSearchedOrder(order)
    } catch (error) {
      setSearchedOrder(null)
      setErrorMessage(
        getErrorMessage(error, "Could not load this order right now.")
      )
    } finally {
      setHasSearched(true)
      setIsLoading(false)
    }
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void runSearch(orderIdInput)
  }

  const handleDemoSearch = (orderId: string) => {
    setOrderIdInput(orderId)
    void runSearch(orderId)
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-10">
        {/* Breadcrumb & Header */}
        <div className="space-y-4 border-b border-border pb-6">
          <BreadcrumbComponent
            urlList={[{ name: "Track Your Order", url: null, active: true }]}
          />

          <div className="mx-auto max-w-xl space-y-3 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold tracking-wider text-primary uppercase">
              <FaTruck className="text-xs" /> Live Shipment Status
            </div>
            <h1 className="font-heading text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
              Track Your Package
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Enter your Order ID below to check real-time delivery updates.
            </p>

            {/* Search Form */}
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-3 pt-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                  <FaSearch className="text-xs" />
                </span>
                <input
                  type="text"
                  placeholder="Enter Order ID (e.g., TC-98421)..."
                  value={orderIdInput}
                  onChange={(event) => setOrderIdInput(event.target.value)}
                  required
                  className="w-full rounded-xl border border-border bg-card py-3 pr-4 pl-10 text-xs text-foreground shadow-sm transition-all placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
                />
              </div>
              <Button
                type="submit"
                disabled={isLoading}
                className="shrink-0 px-6 py-3 text-xs font-bold sm:text-sm"
              >
                {isLoading ? "Tracking..." : "Track Order"}
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
              <span>Try a demo order:</span>
              {DEMO_ORDER_IDS.map((orderId) => (
                <button
                  key={orderId}
                  type="button"
                  onClick={() => handleDemoSearch(orderId)}
                  className="font-bold text-foreground underline-offset-2 hover:text-primary hover:underline"
                >
                  {orderId}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search Results Display */}
        {hasSearched && searchedOrder && (
          <div className="space-y-8 rounded-2xl border border-border bg-card p-6 shadow-md sm:p-8">
            {/* Order Overview Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <span className="text-xs font-bold text-muted-foreground">
                  Order Reference
                </span>
                <h2 className="font-heading text-lg font-black text-foreground sm:text-xl">
                  {searchedOrder.orderId}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Placed on {searchedOrder.date}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge className="bg-primary/80 px-3 py-1 text-xs font-bold text-primary-foreground">
                  {searchedOrder.status}
                </Badge>
              </div>
            </div>

            {/* Courier & Delivery Info */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-border/50 bg-muted/30 p-5 sm:grid-cols-2">
              <div className="space-y-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <FaTruck className="text-xs text-primary" /> Courier Partner
                </span>
                <p className="text-xs font-extrabold text-foreground sm:text-sm">
                  {searchedOrder.courier}
                </p>
              </div>
              <div className="space-y-1">
                <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <FaClock className="text-xs text-primary" /> Estimated
                  Delivery
                </span>
                <p className="text-xs font-extrabold text-foreground sm:text-sm">
                  {searchedOrder.estimatedDelivery}
                </p>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <FaBox className="text-xs text-primary" /> Shipping Address
                </span>
                <p className="text-xs font-extrabold text-foreground sm:text-sm">
                  {searchedOrder.shippingAddress}
                </p>
              </div>
            </div>

            {/* Vertical Timeline Steps */}
            <div className="space-y-6 pt-2">
              <h3 className="text-sm font-extrabold text-foreground sm:text-base">
                Shipment Progress Timeline
              </h3>

              <div className="relative space-y-6 before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-border">
                {searchedOrder.steps.map((step: TrackingStep, idx: number) => (
                  <div
                    key={`${step.title}-${idx}`}
                    className="relative flex items-start gap-4 pl-8"
                  >
                    {/* Step Icon Indicator */}
                    <span
                      className={`absolute left-0 flex h-7 w-7 shrink-0 -translate-x-1/2 items-center justify-center rounded-full text-xs font-bold shadow-sm ${
                        step.completed
                          ? "bg-primary text-primary-foreground"
                          : step.current
                            ? "animate-pulse border-2 border-primary bg-primary/20 text-primary"
                            : "border border-border bg-muted text-muted-foreground"
                      }`}
                    >
                      {step.completed ? (
                        <FaCheckCircle className="text-xs" />
                      ) : (
                        idx + 1
                      )}
                    </span>

                    <div className="flex-1 space-y-1 rounded-xl border border-border/50 bg-muted/20 p-4">
                      <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                        <h4
                          className={`text-xs font-extrabold sm:text-sm ${step.current ? "text-primary" : "text-foreground"}`}
                        >
                          {step.title}
                        </h4>
                        <span className="font-mono text-xs text-muted-foreground">
                          {step.date}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ordered Items Summary */}
            <div className="space-y-3 border-t border-border pt-4">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-foreground sm:text-base">
                <FaBox className="text-xs text-primary" /> Ordered Items (
                {searchedOrder.items.length})
              </h3>
              <div className="space-y-2">
                {searchedOrder.items.map((item: OrderItem, idx: number) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between rounded-xl bg-muted/30 px-4 py-3 text-xs sm:text-sm"
                  >
                    <span className="font-bold text-foreground">
                      {item.name}{" "}
                      <span className="text-muted-foreground">x{item.qty}</span>
                    </span>
                    <span className="font-black text-primary">
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {hasSearched && !isLoading && !searchedOrder && (
          <div className="space-y-3 rounded-2xl border border-border bg-card py-16 text-center shadow-sm">
            <FaExclamationCircle className="mx-auto text-3xl text-destructive" />
            <p className="text-base font-bold">
              {errorMessage ||
                `No order found with ID "${orderIdInput.trim()}"`}
            </p>
            <p className="text-xs text-muted-foreground">
              Please check your order ID and try again. (Tip: Try entering{" "}
              <span className="font-bold text-foreground">TC-98421</span>)
            </p>
          </div>
        )}

        {/* Support Footer CTA */}
        <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:p-8">
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-primary sm:justify-start">
              <FaHeadset /> Delivery queries?
            </div>
            <h3 className="font-heading text-base font-black sm:text-lg">
              Need help with your delivery or order status?
            </h3>
            <p className="text-xs text-muted-foreground">
              Our support team is available every day to assist you.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/faq">
              <Button variant="outline" className="text-xs font-bold">
                View FAQ
              </Button>
            </Link>
            <Link href="/stores">
              <Button className="gap-2 text-xs font-bold">
                <span>Visit Store</span>
                <FaArrowRight className="text-xs" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
