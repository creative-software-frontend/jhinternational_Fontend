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
  FaPhoneAlt,
  FaUser,
} from "react-icons/fa"
import { useShop } from "@/context/ShopContext"
import { useAuth, type User } from "@/context/AuthContext"
import type { BuyNowProduct } from "@/hooks/useCartState"
import { formatBdt } from "@/lib/data/products.data"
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
import { ApiError, isApiConfigured } from "@/lib/api/client"
import { sendOtp, verifyOtp } from "@/lib/api/auth.api"
import {
  createOrder,
  getShippingZones,
  FALLBACK_SHIPPING_ZONES,
  type CreateOrderPayload,
  type CreateOrderResponse,
  type ShippingZonesResponse,
} from "@/lib/api/order.api"
import { SITE_CONFIG } from "@/lib/config/site.config"

const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export default function BuyNowModal() {
  const { isBuyNowOpen, buyNowProduct, closeBuyNow } = useShop()
  const { user, login } = useAuth()

  const [pendingPayload, setPendingPayload] =
    useState<CreateOrderPayload | null>(null)
  const [otp, setOtp] = useState("")
  const [otpNotice, setOtpNotice] = useState("")
  const [otpError, setOtpError] = useState("")
  const [isOtpStep, setIsOtpStep] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [orderError, setOrderError] = useState("")
  const [placedOrder, setPlacedOrder] = useState<CreateOrderResponse | null>(
    null
  )

  const resetState = () => {
    setPendingPayload(null)
    setOtp("")
    setOtpNotice("")
    setOtpError("")
    setIsOtpStep(false)
    setIsVerifyingOtp(false)
    setOrderError("")
    setPlacedOrder(null)
  }

  const handleClose = () => {
    closeBuyNow()
    resetState()
  }

  const handlePlaceOrder = async (payload: CreateOrderPayload) => {
    setOrderError("")

    if (user) {
      try {
        const order = await createOrder(payload)
        if (order.paymentUrl) {
          window.location.assign(order.paymentUrl)
          return
        }
        setPlacedOrder(order)
      } catch (error) {
        setOrderError(
          getErrorMessage(
            error,
            "We could not place your order. Please try again."
          )
        )
      }
      return
    }

    try {
      const result = await sendOtp({
        method: "mobile",
        identifier: payload.customer.phone,
        mode: "login",
        fullName: payload.customer.name,
      })

      setPendingPayload(payload)
      setOtpNotice(result.message)
      setOtp("")
      setOtpError("")
      setIsOtpStep(true)
    } catch (error) {
      setOrderError(
        getErrorMessage(
          error,
          "Could not send the verification code. Please try again."
        )
      )
    }
  }

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!pendingPayload || otp.length !== 4) {
      setOtpError("Enter the 4-digit verification code.")
      return
    }

    setIsVerifyingOtp(true)
    setOtpError("")

    try {
      const auth = await verifyOtp({
        identifier: pendingPayload.customer.phone,
        otp,
        fullName: pendingPayload.customer.name,
      })

      login(auth.user, auth.accessToken)
      const order = await createOrder(pendingPayload)

      if (order.paymentUrl) {
        window.location.assign(order.paymentUrl)
        return
      }

      setPendingPayload(null)
      setIsOtpStep(false)
      setPlacedOrder(order)
    } catch (error) {
      setOtpError(
        getErrorMessage(error, "Verification failed. Please try again.")
      )
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  if (!buyNowProduct) return null

  const headerTitle = placedOrder
    ? "Order Confirmed"
    : isOtpStep
      ? "Verify Your Number"
      : "Express Checkout"

  return (
    <Dialog
      open={isBuyNowOpen}
      onOpenChange={(open) => {
        if (!open) handleClose()
      }}
    >
      <DialogContent className="overflow-hidden rounded-2xl border border-border bg-card p-0 shadow-2xl sm:max-w-lg">
        <DialogHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border bg-muted/40 px-6 py-4">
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
              : isOtpStep
                ? "Verify the OTP sent to your mobile number to complete the order."
                : "Complete your purchase quickly with cash on delivery."}
          </DialogDescription>
        </DialogHeader>

        {placedOrder ? (
          <BuyNowSuccess order={placedOrder} onClose={handleClose} />
        ) : isOtpStep && pendingPayload ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4 p-6">
            <div className="space-y-1 text-center">
              <h4 className="font-heading text-sm font-bold text-foreground">
                Verify your phone number
              </h4>
              <p className="text-xs text-muted-foreground">
                {otpNotice ||
                  `Enter the 4-digit code sent to ${pendingPayload.customer.phone}.`}
              </p>
            </div>

            <Input
              id="buy-now-otp"
              aria-label="4-digit verification code"
              aria-invalid={!!otpError}
              aria-describedby={otpError ? "buy-now-otp-error" : undefined}
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={4}
              pattern="[0-9]{4}"
              placeholder="••••"
              autoFocus
              required
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 4))
                setOtpError("")
              }}
              className="h-12 text-center text-lg tracking-[0.5em]"
            />

            {otpError && (
              <p
                id="buy-now-otp-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {otpError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="submit"
                disabled={isVerifyingOtp || otp.length !== 4}
                className="w-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-md hover:bg-primary/90"
              >
                {isVerifyingOtp ? "Verifying..." : "Verify & Place Order"}
              </Button>
            </DialogFooter>

            <p className="text-center text-[10px] text-muted-foreground">
              Demo mode accepts any 4 digits.
            </p>
          </form>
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
  const [zones, setZones] = useState<ShippingZonesResponse>(
    FALLBACK_SHIPPING_ZONES
  )
  const [cityId, setCityId] = useState(
    FALLBACK_SHIPPING_ZONES.cities[0]?.id ?? ""
  )
  const [area, setArea] = useState(
    FALLBACK_SHIPPING_ZONES.cities[0]?.areas[0] ?? ""
  )

  const identifier = user?.identifier?.trim() ?? ""
  const [name, setName] = useState(user?.name ?? "")
  const [phone, setPhone] = useState(
    BD_PHONE_REGEX.test(identifier) ? identifier : ""
  )
  const [address, setAddress] = useState("")

  useEffect(() => {
    if (!isApiConfigured()) return

    let active = true
    getShippingZones()
      .then((data) => {
        if (active) setZones(data)
      })
      .catch(() => {
        // Keep the local fallback if the zones endpoint is unavailable.
      })

    return () => {
      active = false
    }
  }, [])

  const selectedCity = zones.cities.find((city) => city.id === cityId)
  const areaOptions = selectedCity?.areas ?? []

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => Math.max(1, prev + delta))
  }

  const handleCityChange = (nextCityId: string) => {
    setCityId(nextCityId)
    const nextCity = zones.cities.find((city) => city.id === nextCityId)
    setArea(nextCity?.areas[0] ?? "")
  }

  const handleSubmitOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidationError("")

    const trimmedName = name.trim()
    const trimmedPhone = phone.trim()
    const trimmedAddress = address.trim()

    if (trimmedName.length < 2) {
      setValidationError("Please enter your full name.")
      return
    }
    if (!BD_PHONE_REGEX.test(trimmedPhone)) {
      setValidationError("Enter a valid Bangladeshi mobile number.")
      return
    }
    if (!selectedCity) {
      setValidationError("Please select a delivery city.")
      return
    }
    if (!area) {
      setValidationError("Please select a delivery area.")
      return
    }
    if (trimmedAddress.length < 5) {
      setValidationError("Enter a detailed delivery address.")
      return
    }

    const payload: CreateOrderPayload = {
      customer: {
        name: trimmedName,
        phone: trimmedPhone,
        address: trimmedAddress,
        city: selectedCity.id,
        area,
      },
      shippingMethod: selectedCity.shippingZone,
      paymentMethod: "cod",
      items: [{ productId: product.id, quantity }],
    }

    setIsSubmitting(true)
    try {
      await onPlaceOrder(payload)
    } finally {
      setIsSubmitting(false)
    }
  }

  const subtotal = product.price * quantity
  const shippingFee =
    subtotal >= zones.freeShippingThreshold
      ? 0
      : selectedCity?.shippingZone === "outside-dhaka"
        ? SITE_CONFIG.shipping.outsideDhaka
        : SITE_CONFIG.shipping.insideDhaka
  const totalPayable = subtotal + shippingFee

  return (
    <form onSubmit={handleSubmitOrder} className="space-y-5 p-6">
      <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-background p-1">
          <Image
            width={300}
            height={300}
            src={product.image}
            alt={product.name}
            className="h-full w-full object-contain"
          />
        </div>
        <div className="min-w-0 grow">
          <h4 className="font-heading truncate text-xs font-bold text-wrap text-foreground">
            {product.name}
          </h4>
          <p className="truncate text-[10px] text-muted-foreground">
            {product.spec}
          </p>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-xs font-extrabold text-primary">
              {formatBdt(product.price)}
            </span>

            <div className="flex items-center overflow-hidden rounded-lg border border-border bg-background">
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

      <div className="space-y-3">
        <h5 className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
          Shipping Information
        </h5>

        <div className="space-y-2.5">
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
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

          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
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

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="buy-now-city" className="text-[10px] font-bold">
                City
              </Label>
              <select
                id="buy-now-city"
                value={cityId}
                onChange={(event) => handleCityChange(event.target.value)}
                className="flex h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                {zones.cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="buy-now-area" className="text-[10px] font-bold">
                Area
              </Label>
              <select
                id="buy-now-area"
                value={area}
                onChange={(event) => setArea(event.target.value)}
                className="flex h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                {areaOptions.map((areaName) => (
                  <option key={areaName} value={areaName}>
                    {areaName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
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

      <div className="space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
        <div className="flex justify-between">
          <span>
            Subtotal ({quantity} item{quantity === 1 ? "" : "s"})
          </span>
          <span className="font-semibold text-foreground">
            {formatBdt(subtotal)}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Shipping Charge</span>
          <span className="font-semibold text-emerald-600">
            {shippingFee === 0 ? "Free" : formatBdt(shippingFee)}
          </span>
        </div>
        <div className="flex justify-between border-t border-border pt-1 text-sm font-extrabold text-foreground">
          <span>Total Payable</span>
          <span className="text-primary">{formatBdt(totalPayable)}</span>
        </div>
      </div>

      {(validationError || orderError) && (
        <p role="alert" className="text-xs text-destructive">
          {validationError || orderError}
        </p>
      )}

      <DialogFooter className="flex-col gap-2 pt-2 sm:flex-col sm:justify-start">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-primary py-2.5 text-xs font-bold text-primary-foreground shadow-md hover:bg-primary/90"
        >
          {isSubmitting
            ? "Processing Order..."
            : `Confirm Order (${formatBdt(totalPayable)})`}
        </Button>
        <div className="flex w-full items-center justify-center gap-2 text-[10px] text-muted-foreground">
          <FaShieldAlt className="text-primary" /> Cash on Delivery Available •
          100% Secure
        </div>
      </DialogFooter>
    </form>
  )
}

function BuyNowSuccess({
  order,
  onClose,
}: {
  order: CreateOrderResponse
  onClose: () => void
}) {
  return (
    <div className="space-y-4 p-8 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
        <FaCheckCircle className="text-3xl" />
      </div>

      <div className="space-y-1">
        <h4 className="font-heading text-lg font-bold text-foreground">
          Order Placed Successfully!
        </h4>
        <p className="text-xs text-muted-foreground">
          Thank you for your purchase. Our support team will call you shortly to
          confirm your order.
        </p>
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4 text-left text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold tracking-wider text-muted-foreground uppercase">
            Order Number
          </span>
          <span className="font-mono text-sm font-black text-foreground">
            {order.orderNumber}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold tracking-wider text-muted-foreground uppercase">
            Status
          </span>
          <span className="font-semibold text-foreground">{order.status}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold tracking-wider text-muted-foreground uppercase">
            Total
          </span>
          <span className="font-black text-primary">
            {formatBdt(order.totalAmount)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button asChild className="text-xs font-bold">
          <Link
            href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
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
