import BlogListClient from "@/components/blog/BlogListClient"
import { getBlogCategories, getBlogs } from "@/lib/api/blog.api"

export const dynamic = "force-dynamic"

export default async function BlogIndexPage() {
  const [posts, categories] = await Promise.all([
    getBlogs({ per_page: 30, sort: "latest" }),
    getBlogCategories(),
  ])

  const featuredPost = posts.find((post) => post.featured) ?? posts[0]

  return (
    <BlogListClient
      initialPosts={posts}
      categories={categories}
      featuredPost={featuredPost}
    />
  )
}
