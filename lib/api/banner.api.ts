import type { ResolvedBanners } from "@/lib/data/types"
import { adaptLiveBanners } from "./adapters/banner.adapter"
import { apiFetch, isMockMode } from "./client"

const EMPTY_BANNERS: ResolvedBanners = { sliders: [] }

export async function getBanners(): Promise<ResolvedBanners> {
  if (isMockMode()) return EMPTY_BANNERS

  try {
    const response = await apiFetch<unknown>("/banners", {
      next: { revalidate: 60 },
    })
    return adaptLiveBanners(response.data)
  } catch (error) {
    console.warn("[banners] getBanners() failed; using fallback hero.", error)
    return EMPTY_BANNERS
  }
}
