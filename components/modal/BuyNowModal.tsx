"use client"

import { useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  FaShoppingBag,
  FaPlus,
  FaMinus,
  FaCheckCircle,
  FaShieldAlt,
  FaMapMarkerAlt,
  FaEnvelope,
  FaPhoneAlt,
  FaUser,
} from "react-icons/fa"
import { useShop } from "@/context/ShopContext"
import { useAuth, type User } from "@/context/AuthContext"
import type { BuyNowProduct } from "@/hooks/useCartState"
import { formatBdt } from "@/lib/utils/format"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { ApiError, isMockMode } from "@/lib/api/client"
import {
  createOrder,
  getShippingZones,
  FALLBACK_SHIPPING_ZONES,
  calculateShippingFee,
  resolveShippingMethodForCity,
  type CreateOrderPayload,
  type CreateOrderResponse,
  type ShippingZonesResponse,
} from "@/lib/api/order.api"

const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const OTHER_CITY_VALUE = "__other__"

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status >= 500 || error.message.trim() === "Server Error") {
      return fallback
    }
    return error.message
  }
  if (
    error instanceof Error &&
    error.message.trim() &&
    error.message.trim() !== "Server Error"
  ) {
    return error.message
  }
  return fallback
}

export default function BuyNowModal() {
  const { isBuyNowOpen, buyNowProduct, closeBuyNow } = useShop()
  const { user } = useAuth()

  const [orderError, setOrderError] = useState("")
  const [placedOrder, setPlacedOrder] = useState<{
    order: CreateOrderResponse
    phone: string
  } | null>(null)

  const resetState = () => {
    setOrderError("")
    setPlacedOrder(null)
  }

  const handleClose = () => {
    closeBuyNow()
    resetState()
  }

  const handlePlaceOrder = async (payload: CreateOrderPayload) => {
    setOrderError("")
    try {
      const order = await createOrder(payload)
      if (order.paymentUrl) {
        window.location.assign(order.paymentUrl)
        return
      }
      setPlacedOrder({ order, phone: payload.customer_phone })
    } catch (error) {
      setOrderError(
        getErrorMessage(
          error,
          "We could not place your order. Please try again."
        )
      )
    }
  }

  if (!buyNowProduct) return null

  const headerTitle = placedOrder ? "Order Confirmed" : "Express Checkout"

  return (
    <Dialog
      open={isBuyNowOpen}
      onOpenChange={(open) => {
        if (!open) handleClose()
      }}
    >
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg flex-col overflow-x-hidden overflow-y-auto rounded-2xl border border-border bg-card p-0 shadow-2xl sm:max-w-lg">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border bg-muted/40 px-6 py-4 pr-12">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <FaShoppingBag className="text-xs" />
            </div>
            <DialogTitle className="font-heading text-sm font-extrabold text-foreground sm:text-base">
              {headerTitle}
            </DialogTitle>
          </div>
          <DialogDescription className="sr-only">
            {placedOrder
              ? "Your order has been placed successfully."
              : "Complete your purchase quickly with cash on delivery."}
          </DialogDescription>
        </DialogHeader>

        {placedOrder ? (
          <BuyNowSuccess
            order={placedOrder.order}
            phone={placedOrder.phone}
            onClose={handleClose}
          />
        ) : (
          <BuyNowForm
            key={`${buyNowProduct.id}-${buyNowProduct.quantity}-${
              user?.id ?? "guest"
            }`}
            product={buyNowProduct}
            user={user}
            orderError={orderError}
            onPlaceOrder={handlePlaceOrder}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function BuyNowForm({
  product,
  user,
  orderError,
  onPlaceOrder,
}: {
  product: BuyNowProduct
  user: User | null
  orderError: string
  onPlaceOrder: (payload: CreateOrderPayload) => Promise<void>
}) {
  const [quantity, setQuantity] = useState(product.quantity)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [validationError, setValidationError] = useState("")
  const mockMode = isMockMode()
  const [zones, setZones] = useState<ShippingZonesResponse>(
    mockMode
      ? FALLBACK_SHIPPING_ZONES
      : {
          freeShippingThreshold: null,
          methods: [],
          cities: FALLBACK_SHIPPING_ZONES.cities,
          source: "live",
        }
  )
  const [shippingState, setShippingState] = useState<
    "loading" | "ready" | "error"
  >(mockMode ? "ready" : "loading")
  const [cityId, setCityId] = useState(
    mockMode ? (FALLBACK_SHIPPING_ZONES.cities[0]?.id ?? "") : ""
  )
  const [customCity, setCustomCity] = useState("")
  const [area, setArea] = useState("")

  const identifier = user?.identifier?.trim() ?? ""
  const [name, setName] = useState(user?.name ?? "")
  const [phone, setPhone] = useState(
    BD_PHONE_REGEX.test(identifier) ? identifier : ""
  )
  const [email, setEmail] = useState(identifier.includes("@") ? identifier : "")
  const [address, setAddress] = useState("")

  useEffect(() => {
    if (mockMode) return

    let active = true
    getShippingZones()
      .then((data) => {
        if (!active) return
        setZones(data)
        setShippingState("ready")
        setCityId((prev) => {
          if (prev && data.cities.some((city) => city.id === prev)) return prev
          return data.cities[0]?.id ?? ""
        })
      })
      .catch(() => {
        if (!active) return
        setZones((prev) => ({
          freeShippingThreshold: null,
          methods: [],
          cities:
            prev.cities.length > 0
              ? prev.cities
              : FALLBACK_SHIPPING_ZONES.cities,
          source: "live",
        }))
        setShippingState("error")
      })

    return () => {
      active = false
    }
  }, [mockMode])

  const selectedCity = zones.cities.find((city) => city.id === cityId)
  const isOtherCity = cityId === OTHER_CITY_VALUE
  const cityNameForMatch = isOtherCity
    ? customCity.trim()
    : (selectedCity?.name ?? "")
  const areaOptions = selectedCity?.areas ?? []
  const shouldShowAreaSelect = !isOtherCity && areaOptions.length > 0
  const hasFallbackMethod =
    zones.methods.some((method) => method.isFallback) ||
    shippingState === "error"

  const matchedMethod = resolveShippingMethodForCity(
    cityNameForMatch,
    zones.methods
  )

  const subtotal = product.price * quantity
  const shippingFee =
    !cityNameForMatch || shippingState === "error"
      ? null
      : calculateShippingFee({
          method: matchedMethod,
          subtotal,
          freeShippingThreshold: zones.freeShippingThreshold,
        })

  const totalPayable = subtotal + (shippingFee ?? 0)

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, prev + delta))
  }

  const handleCityChange = (nextCityId: string) => {
    setCityId(nextCityId)
    setCustomCity("")
    setArea("")
  }

  const handleSubmitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError("")

    const trimmedName = name.trim()
    const trimmedPhone = phone.trim()
    const trimmedEmail = email.trim()
    const trimmedAddress = address.trim()
    const trimmedCustomCity = customCity.trim()
    const trimmedArea = area.trim()

    if (trimmedName.length < 2) {
      setValidationError("Please enter your full name.")
      return
    }
    if (!BD_PHONE_REGEX.test(trimmedPhone)) {
      setValidationError("Enter a valid Bangladeshi mobile number.")
      return
    }
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      setValidationError("Enter a valid email address.")
      return
    }
    if (!cityId) {
      setValidationError("Please select a delivery city/district.")
      return
    }
    if (isOtherCity && !trimmedCustomCity) {
      setValidationError("Please enter your district/city name.")
      return
    }
    if (!trimmedArea) {
      setValidationError("Please enter/select a delivery area or thana.")
      return
    }
    if (trimmedAddress.length < 5) {
      setValidationError("Enter a detailed delivery address.")
      return
    }

    const cityLabel = isOtherCity
      ? trimmedCustomCity
      : (selectedCity?.name ?? "")
    const deliveryArea = `${cityLabel}, ${trimmedArea}`.trim()
    const payload: CreateOrderPayload = {
      customer_name: trimmedName,
      customer_phone: trimmedPhone,
      customer_email: trimmedEmail || undefined,
      delivery_area: deliveryArea,
      delivery_address: trimmedAddress,
      items: [
        {
          product_id: product.id,
          ...(product.variantId !== undefined && product.variantId !== null
            ? { variant_id: product.variantId }
            : {}),
          qty: quantity,
        },
      ],
    }

    setIsSubmitting(true)
    try {
      await onPlaceOrder(payload)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmitOrder} className="w-full min-w-0 space-y-5 p-6">
      <div className="flex w-full min-w-0 items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
        <div className="flex h-16 w-16 min-w-0 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-1">
          <Image
            width={300}
            height={300}
            src={product.image}
            alt={product.name}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="w-full min-w-0 grow">
          <h4 className="font-heading line-clamp-2 text-xs font-bold break-words text-foreground">
            {product.name}
          </h4>
          {product.variantName ? (
            <p className="truncate text-[10px] text-muted-foreground">
              {product.variantName}
            </p>
          ) : null}
          <p className="truncate text-[10px] text-muted-foreground">
            {product.spec}
          </p>
          <div className="mt-1 flex w-full min-w-0 items-center justify-between">
            <span className="text-xs font-extrabold text-primary">
              {formatBdt(product.price)}
            </span>

            <div className="flex min-w-0 shrink-0 items-center overflow-hidden rounded-lg border border-border bg-background">
              <button
                type="button"
                onClick={() => handleQuantityChange(-1)}
                className="px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <FaMinus />
              </button>
              <span className="px-2.5 py-1 text-xs font-bold text-foreground">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => handleQuantityChange(1)}
                className="px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <FaPlus />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full min-w-0 space-y-3">
        <h5 className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
          Shipping Information
        </h5>

        <div className="w-full min-w-0 space-y-2.5">
          <div className="relative w-full min-w-0">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex min-w-0 items-center pl-3 text-muted-foreground">
              <FaUser className="text-xs" />
            </span>
            <Input
              type="text"
              required
              aria-label="Full name"
              placeholder="Full Name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="relative w-full min-w-0">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex min-w-0 items-center pl-3 text-muted-foreground">
              <FaPhoneAlt className="text-xs" />
            </span>
            <Input
              type="tel"
              required
              aria-label="Phone number"
              placeholder="Phone Number (e.g. 017xxxxxxxx)"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="relative w-full min-w-0">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex min-w-0 items-center pl-3 text-muted-foreground">
              <FaEnvelope className="text-xs" />
            </span>
            <Input
              type="email"
              aria-label="Email address (optional)"
              placeholder="Email Address (Optional)"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="w-full min-w-0 space-y-1">
              <Label htmlFor="buy-now-city" className="text-[10px] font-bold">
                City / District
              </Label>
              <select
                id="buy-now-city"
                value={cityId}
                onChange={(event) => handleCityChange(event.target.value)}
                className="flex h-9 w-full min-w-0 rounded-md border border-border bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <option value="">
                  {shippingState === "loading"
                    ? "Loading areas..."
                    : "Select city/district"}
                </option>
                {zones.cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
                {hasFallbackMethod && (
                  <option value={OTHER_CITY_VALUE}>
                    Other District (Outside Dhaka)
                  </option>
                )}
              </select>
            </div>

            <div className="w-full min-w-0 space-y-1">
              <Label htmlFor="buy-now-area" className="text-[10px] font-bold">
                {shouldShowAreaSelect ? "Area" : "Area / Thana"}
              </Label>
              {shouldShowAreaSelect ? (
                <select
                  id="buy-now-area"
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  disabled={!cityId}
                  className="flex h-9 w-full min-w-0 rounded-md border border-border bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">Select area</option>
                  {areaOptions.map((areaName) => (
                    <option key={areaName} value={areaName}>
                      {areaName}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  id="buy-now-area"
                  type="text"
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  placeholder={
                    cityId ? "Enter area/thana" : "Select city first"
                  }
                  disabled={!cityId}
                  className="h-9 text-xs"
                />
              )}
            </div>
          </div>

          {isOtherCity && (
            <div className="relative w-full min-w-0">
              <Input
                type="text"
                aria-label="District or city name"
                placeholder="Enter your district/city (e.g. Cumilla)"
                value={customCity}
                onChange={(event) => setCustomCity(event.target.value)}
                className="text-xs"
              />
            </div>
          )}

          <div className="relative w-full min-w-0">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex min-w-0 items-center pl-3 text-muted-foreground">
              <FaMapMarkerAlt className="text-xs" />
            </span>
            <Input
              type="text"
              required
              aria-label="Delivery address"
              placeholder="House / Road / Block details"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="pl-9 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="w-full min-w-0 space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
        <div className="flex w-full min-w-0 justify-between">
          <span>
            Subtotal ({quantity} item{quantity === 1 ? "" : "s"})
          </span>
          <span className="font-semibold text-foreground">
            {formatBdt(subtotal)}
          </span>
        </div>
        <div className="flex w-full min-w-0 justify-between">
          <span>
            Shipping Charge
            {matchedMethod ? ` (${matchedMethod.name})` : ""}
          </span>
          <span className="font-semibold text-foreground">
            {shippingFee === null
              ? "To be confirmed"
              : shippingFee === 0
                ? "Free"
                : formatBdt(shippingFee)}
          </span>
        </div>
        {typeof zones.freeShippingThreshold === "number" &&
          zones.freeShippingThreshold > 0 && (
            <p className="text-[10px] text-muted-foreground">
              Free delivery on orders {formatBdt(zones.freeShippingThreshold)}+.
            </p>
          )}
        {shippingState === "error" && (
          <p className="text-[10px] text-amber-700">
            Live delivery fee could not be fetched. Delivery charge will be
            confirmed by our team.
          </p>
        )}
        <div className="flex w-full min-w-0 justify-between border-t border-border pt-1 text-sm font-extrabold text-foreground">
          <span>
            {shippingFee === null ? "Total (excl. delivery)" : "Total Payable"}
          </span>
          <span className="text-primary">
            {formatBdt(shippingFee === null ? subtotal : totalPayable)}
          </span>
        </div>
      </div>

      {(validationError || orderError) && (
        <p role="alert" className="text-xs text-destructive">
          {validationError || orderError}
        </p>
      )}

      <DialogFooter className="w-full min-w-0 flex-col gap-2 pt-2 sm:flex-col sm:justify-start">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-md hover:bg-primary/90"
        >
          {isSubmitting
            ? "Processing Order..."
            : `Confirm Order (${formatBdt(shippingFee === null ? subtotal : totalPayable)})`}
        </Button>
        <div className="flex w-full min-w-0 items-center justify-center gap-2 text-[10px] text-muted-foreground">
          <FaShieldAlt className="text-primary" /> Cash on Delivery Available •
          100% Secure
        </div>
      </DialogFooter>
    </form>
  )
}

function BuyNowSuccess({
  order,
  phone,
  onClose,
}: {
  order: CreateOrderResponse
  phone: string
  onClose: () => void
}) {
  return (
    <div className="w-full min-w-0 space-y-4 p-8 text-center">
      <div className="mx-auto flex h-16 w-16 min-w-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
        <FaCheckCircle className="text-3xl" />
      </div>

      <div className="w-full min-w-0 space-y-1">
        <h4 className="font-heading text-lg font-bold text-foreground">
          Order Placed Successfully!
        </h4>
        <p className="text-xs text-muted-foreground">
          Thank you for your purchase. Our support team will call you shortly to
          confirm your order.
        </p>
      </div>

      <div className="w-full min-w-0 space-y-2 rounded-xl border border-border bg-muted/30 p-4 text-left text-xs">
        <div className="flex w-full min-w-0 items-center justify-between gap-3">
          <span className="font-bold tracking-wider text-muted-foreground uppercase">
            Order Number
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {order.orderNumber}
          </span>
        </div>
        <div className="flex w-full min-w-0 items-center justify-between gap-3">
          <span className="font-bold tracking-wider text-muted-foreground uppercase">
            Status
          </span>
          <span className="font-semibold text-foreground">{order.status}</span>
        </div>
        <div className="flex w-full min-w-0 items-center justify-between gap-3">
          <span className="font-bold tracking-wider text-muted-foreground uppercase">
            Total
          </span>
          <span className="font-black text-primary">
            {formatBdt(order.totalAmount)}
          </span>
        </div>
      </div>

      <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:justify-center">
        <Button asChild className="text-xs font-bold">
          <Link
            href={`/track-order?order=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(phone)}`}
            onClick={onClose}
          >
            Track Order
          </Link>
        </Button>
        <Button
          variant="outline"
          onClick={onClose}
          className="text-xs font-bold"
        >
          Continue Shopping
        </Button>
      </div>
    </div>
  )
}
