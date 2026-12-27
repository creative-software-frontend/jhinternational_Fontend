"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  FaCheck,
  FaEye,
  FaEyeSlash,
  FaHeadset,
  FaShieldAlt,
  FaShippingFast,
} from "react-icons/fa"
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
  loginWithEmail,
  normalizeBdPhone,
  registerWithEmail,
  requestOtp,
  updateProfileName,
  verifyOtp,
} from "@/lib/api/auth.api"
import { SITE_CONFIG } from "@/lib/config/site.config"
import { cn } from "@/lib/utils"

type Step = "phone" | "otp" | "name"
type AuthMethod = "phone" | "email"
type EmailMode = "login" | "register"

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
  const {
    isLoginModalOpen,
    modalMode,
    closeLoginModal,
    login,
    logout,
    updateUser,
  } = useAuth()

  const [step, setStep] = useState<Step>("phone")
  const [authMethod, setAuthMethod] = useState<AuthMethod>("phone")
  const [emailMode, setEmailMode] = useState<EmailMode>("login")
  const [phone, setPhone] = useState("")
  const [normalizedPhone, setNormalizedPhone] = useState("")
  const [otp, setOtp] = useState("")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [emailName, setEmailName] = useState("")
  const [emailPassword, setEmailPassword] = useState("")
  const [emailPasswordConfirmation, setEmailPasswordConfirmation] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [isSavingName, setIsSavingName] = useState(false)
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const wasOpenRef = useRef(false)

  const isBusy =
    isSendingOtp || isVerifyingOtp || isSavingName || isSubmittingEmail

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
    if (isLoginModalOpen && !wasOpenRef.current) {
      if (modalMode === "register") {
        setAuthMethod("email")
        setEmailMode("register")
      } else {
        setAuthMethod("phone")
        setEmailMode("login")
      }
    }
    wasOpenRef.current = isLoginModalOpen
  }, [isLoginModalOpen, modalMode])

  useEffect(() => {
    return () => {
      clearTimer()
    }
  }, [])

  const clearEmailFields = () => {
    setEmail("")
    setEmailName("")
    setEmailPassword("")
    setEmailPasswordConfirmation("")
    setShowPassword(false)
    setShowConfirmPassword(false)
    setFieldErrors({})
    setError(null)
    setInfo(null)
  }

  const resetState = () => {
    clearTimer()
    setStep("phone")
    setAuthMethod("phone")
    setEmailMode("login")
    setPhone("")
    setNormalizedPhone("")
    setOtp("")
    setName("")
    clearEmailFields()
    setIsSendingOtp(false)
    setIsVerifyingOtp(false)
    setIsSavingName(false)
    setIsSubmittingEmail(false)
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

  const handleAuthMethodChange = (method: AuthMethod) => {
    if (isBusy) return
    clearTimer()
    setStep("phone")
    setPhone("")
    setNormalizedPhone("")
    setOtp("")
    setName("")
    setCooldown(0)
    clearEmailFields()
    setEmailMode("login")
    setAuthMethod(method)
  }

  const handleEmailModeChange = (mode: EmailMode) => {
    if (isBusy || mode === emailMode) return
    clearEmailFields()
    setAuthMethod("email")
    setEmailMode(mode)
  }

  const applyEmailError = (err: unknown, fallback: string) => {
    const nameError = getFieldError(err, "name")
    const emailError = getFieldError(err, "email")
    const passwordError = getFieldError(err, "password")
    const confirmationError =
      getFieldError(err, "passwordConfirmation") ??
      getFieldError(err, "password_confirmation")

    setFieldErrors({
      ...(nameError ? { name: nameError } : {}),
      ...(emailError ? { email: emailError } : {}),
      ...(passwordError ? { password: passwordError } : {}),
      ...(confirmationError ? { passwordConfirmation: confirmationError } : {}),
    })
    setError(getErrorMessage(err, fallback))
  }

  const handleSendOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isBusy) return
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
    if (isBusy) return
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

  const handleEmailSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isBusy) return
    setError(null)
    setInfo(null)
    setFieldErrors({})

    setIsSubmittingEmail(true)
    try {
      const result =
        emailMode === "login"
          ? await loginWithEmail({ email, password: emailPassword })
          : await registerWithEmail({
              name: emailName,
              email,
              password: emailPassword,
              passwordConfirmation: emailPasswordConfirmation,
            })
      login(result.user, result.accessToken)
      resetState()
      toast.success(
        emailMode === "login"
          ? "Signed in successfully."
          : "Account created successfully."
      )
    } catch (err) {
      applyEmailError(
        err,
        emailMode === "login"
          ? "Could not sign in. Please try again."
          : "Could not create your account. Please try again."
      )
    } finally {
      setIsSubmittingEmail(false)
    }
  }

  const handleSaveName = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isBusy) return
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

  const isEmailAuth = step === "phone" && authMethod === "email"
  const isRegisterView = isEmailAuth && emailMode === "register"
  const showMethodTabs = step === "phone" && !isRegisterView

  const stepBadge =
    step === "name"
      ? "Step 3 of 3"
      : step === "otp"
        ? "Step 2 of 2"
        : isRegisterView
          ? "New Account"
          : null

  const formTitle =
    step === "name"
      ? "Complete your profile"
      : step === "otp"
        ? "Verify OTP"
        : isRegisterView
          ? "Create your account"
          : isEmailAuth
            ? "Sign in with email"
            : "Sign in to your account"

  const formDescription =
    step === "name"
      ? "Add your name so we can personalize your account. You can skip this for now."
      : step === "otp"
        ? `Enter the code sent to ${normalizedPhone || "your mobile number"}.`
        : isRegisterView
          ? "Fill in your details below to get started."
          : isEmailAuth
            ? "Enter your email and password to continue."
            : "Enter your Bangladesh mobile number to receive a one-time code."

  return (
    <Dialog open={isLoginModalOpen} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-h-[92dvh] overflow-y-auto p-0 sm:max-w-4xl"
        showCloseButton={!isBusy}
      >
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="relative hidden flex-col justify-between border-r border-border bg-linear-to-br from-emerald-500/10 via-primary/5 to-background p-8 md:flex">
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
                {isRegisterView
                  ? `Join ${SITE_CONFIG.shortName}`
                  : "Premium Shopping Experience"}
              </DialogTitle>
              <DialogDescription className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Sign in with your mobile number or email and password for faster
                checkout and order tracking.
              </DialogDescription>

              <div className="mt-8 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                    <FaShieldAlt className="text-xs" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">
                    Secure Payments &amp; Data Protection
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

          <div className="relative flex min-w-0 flex-col justify-between bg-background p-6 sm:p-8">
            <div>
              <div className="mb-5 pt-2 md:pt-0">
                {stepBadge ? (
                  <p className="mb-1 text-xs font-semibold tracking-wide text-primary">
                    {stepBadge}
                  </p>
                ) : null}
                <h3 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {formTitle}
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {formDescription}
                </p>
              </div>

              {showMethodTabs ? (
                <div
                  role="tablist"
                  aria-label="Authentication method"
                  className="mb-5 grid grid-cols-2 border-b border-border"
                >
                  <button
                    type="button"
                    role="tab"
                    id="auth-method-phone"
                    aria-selected={authMethod === "phone"}
                    aria-controls="auth-panel-phone"
                    disabled={isBusy}
                    onClick={() => handleAuthMethodChange("phone")}
                    className={cn(
                      "-mb-px cursor-pointer border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
                      authMethod === "phone"
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Phone OTP
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="auth-method-email"
                    aria-selected={authMethod === "email"}
                    aria-controls="auth-panel-email"
                    disabled={isBusy}
                    onClick={() => handleAuthMethodChange("email")}
                    className={cn(
                      "-mb-px cursor-pointer border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
                      authMethod === "email"
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Email &amp; Password
                  </button>
                </div>
              ) : null}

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

              {step === "phone" && authMethod === "phone" ? (
                <form
                  role="tabpanel"
                  id="auth-panel-phone"
                  aria-labelledby="auth-method-phone"
                  className="space-y-4"
                  onSubmit={handleSendOtp}
                  noValidate
                >
                  <div className="space-y-1.5">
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
                      Works for both existing and new customers. No password
                      needed.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSendingOtp}
                  >
                    {isSendingOtp ? "Sending OTP..." : "Send OTP"}
                  </Button>
                </form>
              ) : null}

              {step === "phone" && authMethod === "email" ? (
                <div
                  role="tabpanel"
                  id="auth-panel-email"
                  aria-labelledby={
                    showMethodTabs ? "auth-method-email" : undefined
                  }
                >
                  <form
                    className="space-y-3.5"
                    onSubmit={handleEmailSubmit}
                    noValidate
                  >
                    {isRegisterView ? (
                      <div className="space-y-1.5">
                        <Label htmlFor="auth-email-name">Full name</Label>
                        <Input
                          id="auth-email-name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          placeholder="Your full name"
                          value={emailName}
                          onChange={(e) => setEmailName(e.target.value)}
                          aria-invalid={Boolean(fieldErrors.name)}
                          aria-describedby={
                            fieldErrors.name
                              ? "auth-email-name-error"
                              : undefined
                          }
                          disabled={isBusy}
                          maxLength={100}
                          required
                        />
                        {fieldErrors.name ? (
                          <p
                            id="auth-email-name-error"
                            role="alert"
                            className="text-xs text-destructive"
                          >
                            {fieldErrors.name}
                          </p>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="space-y-1.5">
                      <Label htmlFor="auth-email">Email address</Label>
                      <Input
                        id="auth-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={
                          fieldErrors.email ? "auth-email-error" : undefined
                        }
                        disabled={isBusy}
                        required
                      />
                      {fieldErrors.email ? (
                        <p
                          id="auth-email-error"
                          role="alert"
                          className="text-xs text-destructive"
                        >
                          {fieldErrors.email}
                        </p>
                      ) : null}
                    </div>

                    <div
                      className={cn(
                        "grid grid-cols-1 gap-3.5",
                        isRegisterView && "sm:grid-cols-2"
                      )}
                    >
                      <div className="space-y-1.5">
                        <Label htmlFor="auth-email-password">Password</Label>
                        <div className="relative">
                          <Input
                            id="auth-email-password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete={
                              isRegisterView
                                ? "new-password"
                                : "current-password"
                            }
                            placeholder={
                              isRegisterView
                                ? "Min. 8 characters"
                                : "Enter password"
                            }
                            value={emailPassword}
                            onChange={(e) => setEmailPassword(e.target.value)}
                            aria-invalid={Boolean(fieldErrors.password)}
                            aria-describedby={
                              fieldErrors.password
                                ? "auth-email-password-error"
                                : undefined
                            }
                            className="pr-10"
                            disabled={isBusy}
                            required
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={
                              showPassword ? "Hide password" : "Show password"
                            }
                            aria-pressed={showPassword}
                            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            onClick={() => setShowPassword((prev) => !prev)}
                            disabled={isBusy}
                          >
                            {showPassword ? (
                              <FaEyeSlash className="size-4" />
                            ) : (
                              <FaEye className="size-4" />
                            )}
                          </Button>
                        </div>
                        {fieldErrors.password ? (
                          <p
                            id="auth-email-password-error"
                            role="alert"
                            className="text-xs text-destructive"
                          >
                            {fieldErrors.password}
                          </p>
                        ) : null}
                      </div>

                      {isRegisterView ? (
                        <div className="space-y-1.5">
                          <Label htmlFor="auth-email-password-confirmation">
                            Confirm password
                          </Label>
                          <div className="relative">
                            <Input
                              id="auth-email-password-confirmation"
                              name="passwordConfirmation"
                              type={showConfirmPassword ? "text" : "password"}
                              autoComplete="new-password"
                              placeholder="Re-enter password"
                              value={emailPasswordConfirmation}
                              onChange={(e) =>
                                setEmailPasswordConfirmation(e.target.value)
                              }
                              aria-invalid={Boolean(
                                fieldErrors.passwordConfirmation
                              )}
                              aria-describedby={
                                fieldErrors.passwordConfirmation
                                  ? "auth-email-password-confirmation-error"
                                  : undefined
                              }
                              className="pr-10"
                              disabled={isBusy}
                              required
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={
                                showConfirmPassword
                                  ? "Hide confirm password"
                                  : "Show confirm password"
                              }
                              aria-pressed={showConfirmPassword}
                              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                              onClick={() =>
                                setShowConfirmPassword((prev) => !prev)
                              }
                              disabled={isBusy}
                            >
                              {showConfirmPassword ? (
                                <FaEyeSlash className="size-4" />
                              ) : (
                                <FaEye className="size-4" />
                              )}
                            </Button>
                          </div>
                          {fieldErrors.passwordConfirmation ? (
                            <p
                              id="auth-email-password-confirmation-error"
                              role="alert"
                              className="text-xs text-destructive"
                            >
                              {fieldErrors.passwordConfirmation}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <Button type="submit" className="w-full" disabled={isBusy}>
                      {isSubmittingEmail
                        ? isRegisterView
                          ? "Creating account..."
                          : "Signing in..."
                        : isRegisterView
                          ? "Create Account"
                          : "Sign In"}
                    </Button>
                  </form>

                  <div className="mt-4 flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
                    {isRegisterView ? (
                      <>
                        <p>
                          Already have an account?{" "}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleEmailModeChange("login")}
                            className="cursor-pointer font-semibold text-primary hover:underline"
                          >
                            Sign in
                          </button>
                        </p>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAuthMethodChange("phone")}
                          className="cursor-pointer text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                        >
                          Or continue with Phone OTP
                        </button>
                      </>
                    ) : (
                      <p>
                        Don&apos;t have an account?{" "}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleEmailModeChange("register")}
                          className="cursor-pointer font-semibold text-primary hover:underline"
                        >
                          Create account
                        </button>
                      </p>
                    )}
                  </div>
                </div>
              ) : null}

              {step === "otp" ? (
                <form
                  className="space-y-4"
                  onSubmit={handleVerifyOtp}
                  noValidate
                >
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">
                        OTP sent to
                      </p>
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

                  <div className="space-y-1.5">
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
                <form
                  className="space-y-4"
                  onSubmit={handleSaveName}
                  noValidate
                >
                  <div className="space-y-1.5">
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
            </div>

            <div className="mt-6 text-center">
              <p className="text-[11px] leading-relaxed text-muted-foreground">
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
