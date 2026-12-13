"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  Controller,
  useForm,
  useWatch,
  type SubmitHandler,
} from "react-hook-form"
import { z } from "zod"
import {
  FiArrowRight,
  FiCreditCard,
  FiLock,
  FiShield,
  FiShoppingBag,
  FiTag,
  FiTruck,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { useAuth, type User } from "@/context/AuthContext"
import { useShop } from "@/context/ShopContext"
import { ApiError, isApiConfigured } from "@/lib/api/client"
import { sendOtp, verifyOtp } from "@/lib/api/auth.api"
import {
  createOrder,
  getShippingZones,
  validateCoupon,
  FALLBACK_SHIPPING_ZONES,
  type CouponValidationResponse,
  type CreateOrderPayload,
  type CreateOrderResponse,
  type ShippingZonesResponse,
} from "@/lib/api/order.api"
import { SITE_CONFIG } from "@/lib/config/site.config"
import { formatBdt } from "@/lib/data/products.data"
import type { CartItem } from "@/hooks/useCartState"

const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/

const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  phone: z
    .string()
    .trim()
    .regex(BD_PHONE_REGEX, "Enter a valid Bangladeshi mobile number."),
  city: z.string().trim().min(1, "Please select a city."),
  area: z.string().trim().min(1, "Please select an area."),
  address: z.string().trim().min(5, "Enter your detailed delivery address."),
  email: z.union([
    z.literal(""),
    z.string().trim().email("Enter a valid email address."),
  ]),
  note: z.string().max(500, "Order notes must be 500 characters or fewer."),
  shippingMethod: z.enum(["inside-dhaka", "outside-dhaka"]),
  paymentMethod: z.enum(["cod", "bkash", "ssl", "upay"]),
})

type CheckoutFormValues = z.infer<typeof checkoutSchema>

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}

function getDefaultValues(user: User | null): CheckoutFormValues {
  const identifier = user?.identifier?.trim() ?? ""
  const identifierIsPhone = BD_PHONE_REGEX.test(identifier)
  const identifierIsEmail = identifier.includes("@")

  return {
    name: user?.name ?? "",
    phone: identifierIsPhone ? identifier : "",
    city: "",
    area: "",
    address: "",
    email: identifierIsEmail ? identifier : "",
    note: "",
    shippingMethod: "inside-dhaka",
    paymentMethod: "cod",
  }
}

function buildOrderPayload(
  values: CheckoutFormValues,
  items: CartItem[],
  couponCode?: string
): CreateOrderPayload {
  return {
    customer: {
      name: values.name.trim(),
      phone: values.phone.trim(),
      email: values.email.trim() || undefined,
      address: values.address.trim(),
      city: values.city,
      area: values.area,
      note: values.note.trim() || undefined,
    },
    shippingMethod: values.shippingMethod,
    paymentMethod: values.paymentMethod,
    items: items.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
    })),
    couponCode: couponCode?.trim().toUpperCase() || undefined,
  }
}

export default function CheckoutPage() {
  const router = useRouter()
  const { user, isLoading, login, openLoginModal } = useAuth()
  const { cartItems, clearCart } = useShop()

  const [pendingPayload, setPendingPayload] =
    useState<CreateOrderPayload | null>(null)
  const [otp, setOtp] = useState("")
  const [otpNotice, setOtpNotice] = useState("")
  const [otpError, setOtpError] = useState("")
  const [isOtpDialogOpen, setIsOtpDialogOpen] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [orderError, setOrderError] = useState("")
  const [isOrderPlaced, setIsOrderPlaced] = useState(false)

  const redirectToOrder = (order: CreateOrderResponse) => {
    if (order.paymentUrl) {
      window.location.assign(order.paymentUrl)
      return
    }

    router.push(`/order-success?order=${encodeURIComponent(order.orderNumber)}`)
  }

  const submitOrder = async (payload: CreateOrderPayload) => {
    try {
      const order = await createOrder(payload)
      setIsOrderPlaced(true)
      clearCart()
      redirectToOrder(order)
    } catch (error) {
      setOrderError(
        getErrorMessage(
          error,
          "We could not place your order. Please try again."
        )
      )
    }
  }

  const handlePlaceOrder = async (payload: CreateOrderPayload) => {
    setOrderError("")

    if (user) {
      await submitOrder(payload)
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
      setIsOtpDialogOpen(true)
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
    setOrderError("")

    try {
      const auth = await verifyOtp({
        identifier: pendingPayload.customer.phone,
        otp,
        fullName: pendingPayload.customer.name,
      })

      login(auth.user, auth.accessToken)
      const order = await createOrder(pendingPayload)

      setIsOtpDialogOpen(false)
      setPendingPayload(null)
      setIsOrderPlaced(true)
      clearCart()
      redirectToOrder(order)
    } catch (error) {
      setOtpError(
        getErrorMessage(error, "Verification failed. Please try again.")
      )
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  const handleOtpDialogOpenChange = (open: boolean) => {
    setIsOtpDialogOpen(open)
    if (!open) {
      setOtp("")
      setOtpError("")
      setPendingPayload(null)
    }
  }

  if (isLoading) {
    return <CheckoutLoading />
  }

  if (cartItems.length === 0 && !isOrderPlaced) {
    return <CheckoutEmpty />
  }

  return (
    <>
      <CheckoutForm
        key={user?.id ?? "guest"}
        user={user}
        orderError={orderError}
        onPlaceOrder={handlePlaceOrder}
      />

      <Dialog open={isOtpDialogOpen} onOpenChange={handleOtpDialogOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Verify your phone number</DialogTitle>
            <DialogDescription>
              {otpNotice ||
                `Enter the 4-digit verification code sent to ${
                  pendingPayload?.customer.phone ?? "your phone"
                }.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
            <Input
              id="checkout-otp"
              aria-label="4-digit verification code"
              aria-invalid={!!(otpError || orderError)}
              aria-describedby={
                otpError || orderError ? "checkout-otp-error" : undefined
              }
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={4}
              pattern="[0-9]{4}"
              placeholder="••••"
              required
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 4))
                setOtpError("")
                setOrderError("")
              }}
              className="h-12 text-center text-lg tracking-[0.5em]"
            />

            {(otpError || orderError) && (
              <p
                id="checkout-otp-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {otpError || orderError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="submit"
                disabled={isVerifyingOtp || otp.length !== 4}
              >
                {isVerifyingOtp ? "Verifying..." : "Verify & Place Order"}
              </Button>
            </DialogFooter>

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Button
                type="button"
                variant="link"
                className="h-auto p-0"
                onClick={() => {
                  handleOtpDialogOpenChange(false)
                  openLoginModal("login")
                }}
              >
                Log in
              </Button>
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

function CheckoutLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="page-shell flex min-h-[50vh] items-center justify-center">
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-slate-200 bg-white px-8 py-10 text-center shadow-sm"
        >
          <p className="text-sm font-medium text-slate-600">
            Preparing checkout…
          </p>
        </div>
      </div>
    </div>
  )
}

function CheckoutEmpty() {
  return (
    <div className="min-h-screen bg-slate-50/50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="page-shell">
        <Empty className="border border-dashed border-slate-300 bg-white">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FiShoppingBag />
            </EmptyMedia>
            <EmptyTitle>Your cart is empty</EmptyTitle>
            <EmptyDescription>
              Add a product to your cart before checking out.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/">Continue Shopping</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    </div>
  )
}

function CheckoutForm({
  user,
  orderError,
  onPlaceOrder,
}: {
  user: User | null
  orderError: string
  onPlaceOrder: (payload: CreateOrderPayload) => Promise<void>
}) {
  const { openLoginModal } = useAuth()
  const { cartItems, totalAmount } = useShop()

  const [showVoucherField, setShowVoucherField] = useState(false)
  const [couponCode, setCouponCode] = useState("")
  const [couponError, setCouponError] = useState("")
  const [isCheckingCoupon, setIsCheckingCoupon] = useState(false)
  const [appliedCoupon, setAppliedCoupon] =
    useState<CouponValidationResponse | null>(null)
  const [zones, setZones] = useState<ShippingZonesResponse>(
    FALLBACK_SHIPPING_ZONES
  )

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: getDefaultValues(user),
  })

  const selectedCityId = useWatch({ control, name: "city" })
  const shippingMethod =
    useWatch({ control, name: "shippingMethod" }) ?? "inside-dhaka"

  const selectedCity = useMemo(
    () => zones.cities.find((city) => city.id === selectedCityId),
    [zones.cities, selectedCityId]
  )
  const areaOptions = selectedCity?.areas ?? []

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

  const discountAmount = appliedCoupon?.valid
    ? Math.min(appliedCoupon.discountAmount, totalAmount)
    : 0
  const shippingFee =
    totalAmount >= zones.freeShippingThreshold
      ? 0
      : shippingMethod === "inside-dhaka"
        ? SITE_CONFIG.shipping.insideDhaka
        : SITE_CONFIG.shipping.outsideDhaka
  const totalPayable = Math.max(0, totalAmount - discountAmount + shippingFee)

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase()

    if (!code) {
      setAppliedCoupon(null)
      setCouponError("Enter a coupon code.")
      return
    }

    setIsCheckingCoupon(true)
    setCouponError("")

    try {
      const result = await validateCoupon({
        code,
        items: cartItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      })

      if (result.valid) {
        setAppliedCoupon(result)
      } else {
        setAppliedCoupon(null)
        setCouponError(result.message)
      }
    } catch (error) {
      setAppliedCoupon(null)
      setCouponError(
        getErrorMessage(
          error,
          "Could not validate the coupon. Please try again."
        )
      )
    } finally {
      setIsCheckingCoupon(false)
    }
  }

  const handlePlaceOrder: SubmitHandler<CheckoutFormValues> = async (
    values
  ) => {
    const payload = buildOrderPayload(values, cartItems, appliedCoupon?.code)
    await onPlaceOrder(payload)
  }

  const cityField = register("city")

  return (
    <div className="min-h-screen bg-slate-50/50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="page-shell">
        {!user ? (
          <div className="mb-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-sky-100 bg-sky-50/70 p-4 shadow-sm backdrop-blur-sm sm:flex-row sm:p-5">
            <div className="flex items-center gap-3 text-sky-900">
              <div className="rounded-lg bg-sky-500/10 p-2 text-sky-600">
                <FiLock className="h-5 w-5" />
              </div>
              <span className="text-sm font-medium">
                Returning Customer?{" "}
                <span className="text-muted-foreground">
                  Access your saved addresses and orders.
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => openLoginModal("login")}
              className="hover:primary-80 flex cursor-pointer items-center gap-1 text-sm font-semibold text-primary/90 transition-colors hover:underline"
            >
              Click here to login <FiArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mb-8 flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 text-sm text-emerald-900 shadow-sm sm:p-5">
            <FiShield className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              Checking out as <span className="font-semibold">{user.name}</span>
              . Your details are pre-filled and fully editable.
            </span>
          </div>
        )}

        <form
          noValidate
          onSubmit={handleSubmit(handlePlaceOrder)}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 border-b border-slate-100 pb-4">
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Billing & Shipping Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter your delivery address and contact information below.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="name"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    Full Name <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="name"
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? "name-error" : undefined}
                    placeholder="e.g. Rasel Rana"
                    className="h-11 border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                    {...register("name")}
                  />
                  {errors.name && (
                    <p
                      id="name-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="phone"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    Phone Number <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? "phone-error" : undefined}
                    placeholder="01XXXXXXXXX"
                    className="h-11 border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                    {...register("phone")}
                  />
                  {errors.phone && (
                    <p
                      id="phone-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.phone.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="city"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    Select City <span className="text-primary">*</span>
                  </Label>
                  <select
                    id="city"
                    aria-invalid={!!errors.city}
                    aria-describedby={errors.city ? "city-error" : undefined}
                    className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 transition-all focus:bg-white focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    {...cityField}
                    onChange={(event) => {
                      void cityField.onChange(event)
                      const nextCity = zones.cities.find(
                        (city) => city.id === event.target.value
                      )
                      setValue("area", "", { shouldValidate: false })
                      if (nextCity) {
                        setValue("shippingMethod", nextCity.shippingZone, {
                          shouldValidate: true,
                        })
                      }
                    }}
                  >
                    <option value="">Select City</option>
                    {zones.cities.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.name}
                      </option>
                    ))}
                  </select>
                  {errors.city && (
                    <p
                      id="city-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.city.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="area"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    Select Area <span className="text-primary">*</span>
                  </Label>
                  <select
                    id="area"
                    {...register("area")}
                    disabled={!selectedCity}
                    aria-invalid={!!errors.area}
                    aria-describedby={errors.area ? "area-error" : undefined}
                    className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 transition-all focus:bg-white focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {selectedCity ? "Select Area" : "Select city first"}
                    </option>
                    {areaOptions.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                  {errors.area && (
                    <p
                      id="area-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.area.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="address"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    Detailed Address <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="address"
                    aria-invalid={!!errors.address}
                    aria-describedby={
                      errors.address ? "address-error" : undefined
                    }
                    placeholder="House/Road No, Block, Area Name"
                    className="h-11 border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                    {...register("address")}
                  />
                  {errors.address && (
                    <p
                      id="address-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.address.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="email"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    Email Address{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    placeholder="name@example.com"
                    className="h-11 border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p
                      id="email-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label
                    htmlFor="note"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    Order Note{" "}
                    <span className="font-normal text-slate-400">
                      (Optional)
                    </span>
                  </Label>
                  <Textarea
                    id="note"
                    aria-invalid={!!errors.note}
                    aria-describedby={errors.note ? "note-error" : undefined}
                    placeholder="Notes about your order, e.g. special notes for delivery."
                    className="min-h-25 resize-none border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                    {...register("note")}
                  />
                  {errors.note && (
                    <p
                      id="note-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.note.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-bold tracking-wider text-slate-900 uppercase">
                    Order Summary
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    {cartItems.length} item
                    {cartItems.length === 1 ? "" : "s"}
                  </span>
                </div>

                <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {cartItems.map((item) => (
                    <li key={item.id} className="flex items-center gap-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-sm font-medium text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Qty: {item.quantity} × {formatBdt(item.price)}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-slate-900">
                        {formatBdt(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowVoucherField((visible) => !visible)}
                  aria-expanded={showVoucherField}
                  aria-controls="voucher-field"
                  className="flex cursor-pointer items-center gap-2 text-sm font-bold text-rose-600 underline hover:underline"
                >
                  <FiTag className="h-4 w-4" />
                  Have Coupon / Voucher?
                </button>

                {showVoucherField && (
                  <div id="voucher-field" className="space-y-2">
                    <Label htmlFor="voucher-code" className="sr-only">
                      Voucher code
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="voucher-code"
                        name="voucherCode"
                        autoComplete="off"
                        placeholder="e.g. SAVE10"
                        value={couponCode}
                        onChange={(event) => {
                          setCouponCode(event.target.value)
                          if (appliedCoupon) setAppliedCoupon(null)
                          if (couponError) setCouponError("")
                        }}
                        className="h-11 border-slate-200 bg-white"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleApplyCoupon}
                        disabled={isCheckingCoupon}
                        className="h-11 shrink-0 px-4 text-xs font-bold"
                      >
                        {isCheckingCoupon ? "Checking..." : "Apply"}
                      </Button>
                    </div>
                    {couponError && (
                      <p role="alert" className="text-xs text-destructive">
                        {couponError}
                      </p>
                    )}
                    {appliedCoupon?.valid && (
                      <p className="text-xs font-medium text-emerald-600">
                        {appliedCoupon.message} (-
                        {formatBdt(appliedCoupon.discountAmount)})
                      </p>
                    )}
                  </div>
                )}
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold tracking-wider text-slate-900 uppercase">
                  <FiTruck className="h-4 w-4 text-slate-500" /> Choose Shipping
                  Method
                </h3>
                <Controller
                  control={control}
                  name="shippingMethod"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      className="space-y-3"
                      aria-invalid={!!errors.shippingMethod}
                    >
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition-all hover:border-primary">
                        <div className="flex items-center gap-3">
                          <RadioGroupItem
                            value="inside-dhaka"
                            id="inside"
                            aria-invalid={!!errors.shippingMethod}
                          />
                          <span className="text-sm font-medium text-slate-800">
                            Delivery Inside Dhaka
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-slate-900">
                          {formatBdt(SITE_CONFIG.shipping.insideDhaka)}
                        </span>
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition-all hover:border-primary">
                        <div className="flex items-center gap-3">
                          <RadioGroupItem
                            value="outside-dhaka"
                            id="outside"
                            aria-invalid={!!errors.shippingMethod}
                          />
                          <span className="text-sm font-medium text-slate-800">
                            Delivery Outside Dhaka
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-slate-900">
                          {formatBdt(SITE_CONFIG.shipping.outsideDhaka)}
                        </span>
                      </label>
                    </RadioGroup>
                  )}
                />
                {errors.shippingMethod && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.shippingMethod.message}
                  </p>
                )}
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-slate-900">
                    {formatBdt(totalAmount)}
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span className="font-medium">
                      -{formatBdt(discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-slate-600">
                  <span>Shipping Charge</span>
                  <span className="font-medium text-slate-900">
                    {shippingFee === 0 ? "Free" : formatBdt(shippingFee)}
                  </span>
                </div>

                <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-bold text-slate-900">
                  <span>Total Payable</span>
                  <span className="text-rose-600">
                    {formatBdt(totalPayable)}
                  </span>
                </div>
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold tracking-wider text-slate-900 uppercase">
                  <FiCreditCard className="h-4 w-4 text-slate-500" /> Choose
                  Payment Method
                </h3>
                <Controller
                  control={control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      className="space-y-2.5"
                      aria-invalid={!!errors.paymentMethod}
                    >
                      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/30 p-3 hover:border-slate-300">
                        <RadioGroupItem
                          value="cod"
                          id="cod"
                          aria-invalid={!!errors.paymentMethod}
                        />
                        <span className="text-sm font-medium text-slate-800">
                          Cash on Delivery
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/30 p-3 hover:border-slate-300">
                        <RadioGroupItem
                          value="bkash"
                          id="bkash"
                          aria-invalid={!!errors.paymentMethod}
                        />
                        <span className="text-sm font-medium text-slate-800">
                          Bkash Payment
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/30 p-3 hover:border-slate-300">
                        <RadioGroupItem
                          value="ssl"
                          id="ssl"
                          aria-invalid={!!errors.paymentMethod}
                        />
                        <span className="text-sm font-medium text-slate-800">
                          Pay with Card / Mobile Wallet
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/30 p-3 hover:border-slate-300">
                        <RadioGroupItem
                          value="upay"
                          id="upay"
                          aria-invalid={!!errors.paymentMethod}
                        />
                        <span className="text-sm font-medium text-slate-800">
                          Upay
                        </span>
                      </label>
                    </RadioGroup>
                  )}
                />
                {errors.paymentMethod && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.paymentMethod.message}
                  </p>
                )}
              </div>

              {orderError && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  {orderError}
                </div>
              )}

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-12 w-full rounded-xl bg-primary text-base font-bold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:bg-primary/80"
              >
                {isSubmitting ? "PLACING ORDER..." : "PLACE ORDER"}
              </Button>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                <FiShield className="h-4 w-4 text-emerald-500" />
                <span>Secure Checkout — Encrypted & Protected</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
