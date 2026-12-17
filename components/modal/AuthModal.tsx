"use client"

import { SITE_CONFIG } from "@/lib/config/site.config"
import Link from "next/link"
import {
  FaShieldAlt,
  FaShippingFast,
  FaHeadset,
  FaCheck,
} from "react-icons/fa"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { useAuth } from "@/context/AuthContext"

export default function AuthModal() {
  const {
    isLoginModalOpen,
    closeLoginModal,
    modalMode,
  } = useAuth()

  return (
    <Dialog
      open={isLoginModalOpen}
      onOpenChange={(open) => {
        if (!open) {
          closeLoginModal()
        }
      }}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-4xl">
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
              <h2 className="font-heading text-3xl leading-tight font-extrabold tracking-tight text-foreground">
                Premium Shopping Experience
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Join thousands of happy customers and get access to exclusive
                hardware deals and faster checkout.
              </p>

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
              <h3 className="font-heading text-sm font-bold tracking-tight text-foreground sm:text-base">
                {modalMode === "login" ? "Customer Login" : "Create Account"}
              </h3>
            </div>

            <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              <p>
                Customer Login & Registration (Email & Password) is currently
                awaiting backend integration. You can still browse, add to cart,
                place orders, and track orders directly without logging in.
              </p>
              <div className="flex flex-col gap-2">
                <Button asChild className="w-full">
                  <Link href="/track-order" onClick={closeLoginModal}>
                    Track Your Order
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={closeLoginModal}
                >
                  Continue Browsing
                </Button>
              </div>
            </div>

            <div className="mt-8 space-y-4 text-center">
              <p className="text-[10px] leading-relaxed text-muted-foreground">
                By continuing, you agree to our{" "}
                <Link
                  href={SITE_CONFIG.legal.terms.href}
                  className="underline hover:text-foreground"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  href={SITE_CONFIG.legal.privacy.href}
                  className="underline hover:text-foreground"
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
