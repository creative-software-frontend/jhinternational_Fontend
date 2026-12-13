import type { Metadata } from "next"
import { SITE_CONFIG } from "@/lib/config/site.config"
import TrackOrderClient from "./TrackOrderClient"

export const metadata: Metadata = {
  title: "Track Your Order",
  description: `Track your ${SITE_CONFIG.name} order and view live delivery updates.`,
}

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>
}) {
  const params = await searchParams
  const orderId = params.order?.trim() ?? ""

  return <TrackOrderClient key={orderId || "empty"} initialOrderId={orderId} />
}
