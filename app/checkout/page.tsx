"use client"

import { useEffect, useMemo, useState } from "react"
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
  FiTruck,
} from "react-icons/fi"
import { Button } from "@/components/ui/button"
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
import { formatBdt } from "@/lib/utils/format"
import type { CartItem } from "@/hooks/useCartState"

const BD_PHONE_REGEX = /^(?:\+?880|0)1[3-9]\d{8}$/
const OTHER_CITY_VALUE = "__other__"

const checkoutSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your full name."),
    phone: z
      .string()
      .trim()
      .regex(BD_PHONE_REGEX, "Enter a valid Bangladeshi mobile number."),
    city: z.string().trim().min(1, "Please select a city."),
    customCity: z.string().trim(),
    area: z.string().trim().min(1, "Please enter/select an area or thana."),
    address: z.string().trim().min(5, "Enter your detailed delivery address."),
    email: z.union([
      z.literal(""),
      z.string().trim().email("Enter a valid email address."),
    ]),
    note: z.string().max(500, "Order notes must be 500 characters or fewer."),
    paymentMethod: z.literal("cod"),
  })
  .superRefine((values, ctx) => {
    if (values.city === OTHER_CITY_VALUE && !values.customCity.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customCity"],
        message: "Please enter your district/city name.",
      })
    }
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
    customCity: "",
    area: "",
    address: "",
    email: identifierIsEmail ? identifier : "",
    note: "",
    paymentMethod: "cod",
  }
}

function buildOrderPayload(
  values: CheckoutFormValues,
  items: CartItem[],
  zones: ShippingZonesResponse
): CreateOrderPayload {
  const selectedCity = zones.cities.find((c) => c.id === values.city)
  const cityLabel =
    values.city === OTHER_CITY_VALUE
      ? values.customCity.trim()
      : (selectedCity?.name ?? values.city)
  const areaLabel = values.area.trim()
  const deliveryArea = `${cityLabel}, ${areaLabel}`.trim()

  return {
    customer_name: values.name.trim(),
    customer_phone: values.phone.trim(),
    customer_email: values.email.trim() || undefined,
    delivery_area: deliveryArea,
    delivery_address: values.address.trim(),
    items: items.map((item) => ({
      product_id: item.id,
      ...(item.variantId !== undefined && item.variantId !== null
        ? { variant_id: item.variantId }
        : {}),
      qty: item.quantity,
    })),
  }
}

export default function CheckoutPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { cartItems, clearCart } = useShop()

  const [orderError, setOrderError] = useState("")
  const [isOrderPlaced, setIsOrderPlaced] = useState(false)

  const redirectToOrder = (order: CreateOrderResponse, phone: string) => {
    if (order.paymentUrl) {
      window.location.assign(order.paymentUrl)
      return
    }

    router.push(
      `/order-success?order=${encodeURIComponent(order.orderNumber)}&phone=${encodeURIComponent(phone)}`
    )
  }

  const submitOrder = async (payload: CreateOrderPayload) => {
    try {
      const order = await createOrder(payload)
      setIsOrderPlaced(true)
      clearCart()
      redirectToOrder(order, payload.customer_phone)
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        const details =
          error.errors && Object.keys(error.errors).length > 0
            ? Object.values(error.errors)
                .flat()
                .filter((msg): msg is string => typeof msg === "string")
                .join(" ")
            : ""
        setOrderError(
          details || error.message || "Please check your input and try again."
        )
      } else {
        const message = getErrorMessage(
          error,
          "We could not place your order. Please try again."
        )
        setOrderError(message)
      }
    }
  }

  const handlePlaceOrder = async (payload: CreateOrderPayload) => {
    setOrderError("")
    await submitOrder(payload)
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
    </>
  )
}

function CheckoutLoading() {
  return (
    <div className="min-h-screen bg-slate-50/50 px-4 py-10 sm:px-6">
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
    <div className="min-h-screen bg-slate-50/50 px-4 py-10 sm:px-6">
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

  const selectedCityId = useWatch({ control, name: "city" }) ?? ""
  const customCity = useWatch({ control, name: "customCity" }) ?? ""

  const selectedCity = useMemo(
    () => zones.cities.find((city) => city.id === selectedCityId),
    [zones.cities, selectedCityId]
  )
  const isOtherCity = selectedCityId === OTHER_CITY_VALUE
  const cityNameForMatch = isOtherCity
    ? customCity.trim()
    : (selectedCity?.name ?? "")
  const areaOptions = selectedCity?.areas ?? []
  const shouldShowAreaSelect = !isOtherCity && areaOptions.length > 0
  const matchedMethod = useMemo(
    () => resolveShippingMethodForCity(cityNameForMatch, zones.methods),
    [cityNameForMatch, zones.methods]
  )
  const shippingFee = useMemo(() => {
    if (!cityNameForMatch) return null
    if (shippingState === "error") return null
    return calculateShippingFee({
      method: matchedMethod,
      subtotal: totalAmount,
      freeShippingThreshold: zones.freeShippingThreshold,
    })
  }, [
    cityNameForMatch,
    matchedMethod,
    shippingState,
    totalAmount,
    zones.freeShippingThreshold,
  ])

  useEffect(() => {
    if (mockMode) return

    let active = true
    getShippingZones()
      .then((data) => {
        if (!active) return
        setZones(data)
        setShippingState("ready")
      })
      .catch(() => {
        if (!active) return
        // Live mode: do not fall back to hardcoded fake rates. Keep form usable.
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

  const totalPayable = Math.max(0, totalAmount + (shippingFee ?? 0))
  const hasFallbackMethod =
    zones.methods.some((method) => method.isFallback) ||
    shippingState === "error"

  const handlePlaceOrder: SubmitHandler<CheckoutFormValues> = async (
    values
  ) => {
    const payload = buildOrderPayload(values, cartItems, zones)
    await onPlaceOrder(payload)
  }

  const cityField = register("city")

  return (
    <div className="min-h-screen bg-slate-50/50 px-4 py-10 sm:px-6">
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
                    Select City / District{" "}
                    <span className="text-primary">*</span>
                  </Label>
                  <select
                    id="city"
                    aria-invalid={!!errors.city}
                    aria-describedby={errors.city ? "city-error" : undefined}
                    className="flex h-11 w-full rounded-md border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 transition-all focus:bg-white focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    {...cityField}
                    onChange={(event) => {
                      void cityField.onChange(event)
                      setValue("area", "", { shouldValidate: false })
                      setValue("customCity", "", { shouldValidate: false })
                    }}
                  >
                    <option value="">
                      {shippingState === "loading"
                        ? "Loading delivery areas..."
                        : "Select City / District"}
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

                {isOtherCity && (
                  <div className="space-y-2">
                    <Label
                      htmlFor="customCity"
                      className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                    >
                      District / City Name{" "}
                      <span className="text-primary">*</span>
                    </Label>
                    <Input
                      id="customCity"
                      aria-invalid={!!errors.customCity}
                      aria-describedby={
                        errors.customCity ? "customCity-error" : undefined
                      }
                      placeholder="e.g. Cumilla"
                      className="h-11 border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                      {...register("customCity")}
                    />
                    {errors.customCity && (
                      <p
                        id="customCity-error"
                        role="alert"
                        className="text-xs text-destructive"
                      >
                        {errors.customCity.message}
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <Label
                    htmlFor="area"
                    className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                  >
                    {shouldShowAreaSelect ? "Select Area" : "Area / Thana"}{" "}
                    <span className="text-primary">*</span>
                  </Label>
                  {shouldShowAreaSelect ? (
                    <select
                      id="area"
                      {...register("area")}
                      disabled={!selectedCityId}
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
                  ) : (
                    <Input
                      id="area"
                      aria-invalid={!!errors.area}
                      aria-describedby={errors.area ? "area-error" : undefined}
                      placeholder={
                        selectedCityId
                          ? "Enter your area/thana"
                          : "Select city first"
                      }
                      disabled={!selectedCityId}
                      className="h-11 border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                      {...register("area")}
                    />
                  )}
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
                    aria-describedby={errors.note ? "note-error" : "note-help"}
                    placeholder="Notes about your order, e.g. special notes for delivery."
                    className="min-h-25 resize-none border-slate-200 bg-slate-50/50 transition-all focus:bg-white"
                    disabled
                    {...register("note")}
                  />
                  {errors.note ? (
                    <p
                      id="note-error"
                      role="alert"
                      className="text-xs text-destructive"
                    >
                      {errors.note.message}
                    </p>
                  ) : (
                    <p id="note-help" className="text-xs text-slate-500">
                      Order notes are temporarily unavailable. You can share
                      delivery instructions when our team calls to confirm your
                      order.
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

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <p className="text-sm font-semibold text-slate-800">
                  Coupon / Voucher
                </p>
                <p className="text-xs leading-relaxed text-slate-500">
                  Coupon / Voucher codes are temporarily unavailable while
                  server-side discount verification is being finalized.
                </p>
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-bold tracking-wider text-slate-900 uppercase">
                    <FiTruck className="h-4 w-4 text-slate-500" /> Shipping
                    Method
                  </h3>
                  {typeof zones.freeShippingThreshold === "number" &&
                    zones.freeShippingThreshold > 0 && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                        Free delivery on orders{" "}
                        {formatBdt(zones.freeShippingThreshold)}+
                      </span>
                    )}
                </div>

                {shippingState === "loading" ? (
                  <p className="text-sm text-slate-500">
                    Loading live delivery rates...
                  </p>
                ) : shippingState === "error" ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-amber-800">
                    Live delivery fee could not be fetched right now. You can
                    still place your order; delivery charge will be confirmed by
                    our team during verification.
                  </div>
                ) : zones.methods.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Delivery methods are unavailable right now.
                  </p>
                ) : (
                  <div className="space-y-3" aria-label="Shipping methods">
                    {zones.methods.map((method) => {
                      const isMatched = matchedMethod?.id === method.id
                      return (
                        <div
                          key={String(method.id)}
                          className={`flex items-center justify-between rounded-xl border p-3.5 transition-all ${
                            isMatched
                              ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                              : "border-slate-200 bg-slate-50/50"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800">
                              {method.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {isMatched
                                ? "Selected automatically based on your city"
                                : "Auto-matched by delivery city"}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-slate-900">
                            {method.freeDelivery
                              ? "Free"
                              : formatBdt(method.fee)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {!cityNameForMatch && shippingState !== "error" && (
                  <p className="text-xs text-slate-500">
                    Select a city to calculate your exact delivery charge.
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

                <div className="flex justify-between text-slate-600">
                  <span>Shipping Charge</span>
                  <span className="font-medium text-slate-900">
                    {shippingFee === null
                      ? "To be confirmed"
                      : shippingFee === 0
                        ? "Free"
                        : formatBdt(shippingFee)}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {shippingFee === null
                    ? "Delivery charge will be calculated from your selected city or confirmed by our team."
                    : "Delivery charge is confirmed by our team if adjusted for your area."}
                </p>

                <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-bold text-slate-900">
                  <span>
                    {shippingFee === null
                      ? "Total (excl. delivery)"
                      : "Total Payable"}
                  </span>
                  <span className="text-rose-600">
                    {formatBdt(
                      shippingFee === null ? totalAmount : totalPayable
                    )}
                  </span>
                </div>
              </div>

              <hr className="border-slate-100" />

              <div className="space-y-3">
                <h3 className="flex items-center gap-2 text-sm font-bold tracking-wider text-slate-900 uppercase">
                  <FiCreditCard className="h-4 w-4 text-slate-500" /> Payment
                  Method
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
                    </RadioGroup>
                  )}
                />
                {errors.paymentMethod && (
                  <p role="alert" className="text-xs text-destructive">
                    {errors.paymentMethod.message}
                  </p>
                )}
                <p className="text-xs leading-relaxed text-slate-500">
                  Cash on Delivery is currently the only available payment
                  method. Online payments (bKash, Card/Wallet, Upay) will be
                  enabled soon.
                </p>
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
