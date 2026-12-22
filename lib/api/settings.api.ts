import { apiFetch, isMockMode } from "./client"
import { SITE_CONFIG } from "@/lib/config/site.config"

export interface LiveCompanySettingsDto {
  office_name: string | null
  slogan: string | null
  description: string | null
  office_hours: string | null
  address: string | null
  map_url: string | null
  website_label: string | null
  website_url: string | null
  email: string | null
  phone: string | null
  phone_2: string | null
  whatsapp: string | null
  whatsapp_2: string | null
  pabx_hotline: string | null
  sales_hotline: string | null
  career: string | null
  corporate_status: string | null
  reg_no: string | null
  trading_id: string | null
}

export interface ResolvedCompanySettings {
  officeName: string
  slogan: string
  description: string
  officeHours: string
  address: string
  mapEmbedUrl: string
  websiteLabel: string
  websiteUrl: string
  email: string
  phones: string[]
  hotlineShort: string
  whatsapp: string
  whatsapp2: string
  pabxHotline: string
  salesHotline: string
  career: string
  corporateStatus: string
  regNo: string
  tradingId: string
}

const DEFAULT_MAP_EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3538.312932169006!2d90.4096674751987!3d23.731253778683403!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755b8f621647fcf%3A0x6bcbf4197983235!2sJh%20International!5e1!3m2!1sen!2sus!4v1795098212596!5m2!1sen!2sus"

export function isSafeGoogleMapsEmbedUrl(value: string | null | undefined): boolean {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  return trimmed.startsWith("https://www.google.com/maps/embed")
}

function clean(value: string | null | undefined): string | undefined {
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed : undefined
}

function uniqueStrings(values: Array<string | undefined>): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const value of values) {
    if (!value) continue
    if (seen.has(value)) continue
    seen.add(value)
    out.push(value)
  }
  return out
}

export function getDefaultCompanySettings(): ResolvedCompanySettings {
  return {
    officeName: SITE_CONFIG.name,
    slogan: "",
    description: "",
    officeHours: SITE_CONFIG.contact.hours,
    address: SITE_CONFIG.contact.address.full,
    mapEmbedUrl: DEFAULT_MAP_EMBED_URL,
    websiteLabel: SITE_CONFIG.shortName,
    websiteUrl: SITE_CONFIG.url,
    email: SITE_CONFIG.contact.email,
    phones: [...SITE_CONFIG.contact.phones],
    hotlineShort: SITE_CONFIG.contact.hotlineShort,
    whatsapp: SITE_CONFIG.contact.hotlineShort,
    whatsapp2: "",
    pabxHotline: "",
    salesHotline: "",
    career: SITE_CONFIG.contact.careersEmail,
    corporateStatus: "",
    regNo: "",
    tradingId: "",
  }
}

export function mergeCompanySettings(
  live: LiveCompanySettingsDto | null | undefined
): ResolvedCompanySettings {
  const defaults = getDefaultCompanySettings()
  if (!live) return defaults

  const officeName = clean(live.office_name) ?? defaults.officeName
  const officeHours = clean(live.office_hours) ?? defaults.officeHours
  const address = clean(live.address) ?? defaults.address
  const email = clean(live.email) ?? defaults.email
  const websiteLabel = clean(live.website_label) ?? defaults.websiteLabel
  const websiteUrl = clean(live.website_url) ?? defaults.websiteUrl
  const slogan = clean(live.slogan) ?? defaults.slogan
  const description = clean(live.description) ?? defaults.description

  const phone = clean(live.phone)
  const phone2 = clean(live.phone_2)
  const pabx = clean(live.pabx_hotline)
  const sales = clean(live.sales_hotline)
  const livePhones = uniqueStrings([phone, phone2, pabx, sales])
  const phones =
    livePhones.length > 0 ? livePhones : uniqueStrings([...defaults.phones])
  const hotlineShort = phone ?? defaults.hotlineShort

  const mapEmbedUrl = isSafeGoogleMapsEmbedUrl(live.map_url)
    ? (live.map_url as string).trim()
    : defaults.mapEmbedUrl

  return {
    officeName,
    slogan,
    description,
    officeHours,
    address,
    mapEmbedUrl,
    websiteLabel,
    websiteUrl,
    email,
    phones: phones.length > 0 ? phones : defaults.phones,
    hotlineShort,
    whatsapp: clean(live.whatsapp) ?? defaults.whatsapp,
    whatsapp2: clean(live.whatsapp_2) ?? defaults.whatsapp2,
    pabxHotline: pabx ?? defaults.pabxHotline,
    salesHotline: sales ?? defaults.salesHotline,
    career: clean(live.career) ?? defaults.career,
    corporateStatus: clean(live.corporate_status) ?? defaults.corporateStatus,
    regNo: clean(live.reg_no) ?? defaults.regNo,
    tradingId: clean(live.trading_id) ?? defaults.tradingId,
  }
}

export async function getCompanySettings(options?: {
  fresh?: boolean
}): Promise<ResolvedCompanySettings> {
  if (isMockMode()) return getDefaultCompanySettings()

  try {
    const response = await apiFetch<LiveCompanySettingsDto | null>(
      "/company-settings",
      options?.fresh ? { cache: "no-store" } : { next: { revalidate: 300 } }
    )
    return mergeCompanySettings(response.data)
  } catch {
    // Layout-safe fallback: never break the storefront on settings fetch issues.
    return getDefaultCompanySettings()
  }
}
