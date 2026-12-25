import { blogPosts as staticBlogPosts } from "../data/blogPosts.data"
import { ApiError, apiFetch, isMockMode } from "./client"
import {
  adaptLiveBlog,
  adaptLiveBlogCategoryList,
  adaptLiveBlogList,
  type BlogCategory,
  type BlogPost,
  type LiveBlogDto,
} from "./adapters/blog.adapter"

export type { BlogCategory, BlogPost }

export interface BlogQueryParams {
  category?: string
  q?: string
  featured?: boolean
  sort?: "latest" | "oldest" | "popular"
  per_page?: number
  page?: number
}

function normalizeStaticCategory(
  value: string | undefined
): string | undefined {
  const normalized = value?.trim()
  if (!normalized) return undefined
  if (normalized.toLowerCase() === "all posts") return undefined
  return normalized
}

function deriveCategoriesFromStatic(posts: BlogPost[]): BlogCategory[] {
  const seen = new Map<string, BlogCategory>()
  for (const post of posts) {
    const name = post.category.trim()
    if (!name) continue
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
    if (!slug || seen.has(slug)) continue
    seen.set(slug, { id: slug, name, slug })
  }
  return Array.from(seen.values())
}

export async function getBlogCategories(): Promise<BlogCategory[]> {
  if (isMockMode()) {
    return deriveCategoriesFromStatic(staticBlogPosts as unknown as BlogPost[])
  }

  const response = await apiFetch<unknown>("/blogs/categories")
  const payload = response.data
  const items = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.data)
      ? payload.data
      : []
  return adaptLiveBlogCategoryList(items)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

/**
 * Returns blog posts, optionally filtered by category or a free-text query.
 * Mock mode falls back to the bundled posts.
 */
export async function getBlogs(
  params: BlogQueryParams = {}
): Promise<BlogPost[]> {
  const category = normalizeStaticCategory(params.category)
  const query = params.q?.trim()

  if (!isMockMode()) {
    const response = await apiFetch<unknown>("/blogs", {
      query: {
        category: category || undefined,
        search: query || undefined,
        featured:
          typeof params.featured === "boolean"
            ? params.featured
              ? 1
              : 0
            : undefined,
        sort: params.sort || undefined,
        per_page: params.per_page,
        page: params.page,
      },
    })

    const payload = response.data
    const items = Array.isArray(payload)
      ? payload
      : isRecord(payload) && Array.isArray(payload.data)
        ? payload.data
        : []
    return adaptLiveBlogList(items)
  }

  const normalizedCategory = category?.toLowerCase()
  const normalizedQuery = query?.toLowerCase()

  let result = (staticBlogPosts as unknown as BlogPost[]).filter((post) => {
    const matchesCategory =
      !normalizedCategory || post.category.toLowerCase() === normalizedCategory
    const matchesQuery =
      !normalizedQuery ||
      [post.title, post.excerpt, post.category, post.author].some((value) =>
        value.toLowerCase().includes(normalizedQuery)
      )
    const matchesFeatured =
      typeof params.featured !== "boolean" ||
      Boolean(post.featured) === params.featured
    return matchesCategory && matchesQuery && matchesFeatured
  })

  if (params.sort === "oldest") {
    result = [...result].reverse()
  }

  const perPage =
    params.per_page && params.per_page > 0 ? params.per_page : result.length
  const page = params.page && params.page > 0 ? params.page : 1
  const start = (page - 1) * perPage
  return result.slice(start, start + perPage)
}

/**
 * Returns a single blog post by slug, or `undefined` when it does not exist.
 * API 404 responses are treated as "not found" so pages can call `notFound()`.
 */
export async function getBlogBySlug(
  slug: string
): Promise<BlogPost | undefined> {
  if (!isMockMode()) {
    try {
      const response = await apiFetch<unknown>(
        `/blogs/${encodeURIComponent(slug)}`
      )
      const payload = response as unknown as {
        data?: unknown
        related_blogs?: unknown
      }
      const data = payload.data
      if (!isRecord(data)) return undefined
      const rootRelatedBlogs = Array.isArray(payload.related_blogs)
        ? payload.related_blogs
        : undefined
      return adaptLiveBlog(data as unknown as LiveBlogDto, rootRelatedBlogs)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return undefined
      throw error
    }
  }

  const lookup = slug.trim().toLowerCase()
  return (staticBlogPosts as unknown as BlogPost[]).find(
    (post) => post.slug.toLowerCase() === lookup
  )
}
