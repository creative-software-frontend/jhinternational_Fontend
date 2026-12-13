import { blogPosts } from "../data/blogPosts.data"
import { ApiError, apiFetch, isApiConfigured } from "./client"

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
  content?: string
  related?: BlogPost[]
}

export interface BlogQueryParams {
  category?: string
  q?: string
}

/**
 * Returns blog posts, optionally filtered by category or a free-text query.
 * Falls back to the bundled posts when no API base URL is configured.
 */
export async function getBlogs(
  params: BlogQueryParams = {}
): Promise<BlogPost[]> {
  const category = params.category?.trim()
  const query = params.q?.trim()

  if (isApiConfigured()) {
    const response = await apiFetch<BlogPost[]>("/blogs", {
      query: {
        category: category || undefined,
        q: query || undefined,
      },
    })
    return response.data
  }

  const normalizedCategory = category?.toLowerCase()
  const normalizedQuery = query?.toLowerCase()

  return blogPosts.filter((post) => {
    const matchesCategory =
      !normalizedCategory ||
      normalizedCategory === "all posts" ||
      post.category.toLowerCase() === normalizedCategory
    const matchesQuery =
      !normalizedQuery ||
      [post.title, post.excerpt, post.category, post.author].some((value) =>
        value.toLowerCase().includes(normalizedQuery)
      )
    return matchesCategory && matchesQuery
  })
}

/**
 * Returns a single blog post by slug, or `undefined` when it does not exist.
 * API 404 responses are treated as "not found" so pages can call `notFound()`.
 */
export async function getBlogBySlug(
  slug: string
): Promise<BlogPost | undefined> {
  if (isApiConfigured()) {
    try {
      const response = await apiFetch<BlogPost>(
        `/blogs/${encodeURIComponent(slug)}`
      )
      return response.data
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return undefined
      throw error
    }
  }

  const lookup = slug.trim().toLowerCase()
  return blogPosts.find((post) => post.slug.toLowerCase() === lookup)
}
