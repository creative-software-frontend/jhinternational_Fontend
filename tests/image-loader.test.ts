import { afterAll, beforeEach, describe, expect, it } from "vitest"
import imageLoader from "@/lib/image-loader"

const ENV_KEY = "NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT"
const originalEndpoint = process.env[ENV_KEY]
const STORAGE_IMAGE = "https://app.nextgenitsolutionbd.com/storage/banners/a.webp"
const IMAGEKIT_ENDPOINT = "https://ik.imagekit.io/jhinternational"

describe("imageLoader", () => {
  beforeEach(() => {
    delete process.env[ENV_KEY]
  })

  afterAll(() => {
    if (originalEndpoint === undefined) {
      delete process.env[ENV_KEY]
    } else {
      process.env[ENV_KEY] = originalEndpoint
    }
  })

  it("rewrites storage URLs with default quality 75", () => {
    process.env[ENV_KEY] = IMAGEKIT_ENDPOINT

    expect(imageLoader({ src: STORAGE_IMAGE, width: 640 })).toBe(
      `${IMAGEKIT_ENDPOINT}/banners/a.webp?tr=w-640,q-75,f-auto`
    )
  })

  it("uses custom quality when provided", () => {
    process.env[ENV_KEY] = IMAGEKIT_ENDPOINT

    expect(imageLoader({ src: STORAGE_IMAGE, width: 1200, quality: 80 })).toBe(
      `${IMAGEKIT_ENDPOINT}/banners/a.webp?tr=w-1200,q-80,f-auto`
    )
  })

  it("trims trailing slashes on the ImageKit endpoint", () => {
    process.env[ENV_KEY] = `${IMAGEKIT_ENDPOINT}///  `

    expect(imageLoader({ src: STORAGE_IMAGE, width: 480 })).toBe(
      `${IMAGEKIT_ENDPOINT}/banners/a.webp?tr=w-480,q-75,f-auto`
    )
  })

  it("preserves existing query params using &tr=", () => {
    process.env[ENV_KEY] = IMAGEKIT_ENDPOINT

    expect(
      imageLoader({
        src: "https://app.nextgenitsolutionbd.com/storage/banners/a.webp?v=2",
        width: 800,
      })
    ).toBe(
      `${IMAGEKIT_ENDPOINT}/banners/a.webp?v=2&tr=w-800,q-75,f-auto`
    )
  })

  it("leaves local static assets and other domains untouched", () => {
    process.env[ENV_KEY] = IMAGEKIT_ENDPOINT

    const untouched = [
      "/images/icon.png",
      "/_next/static/media/heroImage.abc123.jpg",
      "https://example.com/banners/a.webp",
      "https://app.nextgenitsolutionbd.com/other/a.webp",
      "https://app.nextgenitsolutionbd.com/storage/",
    ]

    for (const src of untouched) {
      expect(imageLoader({ src, width: 640 })).toBe(src)
    }
  })

  it("returns src unchanged when the endpoint is unset or blank", () => {
    expect(imageLoader({ src: STORAGE_IMAGE, width: 640 })).toBe(STORAGE_IMAGE)

    process.env[ENV_KEY] = "   "
    expect(imageLoader({ src: STORAGE_IMAGE, width: 640 })).toBe(STORAGE_IMAGE)
  })

  it("clamps quality and guards invalid width", () => {
    process.env[ENV_KEY] = IMAGEKIT_ENDPOINT

    expect(imageLoader({ src: STORAGE_IMAGE, width: 0, quality: 150 })).toBe(
      `${IMAGEKIT_ENDPOINT}/banners/a.webp?tr=w-800,q-100,f-auto`
    )
    expect(imageLoader({ src: STORAGE_IMAGE, width: 320.6, quality: 0 })).toBe(
      `${IMAGEKIT_ENDPOINT}/banners/a.webp?tr=w-321,q-1,f-auto`
    )
  })
})
