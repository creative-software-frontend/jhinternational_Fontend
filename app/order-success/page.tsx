import type { Metadata } from "next"
import Link from "next/link"
import { FaCheckCircle, FaHeadset } from "react-icons/fa"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { SITE_CONFIG } from "@/lib/config/site.config"

export const metadata: Metadata = {
  title: "Order Confirmed",
  description: `Your order with ${SITE_CONFIG.name} has been confirmed.`,
}

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; phone?: string }>
}) {
  const params = await searchParams
  const order = params.order?.trim()
  const phone = params.phone?.trim()
  const orderId = order || "Pending"

  return (
    <main className="min-h-screen bg-slate-50/50 px-4 py-16 text-foreground sm:px-6 lg:px-8">
      <div className="page-shell flex items-center justify-center">
        <Card className="w-full max-w-xl text-center">
          <CardContent className="flex flex-col items-center gap-5 py-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <FaCheckCircle className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h1 className="font-heading text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                Order Confirmed
              </h1>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Thank you for shopping with {SITE_CONFIG.name}. Your order has
                been received and our team will contact you shortly to confirm
                delivery.
              </p>
            </div>

            <div className="w-full rounded-xl border border-border bg-muted/30 p-4 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                  Order ID
                </span>
                <span className="font-mono text-sm font-black text-foreground">
                  {orderId}
                </span>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              <Button asChild size="lg" className="font-bold">
                <Link
                  href={
                    order
                      ? `/track-order?order=${encodeURIComponent(order)}${
                          phone ? `&phone=${encodeURIComponent(phone)}` : ""
                        }`
                      : "/track-order"
                  }
                >
                  Track Your Order
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="font-bold">
                <Link href="/">Continue Shopping</Link>
              </Button>
            </div>

            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <FaHeadset className="text-primary" />
              Need help? Call{" "}
              <a
                href={`tel:${SITE_CONFIG.contact.hotlineShort}`}
                className="font-semibold text-foreground hover:text-primary"
              >
                {SITE_CONFIG.contact.hotlineShort}
              </a>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
