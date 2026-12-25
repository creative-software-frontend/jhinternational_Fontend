"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { FaShieldAlt, FaShippingFast, FaHeadset, FaCheck } from "react-icons/fa"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/context/AuthContext"
import { ApiError } from "@/lib/api/client"
import {
  normalizeBdPhone,
  requestOtp,
  updateProfileName,
  verifyOtp,
} from "@/lib/api/auth.api"
import { SITE_CONFIG } from "@/lib/config/site.config"

type Step = "phone" | "otp" | "name"

const DEFAULT_COOLDOWN_SECONDS = 60

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.message.trim()) return error.message
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

function getFieldError(error: unknown, field: string): string | null {
  if (!(error instanceof ApiError)) return null
  const message = error.errors?.[field]?.[0]
  return typeof message === "string" && message.trim() ? message.trim() : null
}

export default function AuthModal() {
  const { isLoginModalOpen, closeLoginModal, login, logout, updateUser } =
    useAuth()

  const [step, setStep] = useState<Step>("phone")
  const [phone, setPhone] = useState("")
  const [normalizedPhone, setNormalizedPhone] = useState("")
  const [otp, setOtp] = useState("")
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [isSavingName, setIsSavingName] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const isBusy = isSendingOtp || isVerifyingOtp || isSavingName

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const startCooldown = (seconds: number) => {
    clearTimer()
    const safeSeconds =
      Number.isFinite(seconds) && seconds > 0
        ? Math.round(seconds)
        : DEFAULT_COOLDOWN_SECONDS
    setCooldown(safeSeconds)
    timerRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearTimer()
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  useEffect(() => {
    return () => {
      clearTimer()
    }
  }, [])

  const resetState = () => {
    clearTimer()
    setStep("phone")
    setPhone("")
    setNormalizedPhone("")
    setOtp("")
    setName("")
    setError(null)
    setInfo(null)
    setIsSendingOtp(false)
    setIsVerifyingOtp(false)
    setIsSavingName(false)
    setCooldown(0)
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      if (isBusy) return
      resetState()
      closeLoginModal()
    }
  }

  const handleClose = () => {
    if (isBusy) return
    resetState()
    closeLoginModal()
  }

  const handleSendOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setInfo(null)

    const normalized = normalizeBdPhone(phone)
    if (!normalized) {
      setError(
        "Please enter a valid 11-digit Bangladesh mobile number (e.g. 017XXXXXXXX)."
      )
      return
    }

    setIsSendingOtp(true)
    try {
      const result = await requestOtp(normalized)
      setNormalizedPhone(normalized)
      setPhone(normalized)
      setOtp("")
      setStep("otp")
      setInfo(result.message)
      startCooldown(result.expiresInSeconds)
    } catch (err) {
      const fieldError = getFieldError(err, "phone")
      setError(
        fieldError ??
          getErrorMessage(err, "Could not send OTP. Please try again.")
      )
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleResendOtp = async () => {
    if (cooldown > 0 || isBusy || !normalizedPhone) return
    setError(null)
    setInfo(null)
    setIsSendingOtp(true)
    try {
      const result = await requestOtp(normalizedPhone)
      setInfo(result.message)
      startCooldown(result.expiresInSeconds)
    } catch (err) {
      const fieldError = getFieldError(err, "phone")
      setError(
        fieldError ??
          getErrorMessage(err, "Could not resend OTP. Please try again.")
      )
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleVerifyOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setInfo(null)

    const trimmedOtp = otp.trim()
    if (!/^\d{4,8}$/.test(trimmedOtp)) {
      setError("Please enter a valid OTP code (4 to 8 digits).")
      return
    }
    if (!normalizedPhone) {
      setStep("phone")
      setError("Please enter your mobile number first.")
      return
    }

    setIsVerifyingOtp(true)
    try {
      const result = await verifyOtp({
        phone: normalizedPhone,
        otp: trimmedOtp,
      })
      if (!result.user.name.trim()) {
        login(result.user, result.accessToken, { keepModalOpen: true })
        setName("")
        setOtp("")
        setStep("name")
        setInfo(
          "Phone verified. Add your name to complete your profile (optional)."
        )
      } else {
        login(result.user, result.accessToken)
        resetState()
        toast.success("Signed in successfully.")
      }
    } catch (err) {
      const fieldError =
        getFieldError(err, "otp") ?? getFieldError(err, "phone")
      setError(
        fieldError ??
          getErrorMessage(err, "Could not verify OTP. Please try again.")
      )
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  const handleSaveName = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setInfo(null)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError("Please enter your full name.")
      return
    }
    if (trimmedName.length > 100) {
      setError("Name must be 100 characters or fewer.")
      return
    }

    setIsSavingName(true)
    try {
      const updated = await updateProfileName(trimmedName)
      updateUser({ name: updated?.name?.trim() || trimmedName })
      toast.success("Profile updated successfully.")
      resetState()
      closeLoginModal()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout()
        resetState()
        setStep("phone")
        setError("Session expired. Please sign in again.")
        return
      }
      setError(
        getErrorMessage(
          err,
          "Could not update your name. Please try again or skip for now."
        )
      )
    } finally {
      setIsSavingName(false)
    }
  }

  const handleSkipName = () => {
    if (isSavingName) return
    resetState()
    closeLoginModal()
  }

  const handleChangeNumber = () => {
    if (isBusy) return
    clearTimer()
    setStep("phone")
    setOtp("")
    setError(null)
    setInfo(null)
    setCooldown(0)
  }

  return (
    <Dialog open={isLoginModalOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className="overflow-hidden p-0 sm:max-w-4xl"
        showCloseButton={!isBusy}
      >
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative hidden flex-col justify-between border-r border-border bg-linear-to-br from-emerald-500/10 via-primary/5 to-background p-8 md:flex lg:p-10">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
                <FaCheck className="text-lg" />
              </div>
              <span className="font-heading text-sm font-bold tracking-wide text-foreground">
                {SITE_CONFIG.shortName} Security
              </span>
            </div>

            <div className="my-auto py-6">
              <DialogTitle className="font-heading text-3xl leading-tight font-extrabold tracking-tight text-foreground">
                Premium Shopping Experience
              </DialogTitle>
              <DialogDescription className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Sign in with your mobile number to get a faster checkout and
                access to your account.
              </DialogDescription>

              <div className="mt-8 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                    <FaShieldAlt className="text-xs" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">
                    Secure Payments & Data Protection
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                    <FaShippingFast className="text-xs" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">
                    Fast Nationwide Delivery
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                    <FaHeadset className="text-xs" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">
                    24/7 Dedicated Customer Support
                  </span>
                </div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} {SITE_CONFIG.name} Inc. All rights
              reserved.
            </div>
          </div>

          <div className="relative flex flex-col justify-between bg-background p-6 sm:p-8 lg:p-10">
            <div className="mb-6 pt-4 md:pt-0">
              <p className="text-xs font-medium tracking-wide text-primary">
                {step === "name"
                  ? "Step 3 of 3"
                  : step === "otp"
                    ? "Step 2 of 2"
                    : "Step 1 of 2"}
              </p>
              <h3 className="font-heading mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {step === "name"
                  ? "Complete your profile"
                  : step === "otp"
                    ? "Verify OTP"
                    : "Sign in with phone"}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {step === "name"
                  ? "Add your name so we can personalize your account. You can skip this for now."
                  : step === "otp"
                    ? `Enter the code sent to ${normalizedPhone || "your mobile number"}.`
                    : "We’ll send a one-time verification code to this number."}
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </div>
            ) : null}

            {info ? (
              <div
                role="status"
                className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
              >
                {info}
              </div>
            ) : null}

            {step === "phone" ? (
              <form className="space-y-4" onSubmit={handleSendOtp} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="auth-phone">Mobile number</Label>
                  <Input
                    id="auth-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="017XXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    aria-invalid={Boolean(error)}
                    aria-describedby="auth-phone-help"
                    disabled={isSendingOtp}
                    required
                  />
                  <p
                    id="auth-phone-help"
                    className="text-xs text-muted-foreground"
                  >
                    Bangladesh mobile number only. No password needed.
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSendingOtp}
                >
                  {isSendingOtp ? "Sending OTP..." : "Send OTP"}
                </Button>

                <p className="text-xs text-muted-foreground">
                  Sign in uses phone OTP. Email/password sign-in is not
                  available yet.
                </p>
              </form>
            ) : null}

            {step === "otp" ? (
              <form className="space-y-4" onSubmit={handleVerifyOtp} noValidate>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">OTP sent to</p>
                    <p className="truncate text-sm font-medium text-foreground">
                      {normalizedPhone}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleChangeNumber}
                    disabled={isBusy}
                  >
                    Change number
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="auth-otp">OTP code</Label>
                  <Input
                    id="auth-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))
                    }
                    aria-invalid={Boolean(error)}
                    aria-describedby="auth-otp-help"
                    disabled={isVerifyingOtp}
                    maxLength={8}
                    required
                  />
                  <p
                    id="auth-otp-help"
                    className="text-xs text-muted-foreground"
                  >
                    Enter the 4–8 digit code from your SMS.
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isVerifyingOtp}
                >
                  {isVerifyingOtp ? "Verifying..." : "Verify & Sign In"}
                </Button>

                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    {cooldown > 0
                      ? `Resend available in ${cooldown}s`
                      : "Didn’t get the code?"}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResendOtp}
                    disabled={cooldown > 0 || isBusy}
                  >
                    {isSendingOtp ? "Sending..." : "Resend OTP"}
                  </Button>
                </div>
              </form>
            ) : null}

            {step === "name" ? (
              <form className="space-y-4" onSubmit={handleSaveName} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="auth-name">Full name</Label>
                  <Input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={Boolean(error)}
                    disabled={isSavingName}
                    maxLength={100}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSavingName}
                >
                  {isSavingName ? "Saving..." : "Save & Continue"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={handleSkipName}
                  disabled={isSavingName}
                >
                  Skip for now
                </Button>
              </form>
            ) : null}

            <div className="mt-8 space-y-4 text-center">
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                By continuing, you agree to our{" "}
                <Link
                  href={SITE_CONFIG.legal.terms.href}
                  className="underline hover:text-foreground"
                  onClick={handleClose}
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href={SITE_CONFIG.legal.privacy.href}
                  className="underline hover:text-foreground"
                  onClick={handleClose}
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
