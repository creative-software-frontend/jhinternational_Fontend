import { adaptLiveProductList } from "./product.adapter"
import { stripHtmlToParagraphs } from "./product.adapter"
import type { Product } from "@/lib/data/types"

export interface BlogCategory {
  id: string
  name: string
  slug: string
  blogsCount?: number
}

export interface BlogPost {
  id: string
  title: string
  slug: string
  excerpt: string
  category: string
  author: string
  date: string
  readTime: string
  image: string
  featured?: boolean
  badge?: string | null
  content?: string
  contentHtml?: string
  related?: BlogPost[]
  relatedProducts?: Product[]
}

export interface LiveBlogCategoryDto {
  id: number | string
  name: string
  slug: string
  sort_order?: number | null
  blogs_count?: number | null
}

export interface LiveBlogCategoryRef {
  id?: number | string
  name?: string
  slug?: string
}

export interface LiveBlogDto {
  id: number | string
  title: string
  slug: string
  excerpt?: string | null
  content?: string | null
  image?: string | null
  is_featured?: boolean | null
  badge?: string | null
  author_name?: string | null
  read_time_minutes?: number | null
  read_time?: string | null
  published_at?: string | null
  published_date?: string | null
  views_count?: number | null
  products_count?: number | null
  category?: LiveBlogCategoryRef | string | null
  related_products?: unknown
  related_blogs?: unknown
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function toStringOrEmpty(value: unknown): string {
  if (typeof value === "string") return value.trim()
  if (typeof value === "number" && Number.isFinite(value)) return String(value)
  return ""
}

function toOptionalNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

function formatDateLabel(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ""
  // If it already looks like a human-readable label (no "T" and has letters), keep it.
  if (/[A-Za-z]/.test(trimmed) && !trimmed.includes("T")) return trimmed
  const date = new Date(trimmed)
  if (Number.isNaN(date.getTime())) return trimmed
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "2-digit",
    year: "numeric",
  }).format(date)
}

function resolveImage(value: unknown): string {
  const raw = toStringOrEmpty(value)
  if (!raw) return "/images/icon.png"
  // Accept absolute http(s) URLs or local public paths.
  if (/^https?:\/\//i.test(raw) || raw.startsWith("/")) return raw
  // Reject broken/relative backend paths (e.g. "storage/blogs/x.jpg") safely.
  return "/images/icon.png"
}

function resolveCategory(value: LiveBlogDto["category"]): string {
  if (typeof value === "string") return value.trim() || "General"
  if (isRecord(value)) {
    const name = toStringOrEmpty(value.name)
    if (name) return name
    const slug = toStringOrEmpty(value.slug)
    if (slug) return slug
  }
  return "General"
}

function resolveReadTime(raw: LiveBlogDto): string {
  const direct = toStringOrEmpty(raw.read_time)
  if (direct) return direct
  const minutes = toOptionalNumber(raw.read_time_minutes)
  if (minutes !== undefined && minutes > 0) {
    const rounded = Math.max(1, Math.round(minutes))
    return `${rounded} min read`
  }
  return "1 min read"
}

function resolveDate(raw: LiveBlogDto): string {
  const publishedDate = toStringOrEmpty(raw.published_date)
  if (publishedDate) return formatDateLabel(publishedDate)
  const publishedAt = toStringOrEmpty(raw.published_at)
  if (publishedAt) return formatDateLabel(publishedAt)
  return ""
}

function adaptRelatedBlog(raw: unknown): BlogPost | null {
  if (!isRecord(raw)) return null
  const id = toStringOrEmpty(raw.id)
  const slug = toStringOrEmpty(raw.slug)
  const title = toStringOrEmpty(raw.title)
  if (!id || !slug || !title) return null
  // related blog items use the same shape as list items
  return adaptLiveBlog(raw as unknown as LiveBlogDto)
}

export function adaptLiveBlogCategory(raw: unknown): BlogCategory | null {
  if (!isRecord(raw)) return null
  const id = toStringOrEmpty(raw.id)
  const name = toStringOrEmpty(raw.name)
  const slug = toStringOrEmpty(raw.slug)
  if (!id || !name || !slug) return null
  const blogsCount = toOptionalNumber(raw.blogs_count)
  return {
    id,
    name,
    slug,
    ...(blogsCount !== undefined ? { blogsCount } : {}),
  }
}

export function adaptLiveBlogCategoryList(items: unknown): BlogCategory[] {
  if (!Array.isArray(items)) return []
  return items
    .map((item) => adaptLiveBlogCategory(item))
    .filter((item): item is BlogCategory => item !== null)
}

export function adaptLiveBlog(
  raw:
    | LiveBlogDto
    | (Record<string, unknown> & {
        id: unknown
        slug: unknown
        title: unknown
      }),
  rootRelatedBlogs?: unknown
): BlogPost {
  const dto = raw as LiveBlogDto
  const contentRaw = typeof dto.content === "string" ? dto.content : ""
  const content = contentRaw ? stripHtmlToParagraphs(contentRaw) : ""

  const relatedSource =
    rootRelatedBlogs !== undefined ? rootRelatedBlogs : dto.related_blogs
  const related = Array.isArray(relatedSource)
    ? relatedSource
        .map((item) => adaptRelatedBlog(item))
        .filter((item): item is BlogPost => item !== null)
    : undefined

  const relatedProducts = Array.isArray(dto.related_products)
    ? adaptLiveProductList(dto.related_products)
    : undefined

  const image = resolveImage(dto.image)

  return {
    id: toStringOrEmpty(dto.id),
    title: toStringOrEmpty(dto.title),
    slug: toStringOrEmpty(dto.slug),
    excerpt: toStringOrEmpty(dto.excerpt),
    category: resolveCategory(dto.category),
    author: toStringOrEmpty(dto.author_name) || "JH International",
    date: resolveDate(dto),
    readTime: resolveReadTime(dto),
    image,
    featured: dto.is_featured === true,
    badge: dto.badge ?? undefined,
    ...(content ? { content } : {}),
    ...(contentRaw ? { contentHtml: contentRaw } : {}),
    ...(related && related.length > 0 ? { related } : {}),
    ...(relatedProducts && relatedProducts.length > 0
      ? { relatedProducts }
      : {}),
  }
}

export function adaptLiveBlogList(items: unknown): BlogPost[] {
  if (!Array.isArray(items)) return []
  return items
    .filter(isRecord)
    .map((item) => adaptLiveBlog(item as unknown as LiveBlogDto))
    .filter((post) => post.id !== "" && post.slug !== "" && post.title !== "")
}
