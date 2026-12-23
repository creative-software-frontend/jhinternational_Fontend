import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { FaArrowLeft, FaCalendarAlt, FaClock, FaUser } from "react-icons/fa"
import BreadcrumbComponent, {
  type ListingBreadcrumb,
} from "@/components/BreadCrumb"
import { Badge } from "@/components/ui/badge"
import { getBlogBySlug, getBlogs } from "@/lib/api/blog.api"
import { SITE_CONFIG } from "@/lib/config/site.config"
import ProductCard from "@/components/ui/ProductCard"

type BlogPostPageProps = {
  params: Promise<{ slug: string }>
}

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await getBlogBySlug(slug)

  if (!post) {
    return { title: "Article Not Found" }
  }

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `/blog/${post.slug}`,
      images: [
        {
          url: post.image,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  const post = await getBlogBySlug(slug)

  if (!post) {
    notFound()
  }

  const breadcrumbs: ListingBreadcrumb[] = [
    { name: "Blog", url: "/blog" },
    { name: post.title, url: null, active: true },
  ]

  const body = post.content?.trim() || post.excerpt
  const paragraphs = body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)

  let relatedPosts = post.related ?? []
  if (relatedPosts.length === 0) {
    const allPosts = await getBlogs({ per_page: 20 })
    relatedPosts = allPosts
      .filter((item) => item.slug !== post.slug)
      .sort(
        (a, b) =>
          Number(b.category === post.category) -
          Number(a.category === post.category)
      )
      .slice(0, 3)
  }

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6">
      <div className="page-shell">
        <BreadcrumbComponent urlList={breadcrumbs} />

        <article className="mx-auto mt-6 max-w-4xl">
          <div className="flex flex-wrap items-center gap-3">
            <Badge className="bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
              {post.category}
            </Badge>
            {post.date && (
              <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <FaCalendarAlt className="size-3" /> {post.date}
              </span>
            )}
            {post.readTime && (
              <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <FaClock className="size-3" /> {post.readTime}
              </span>
            )}
          </div>

          <h1 className="font-heading mt-4 text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            {post.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <FaUser className="size-3" />
            </span>
            <span className="font-semibold text-foreground">{post.author}</span>
            <span aria-hidden="true">•</span>
            <span>{SITE_CONFIG.shortName}</span>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-muted/20 p-4">
            <Image
              src={post.image}
              alt={post.title}
              width={1200}
              height={630}
              priority
              className="mx-auto h-auto max-h-[460px] w-auto object-contain"
            />
          </div>

          <div className="mt-8 space-y-5 text-sm leading-7 text-foreground sm:text-base">
            {paragraphs.map((paragraph, index) => (
              <p key={`${post.slug}-paragraph-${index}`}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-10 border-t border-border pt-6">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm font-bold text-primary transition-colors hover:text-primary/80 hover:underline"
            >
              <FaArrowLeft className="size-3" />
              Back to Blog
            </Link>
          </div>
        </article>

        {post.relatedProducts && post.relatedProducts.length > 0 && (
          <section className="mx-auto mt-12 max-w-6xl border-t border-border pt-8">
            <h2 className="font-heading text-xl font-extrabold tracking-tight text-foreground">
              Featured Products in This Article
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {post.relatedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="compact"
                />
              ))}
            </div>
          </section>
        )}

        {relatedPosts.length > 0 && (
          <section className="mx-auto mt-12 max-w-4xl border-t border-border pt-8">
            <h2 className="font-heading text-xl font-extrabold tracking-tight text-foreground">
              Related Articles
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((related) => (
                <Link
                  key={related.id}
                  href={`/blog/${related.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
                >
                  <div className="flex h-36 items-center justify-center border-b border-border/60 bg-muted/20 p-3">
                    <Image
                      src={related.image}
                      alt={related.title}
                      width={200}
                      height={200}
                      className="h-full w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                      {related.category}
                    </span>
                    <h3 className="line-clamp-2 text-sm font-extrabold text-foreground transition-colors group-hover:text-primary">
                      {related.title}
                    </h3>
                    <span className="mt-auto text-xs text-muted-foreground">
                      {related.date}
                      {related.date && related.readTime ? " · " : ""}
                      {related.readTime}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
