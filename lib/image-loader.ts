import type { ImageLoaderProps } from "next/image"

const STORAGE_ORIGIN_PREFIX = "https://app.nextgenitsolutionbd.com/storage/"

export default function imageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  const endpoint =
    process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT?.trim().replace(/\/+$/, "") ??
    ""

  if (!endpoint || !src.startsWith(STORAGE_ORIGIN_PREFIX)) {
    return src
  }

  const relativePath = src
    .slice(STORAGE_ORIGIN_PREFIX.length)
    .replace(/^\/+/, "")
  if (!relativePath) {
    return src
  }

  const safeWidth = Number.isFinite(width) && width > 0 ? Math.round(width) : 800
  const rawQ = quality ?? 75
  const safeQuality = Number.isFinite(rawQ)
    ? Math.min(100, Math.max(1, Math.round(rawQ)))
    : 75

  const separator = relativePath.includes("?") ? "&" : "?"
  return `${endpoint}/${relativePath}${separator}tr=w-${safeWidth},q-${safeQuality},f-auto`
}
