import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import BreadcrumbComponent, {
  type ListingBreadcrumb,
} from "@/components/BreadCrumb"
import ProductDetailView from "@/components/product-detail/ProductDetailView"
import RelatedProductsSidebar from "@/components/product-detail/RelatedProductsSidebar"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  getProductBySlugOrId,
  getProductFaqs,
  getProductReviews,
  getRelatedProducts,
} from "@/lib/api/product.api"
import { SITE_CONFIG } from "@/lib/config/site.config"
import type { Product, ProductFaq, ProductReviewsPage } from "@/lib/data/types"
import {
  getProductCategoryHref,
  resolveProductDetails,
} from "@/lib/utils/product-detail"

export const revalidate = 30

export async function generateStaticParams() {
  return []
}

type ProductPageProps = {
  params: Promise<{ slug: string }>
}

function buildDescription(
  description: string | undefined,
  productTitle: string
): string {
  const source =
    description?.trim() || `${productTitle} at ${SITE_CONFIG.name}.`
  const compact = source.replace(/\s+/g, " ").trim()
  return compact.length > 158 ? `${compact.slice(0, 155)}...` : compact
}

function RelatedProductsSkeleton() {
  return (
    <Card className="gap-0 rounded-xl p-4 shadow-sm">
      <h2 className="text-sm font-bold text-foreground sm:text-base">
        Related Products
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Handpicked picks that pair well with this product.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="flex gap-3 rounded-lg border border-border bg-background p-2"
          >
            <Skeleton className="size-16 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1 space-y-2 py-1">
              <Skeleton className="h-3 w-4/5 rounded" />
              <Skeleton className="h-3 w-2/5 rounded" />
              <Skeleton className="h-2.5 w-1/3 rounded" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

async function RelatedProductsLoader({ product }: { product: Product }) {
  let relatedProducts: Product[] = []
  try {
    relatedProducts = await getRelatedProducts(product, 5)
  } catch (error) {
    console.warn(
      "[product] getRelatedProducts() failed; showing empty sidebar.",
      error
    )
  }
  return <RelatedProductsSidebar products={relatedProducts} />
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlugOrId(slug)

  if (!product) {
    return { title: "Product Not Found" }
  }

  const details = resolveProductDetails(product)
  const description = buildDescription(details.description, product.title)
  const productPath = `/product/${product.slug ?? product.id}`

  return {
    title: product.title,
    description,
    alternates: {
      canonical: productPath,
    },
    openGraph: {
      type: "website",
      siteName: SITE_CONFIG.name,
      title: product.title,
      description,
      url: productPath,
      images: [
        {
          url: product.image,
          width: 1200,
          height: 1200,
          alt: product.title,
        },
      ],
    },
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params
  const product = await getProductBySlugOrId(slug)

  if (!product) {
    notFound()
  }

  const details = resolveProductDetails(product)

  let initialFaqs: ProductFaq[] | undefined
  let initialReviews: ProductReviewsPage | undefined

  if (product.slug) {
    const [faqsResult, reviewsResult] = await Promise.allSettled([
      getProductFaqs(product.slug),
      getProductReviews(product.slug),
    ])

    if (faqsResult.status === "fulfilled") {
      initialFaqs = faqsResult.value
    } else {
      console.warn(
        "[product] getProductFaqs() failed; falling back to product data.",
        faqsResult.reason
      )
    }

    if (reviewsResult.status === "fulfilled") {
      initialReviews = reviewsResult.value
    } else {
      console.warn(
        "[product] getProductReviews() failed; falling back to product data.",
        reviewsResult.reason
      )
    }
  }

  const breadcrumbs: ListingBreadcrumb[] = [
    {
      name: product.category,
      url: getProductCategoryHref(product.category),
    },
    {
      name: product.title,
      url: null,
      active: true,
    },
  ]
  return (
    <div className="page-shell px-4 py-6 sm:px-6">
      <BreadcrumbComponent urlList={breadcrumbs} />

      <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-9">
          <ProductDetailView
            product={product}
            details={details}
            initialFaqs={initialFaqs}
            initialReviews={initialReviews}
          />
        </div>

        <aside className="lg:col-span-3">
          <Suspense fallback={<RelatedProductsSkeleton />}>
            <RelatedProductsLoader product={product} />
          </Suspense>
        </aside>
      </div>
    </div>
  )
}
