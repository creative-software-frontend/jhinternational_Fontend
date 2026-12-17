"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  FaSearch,
  FaCalendarAlt,
  FaUser,
  FaArrowRight,
  FaBookOpen,
  FaTag,
} from "react-icons/fa"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import BreadcrumbComponent from "@/components/BreadCrumb"
import type { BlogCategory, BlogPost } from "@/lib/api/blog.api"
import { SITE_CONFIG } from "@/lib/config/site.config"

interface BlogListClientProps {
  initialPosts: BlogPost[]
  categories: BlogCategory[]
  featuredPost?: BlogPost
}

export default function BlogListClient({
  initialPosts,
  categories,
  featuredPost,
}: BlogListClientProps) {
  const [selectedCategory, setSelectedCategory] = useState("All Posts")
  const [searchQuery, setSearchQuery] = useState("")

  const categoryOptions = useMemo(() => {
    const names = categories
      .map((category) => category.name.trim())
      .filter((name) => name.length > 0)
    const unique = Array.from(new Set(names))
    return ["All Posts", ...unique]
  }, [categories])

  const filteredPosts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    return initialPosts.filter((post) => {
      const matchesCategory =
        selectedCategory === "All Posts" || post.category === selectedCategory
      const matchesSearch =
        !normalizedQuery ||
        post.title.toLowerCase().includes(normalizedQuery) ||
        post.excerpt.toLowerCase().includes(normalizedQuery)
      return matchesCategory && matchesSearch
    })
  }, [initialPosts, searchQuery, selectedCategory])

  const activeFeatured =
    featuredPost && initialPosts.some((post) => post.id === featuredPost.id)
      ? featuredPost
      : undefined

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="page-shell space-y-10">
        <div className="space-y-4 border-b border-border pb-6">
          <BreadcrumbComponent
            urlList={[{ name: "Blog", url: null, active: true }]}
          />

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-primary">
                  <FaBookOpen className="text-xs" />
                </span>
                <span className="text-xs font-bold tracking-wider text-primary uppercase">
                  {SITE_CONFIG.shortName} Insights
                </span>
              </div>
              <h1 className="font-heading text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
                Tech News, Guides &amp; Reviews
              </h1>
              <p className="max-w-xl text-xs text-muted-foreground sm:text-sm">
                Stay updated with expert hardware breakdowns, in-depth benchmark
                reviews, and professional PC building advice.
              </p>
            </div>

            <div className="relative w-full md:w-80">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                <FaSearch className="text-xs" />
              </span>
              <input
                type="text"
                placeholder="Search articles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-border bg-card py-2.5 pr-4 pl-9 text-xs text-foreground transition-all placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>

        {activeFeatured && selectedCategory === "All Posts" && !searchQuery && (
          <div className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
              <div className="flex h-64 w-full items-center justify-center border-r border-border/50 bg-muted/20 p-6 sm:h-80 lg:h-full">
                <Image
                  width={300}
                  height={300}
                  src={activeFeatured.image}
                  alt={activeFeatured.title}
                  className="max-h-72 object-contain transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="space-y-4 p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <Badge className="bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
                    {activeFeatured.badge || "Featured Article"}
                  </Badge>
                  <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                    <FaCalendarAlt className="text-xs" /> {activeFeatured.date}
                  </span>
                </div>
                <h2 className="font-heading text-xl font-black transition-colors group-hover:text-primary sm:text-2xl">
                  {activeFeatured.title}
                </h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {activeFeatured.excerpt}
                </p>
                <div className="flex flex-col justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center sm:gap-0">
                  <span className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <FaUser className="text-xs text-primary" />{" "}
                    {activeFeatured.author} &bull;{" "}
                    <span className="text-muted-foreground">
                      {activeFeatured.readTime}
                    </span>
                  </span>
                  <Link href={`/blog/${activeFeatured.slug}`}>
                    <Button size="sm" className="gap-2 text-xs font-bold">
                      <span>Read Article</span>
                      <FaArrowRight className="text-xs" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex scrollbar-none items-center gap-2 overflow-x-auto pb-2">
          {categoryOptions.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                  : "border border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="group relative flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-xl"
            >
              <div className="space-y-4">
                <div className="flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-border/50 bg-muted/20 p-4 transition-colors group-hover:bg-muted/30">
                  <Image
                    width={300}
                    height={300}
                    src={post.image}
                    alt={post.title}
                    className="h-full object-contain transition-transform duration-500 group-hover:scale-110"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs font-bold tracking-wider text-primary uppercase">
                      <FaTag className="text-xs" /> {post.category}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {post.readTime}
                    </span>
                  </div>

                  <h3 className="line-clamp-2 text-sm font-extrabold text-foreground transition-colors group-hover:text-primary sm:text-base">
                    {post.title}
                  </h3>

                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {post.excerpt}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <FaCalendarAlt className="text-xs" /> {post.date}
                </span>
                <Link href={`/blog/${post.slug}`}>
                  <span className="flex items-center gap-1 text-xs font-bold text-primary transition-transform group-hover:translate-x-1">
                    Read <FaArrowRight className="text-xs" />
                  </span>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {filteredPosts.length === 0 && (
          <div className="space-y-3 rounded-2xl border border-border bg-card py-16 text-center">
            <p className="text-base font-bold">
              {initialPosts.length === 0
                ? "No blog posts are available right now."
                : "No articles found matching your criteria."}
            </p>
            <p className="text-xs text-muted-foreground">
              {initialPosts.length === 0
                ? "Please check back soon for new tech news, guides, and reviews."
                : "Try searching with different keywords or selecting another category."}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
