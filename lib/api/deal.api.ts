import type { ResolvedDeals } from "@/lib/data/types"
import { adaptLiveDeals } from "./adapters/deal.adapter"
import { apiFetch, isMockMode } from "./client"

const EMPTY_DEALS: ResolvedDeals = {}

export async function getDeals(): Promise<ResolvedDeals> {
  if (isMockMode()) return EMPTY_DEALS

  try {
    const response = await apiFetch<unknown>("/deals", {
      next: { revalidate: 60 },
    })
    return adaptLiveDeals(response.data)
  } catch (error) {
    console.warn("[deals] getDeals() failed; hiding hurry up deals.", error)
    return EMPTY_DEALS
  }
}
