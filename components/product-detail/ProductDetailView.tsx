"use client"

import Image from "next/image"
import Link from "next/link"
import {
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import { cn } from "cn"
import {
  FaBolt,
  FaChevronLeft,
  FaChevronRight,
  FaCheck,
  FaCheckCircle,
  FaHeadset,
  FaMinus,
  FaPlus,
  FaSearchPlus,
  FaShieldAlt,
  FaShoppingCart,
  FaStar,
  FaTruck,
} from "react-icons/fa"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { SITE_CONFIG } from "@/lib/config/site.config"
import { useAuth } from "@/context/AuthContext"
import { useShop } from "@/context/ShopContext"
import { ApiError } from "@/lib/api/client"
import {
  getProductReviews,
  submitProductFaq,
  submitProductReview,
} from "@/lib/api/product.api"
import { formatBdt } from "@/lib/utils/format"
import type {
  Product,
  ProductFaq,
  ProductMeasurement,
  ProductReview,
  ProductReviewSummary,
  ProductReviewsPage,
  ProductSpecGroup,
} from "@/lib/data/types"
import {
  getMeasurementItems,
  getProductReviewCount,
  type ResolvedProductDetails,
} from "@/lib/utils/product-detail"
import { toast } from "sonner"

type DetailTab = "specification" | "description" | "faqs" | "reviews"

export interface SubmissionErrorInfo {
  message: string
  showTrackOrderLink: boolean
}

const RATE_LIMIT_MESSAGE =
  "Too many attempts. Please wait a moment before trying again."
const SERVER_ERROR_MESSAGE =
  "Something went wrong on our side. Please try again shortly."
const DELIVERED_ORDER_REVIEW_MESSAGE =
  "Reviews are available once an order for this product placed with your signed-in account is marked as delivered."

export function getSubmissionErrorInfo(
  error: unknown,
  options: { fallback: string; reviewSubmit?: boolean }
): SubmissionErrorInfo {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return { message: RATE_LIMIT_MESSAGE, showTrackOrderLink: false }
    }
    if (error.status >= 500) {
      return { message: SERVER_ERROR_MESSAGE, showTrackOrderLink: false }
    }
    if (options.reviewSubmit && error.status === 403) {
      return {
        message: DELIVERED_ORDER_REVIEW_MESSAGE,
        showTrackOrderLink: true,
      }
    }
    const message = error.message.trim()
    if (message && message !== "Server Error") {
      return { message, showTrackOrderLink: false }
    }
  }
  return { message: options.fallback, showTrackOrderLink: false }
}

// TODO(backend): Set to false to hide optional fields/badges when backend omits them.
const SHOW_MISSING_PRODUCT_FIELDS = true

type ProductDetailViewProps = {
  product: Product
  details: ResolvedProductDetails
  initialFaqs?: ProductFaq[]
  initialReviews?: ProductReviewsPage
}

function getStockLabel(stock: Product["stock"]): string {
  switch (stock) {
    case "inStock":
      return "In Stock"
    case "outOfStock":
      return "Out of Stock"
    case "upComing":
      return "Upcoming"
    case "preOrder":
      return "Pre-Order"
  }
}

function formatReviewDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

function RatingStars({
  rating,
  className,
}: {
  rating: number
  className?: string
}) {
  const roundedRating = Math.round(rating)

  return (
    <span
      role="img"
      aria-label={`Rated ${rating} out of 5`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <FaStar
          key={index}
          aria-hidden="true"
          className={cn(
            "size-3",
            index < roundedRating ? "text-primary" : "text-border"
          )}
        />
      ))}
    </span>
  )
}

function buildRatingDistribution(reviews: ProductReview[], total: number) {
  const stars = [5, 4, 3, 2, 1]
  const sampleTotal = reviews.length

  const distribution = stars.map((star) => {
    const sampleCount = reviews.filter(
      (review) => Math.round(review.rating) === star
    ).length

    return {
      star,
      count:
        sampleTotal > 0 ? Math.round((sampleCount / sampleTotal) * total) : 0,
    }
  })

  const assigned = distribution.reduce((sum, item) => sum + item.count, 0)
  const difference = total - assigned

  if (distribution.length > 0 && difference !== 0) {
    distribution[0] = {
      ...distribution[0],
      count: Math.max(0, distribution[0].count + difference),
    }
  }

  return distribution
}

function getDistributionFromSummary(summary: ProductReviewSummary) {
  const byStar = new Map<number, number>()
  for (const item of summary.breakdown) {
    const star = Math.round(item.star)
    if (star >= 1 && star <= 5) {
      byStar.set(star, Math.max(0, Math.round(item.total)))
    }
  }
  return [5, 4, 3, 2, 1].map((star) => ({ star, count: byStar.get(star) ?? 0 }))
}

function SpecificationPanel({
  measurements,
  specGroups,
}: {
  measurements: ProductMeasurement
  specGroups: ProductSpecGroup[]
}) {
  const measurementItems = getMeasurementItems(measurements)
  const hasContent = measurementItems.length > 0 || specGroups.length > 0

  if (!hasContent) {
    // TODO(backend): Provide product measurements/specGroups (or spec_list) so this section can render real specs.
    return (
      <div className="rounded-xl border border-border bg-surface-container-low p-6 text-center">
        <p className="text-sm font-semibold text-foreground">
          Detailed specifications are not available yet.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          We&apos;ll show full specs here as soon as they are provided.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {measurementItems.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {measurementItems.map((item) => (
            <div
              key={`${item.label}-${item.value}`}
              className="rounded-lg border border-border bg-surface-container-low p-3"
            >
              <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {item.label}
              </p>
              <p className="mt-1 text-xs font-bold text-foreground">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-4">
        {specGroups.map((group) => (
          <section
            key={group.group}
            className="overflow-hidden rounded-lg border border-border"
          >
            <h3 className="border-b border-border bg-surface-container-low px-4 py-2.5 text-xs font-extrabold tracking-wide text-foreground uppercase sm:text-sm">
              {group.group}
            </h3>
            <dl className="divide-y divide-border">
              {group.items.map((item, index) => (
                <div
                  key={`${item.label}-${index}`}
                  className={cn(
                    "grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3 sm:gap-4",
                    index % 2 === 1 && "bg-muted/30"
                  )}
                >
                  <dt className="text-xs font-semibold text-muted-foreground">
                    {item.label}
                  </dt>
                  <dd className="text-xs font-medium text-foreground sm:col-span-2">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  )
}

function DescriptionPanel({
  description,
  warranty,
}: {
  description?: string
  warranty?: string
}) {
  const paragraphs = (description ?? "")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
  const hasWarranty = typeof warranty === "string" && warranty.trim().length > 0
  const showWarrantyBox = hasWarranty || SHOW_MISSING_PRODUCT_FIELDS

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {paragraphs.length > 0 ? (
          paragraphs.map((paragraph) => (
            <p
              key={paragraph}
              className="text-xs leading-relaxed text-muted-foreground sm:text-sm"
            >
              {paragraph}
            </p>
          ))
        ) : (
          // TODO(backend): Provide a real product description to replace this empty state.
          <div className="rounded-xl border border-border bg-surface-container-low p-6 text-center">
            <p className="text-sm font-semibold text-foreground">
              No description available yet.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Product details will appear here once the description is added.
            </p>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border bg-surface-container-low p-4">
        <h3 className="text-sm font-extrabold text-foreground">
          Why Buy from {SITE_CONFIG.name}
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-3">
            <FaShieldAlt className="text-primary" />
            <p className="mt-2 text-xs font-bold text-foreground">
              Genuine Products
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Sourced through official distribution channels.
            </p>
          </div>
          {showWarrantyBox && (
            <div className="rounded-lg border border-border bg-card p-3">
              <FaCheckCircle className="text-primary" />
              {/* TODO(backend): Provide warranty details so this does not show a placeholder. */}
              <p className="mt-2 text-xs font-bold text-foreground">
                {hasWarranty ? warranty : "Warranty: Not specified"}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {hasWarranty
                  ? "After-sales support is available for the stated warranty period."
                  : "Warranty information will be shown here when available."}
              </p>
            </div>
          )}
          <div className="rounded-lg border border-border bg-card p-3">
            <FaHeadset className="text-primary" />
            <p className="mt-2 text-xs font-bold text-foreground">
              Expert Support
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Call {SITE_CONFIG.contact.hotlineShort} for product advice,
              delivery updates and installation help.
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <FaTruck className="text-primary" />
          Nationwide delivery with secure packaging.
        </div>
      </div>
    </div>
  )
}

function FaqsPanel({
  faqs,
  productSlug,
}: {
  faqs: ResolvedProductDetails["faqs"]
  productSlug?: string
}) {
  const { user, openLoginModal, logout } = useAuth()
  const [question, setQuestion] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!productSlug || isSubmitting) return

    const trimmed = question.trim()
    if (!trimmed) {
      setErrorMessage("Please enter your question.")
      return
    }
    if (trimmed.length > 1000) {
      setErrorMessage("Question must be 1000 characters or fewer.")
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)
    setSuccessMessage(null)
    try {
      const res = await submitProductFaq(productSlug, trimmed)
      const message = "Question submitted. It will appear here once answered."
      setSuccessMessage(message)
      setQuestion("")
      toast.success(message)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        logout()
        openLoginModal("login")
        setErrorMessage("Please sign in to ask a question.")
      } else {
        const { message } = getSubmissionErrorInfo(error, {
          fallback: "Could not submit your question. Please try again.",
        })
        setErrorMessage(message)
        toast.error(message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      {faqs.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-container-low p-6 text-center">
          <p className="text-sm font-semibold text-foreground">
            No FAQs added for this product yet.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Common questions and answers will appear here when available.
          </p>
        </div>
      ) : (
        <Accordion
          type="single"
          collapsible
          className="rounded-xl border border-border bg-card"
        >
          {faqs.map((faq, index) => (
            <AccordionItem
              key={`${String(faq.id ?? "faq")}-${faq.question}-${index}`}
              value={`faq-${index}`}
              className="border-border"
            >
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-bold text-foreground">Ask a Question</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Have a question about this product? Submit it and we&apos;ll publish
          the answer once it&apos;s reviewed.
        </p>

        {!user ? (
          <div className="mt-4">
            <Button type="button" onClick={() => openLoginModal("login")}>
              Sign in to ask a question
            </Button>
          </div>
        ) : !productSlug ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Questions can&apos;t be submitted for this product right now.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="product-faq-question"
                className="text-xs font-semibold text-foreground"
              >
                Your question
              </label>
              <Textarea
                id="product-faq-question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Type your question here..."
                maxLength={1000}
                rows={4}
                disabled={isSubmitting}
                aria-describedby="product-faq-question-help"
              />
              <p
                id="product-faq-question-help"
                className="text-[11px] text-muted-foreground"
              >
                {question.trim().length}/1000 characters
              </p>
            </div>

            {errorMessage && (
              <p className="text-xs text-destructive" role="alert">
                {errorMessage}
              </p>
            )}
            {successMessage && (
              <p
                className="text-xs text-primary"
                role="status"
                aria-live="polite"
              >
                {successMessage}
              </p>
            )}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Question"}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

function ReviewsPanel({
  reviews,
  reviewCount,
  rating,
  summary,
  productSlug,
  currentPage,
  lastPage,
  onReviewsLoaded,
}: {
  reviews: ProductReview[]
  reviewCount: number
  rating: number
  summary?: ProductReviewSummary
  productSlug?: string
  currentPage: number
  lastPage: number
  onReviewsLoaded: (page: ProductReviewsPage) => void
}) {
  const { user, openLoginModal, logout } = useAuth()
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)

  const [draftRating, setDraftRating] = useState(5)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [comment, setComment] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<SubmissionErrorInfo | null>(
    null
  )
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)

  const effectiveRating = summary?.average ?? rating
  const effectiveCount = summary?.count ?? reviewCount
  const distribution = summary
    ? getDistributionFromSummary(summary)
    : buildRatingDistribution(reviews, effectiveCount)
  const hasReviews = reviews.length > 0 || effectiveCount > 0
  const displayRating = hasReviews ? effectiveRating : 0
  const canLoadMore = Boolean(productSlug) && currentPage < lastPage

  const handleLoadMore = async () => {
    if (!productSlug || isLoadingMore || !canLoadMore) return
    setIsLoadingMore(true)
    setLoadMoreError(null)
    try {
      const next = await getProductReviews(productSlug, currentPage + 1)
      onReviewsLoaded(next)
    } catch (error) {
      const { message } = getSubmissionErrorInfo(error, {
        fallback: "Could not load more reviews. Please try again.",
      })
      setLoadMoreError(message)
      toast.error(message)
    } finally {
      setIsLoadingMore(false)
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!productSlug || isSubmitting) return

    const trimmed = comment.trim()
    if (!Number.isInteger(draftRating) || draftRating < 1 || draftRating > 5) {
      setSubmitError({
        message: "Please select a rating from 1 to 5.",
        showTrackOrderLink: false,
      })
      return
    }
    if (!trimmed) {
      setSubmitError({
        message: "Please write a short review comment.",
        showTrackOrderLink: false,
      })
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    setSubmitSuccess(null)
    try {
      const res = await submitProductReview(productSlug, {
        rating: draftRating,
        comment: trimmed,
      })
      const message =
        "Thank you! Your review has been submitted and will appear after approval."
      setSubmitSuccess(message)
      setComment("")
      setDraftRating(5)
      toast.success(message)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        logout()
        openLoginModal("login")
        setSubmitError({
          message: "Please sign in to write a review.",
          showTrackOrderLink: false,
        })
      } else {
        const info = getSubmissionErrorInfo(error, {
          fallback: "Could not submit your review. Please try again.",
          reviewSubmit: true,
        })
        setSubmitError(info)
        toast.error(info.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeStar = hoverRating ?? draftRating

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-surface-container-low p-4 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="text-center sm:px-4">
          <div className="text-4xl font-black text-primary">
            {displayRating.toFixed(1)}
          </div>
          <RatingStars rating={displayRating} className="mt-1 justify-center" />
          <p className="mt-1 text-xs text-muted-foreground">
            Based on {effectiveCount}{" "}
            {effectiveCount === 1 ? "review" : "reviews"}
          </p>
        </div>

        {hasReviews ? (
          <div className="space-y-1.5">
            {distribution.map(({ star, count }) => (
              <div key={star} className="flex items-center gap-2">
                <span className="w-7 shrink-0 text-xs font-semibold text-muted-foreground">
                  {star}★
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${effectiveCount > 0 ? (count / effectiveCount) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="w-7 shrink-0 text-right text-xs text-muted-foreground">
                  {count}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center sm:text-left">
            <p className="text-sm font-semibold text-foreground">
              No ratings yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Rating details will appear here once customers start reviewing
              this product.
            </p>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center">
          <p className="text-sm font-semibold text-foreground">
            No reviews yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Be the first to share your experience with this product.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-extrabold text-primary">
                    {review.author.charAt(0)}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-foreground">
                      {review.author}
                    </p>
                    <div className="flex items-center gap-2">
                      <RatingStars rating={review.rating} />
                      {review.date ? (
                        <time
                          dateTime={review.date}
                          className="text-[10px] text-muted-foreground"
                        >
                          {formatReviewDate(review.date)}
                        </time>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {review.comment}
              </p>
            </article>
          ))}
        </div>
      )}

      {canLoadMore && (
        <div className="flex flex-col items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? "Loading..." : "Load More Reviews"}
          </Button>
          {loadMoreError && (
            <p className="text-xs text-destructive" role="alert">
              {loadMoreError}
            </p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-bold text-foreground">Write a Review</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Share your experience. Reviews require a delivered order for this
          product and appear after approval.
        </p>

        {!user ? (
          <div className="mt-4">
            <Button type="button" onClick={() => openLoginModal("login")}>
              Sign in to write a review
            </Button>
            <p className="mt-2 text-[11px] text-muted-foreground">
              You can only review products from orders that have been delivered.
            </p>
          </div>
        ) : !productSlug ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Reviews can&apos;t be submitted for this product right now.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-foreground">
                Your rating
              </span>
              <div
                className="flex items-center gap-1"
                aria-label="Rating"
                role="group"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const selected = draftRating === star
                  const filled = star <= activeStar
                  return (
                    <button
                      key={star}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      disabled={isSubmitting}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onFocus={() => setHoverRating(star)}
                      onBlur={() => setHoverRating(null)}
                      onClick={() => setDraftRating(star)}
                      className="rounded p-1 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-50"
                    >
                      <FaStar
                        aria-hidden="true"
                        className={cn(
                          "size-5 transition-colors",
                          filled ? "text-primary" : "text-border"
                        )}
                      />
                    </button>
                  )
                })}
                <span className="ml-2 text-xs text-muted-foreground">
                  {draftRating}/5
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="product-review-comment"
                className="text-xs font-semibold text-foreground"
              >
                Your review
              </label>
              <Textarea
                id="product-review-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What did you like or dislike?"
                maxLength={2000}
                rows={4}
                disabled={isSubmitting}
              />
              <p className="text-[11px] text-muted-foreground">
                {comment.trim().length}/2000 characters
              </p>
            </div>

            {submitError && (
              <div className="space-y-1.5" role="alert">
                <p className="text-xs text-destructive">
                  {submitError.message}
                </p>
                {submitError.showTrackOrderLink && (
                  <Link
                    href="/track-order"
                    className="inline-flex items-center text-xs font-semibold text-primary underline underline-offset-2 hover:opacity-80 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  >
                    Check your order status
                  </Link>
                )}
              </div>
            )}
            {submitSuccess && (
              <p
                className="text-xs text-primary"
                role="status"
                aria-live="polite"
              >
                {submitSuccess}
              </p>
            )}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Review"}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function ProductDetailView({
  product,
  details,
  initialFaqs,
  initialReviews,
}: ProductDetailViewProps) {
  const { addToCart, openBuyNow } = useShop()
  const hasVariants =
    Array.isArray(product.variants) && product.variants.length > 0
  const initialVariantId = (() => {
    if (!hasVariants) return null
    const inStock = product.variants?.find((v) => v.stockQuantity > 0)
    return (inStock ?? product.variants?.[0])?.id ?? null
  })()

  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [isAdded, setIsAdded] = useState(false)
  const [activeTab, setActiveTab] = useState<DetailTab>("specification")
  const [selectedVariantId, setSelectedVariantId] = useState<
    string | number | null
  >(initialVariantId)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const galleryScrollRef = useRef<HTMLDivElement>(null)
  const galleryTrackRef = useRef<HTMLDivElement>(null)
  const [hasGalleryOverflow, setHasGalleryOverflow] = useState(false)
  const [canScrollGalleryLeft, setCanScrollGalleryLeft] = useState(false)
  const [canScrollGalleryRight, setCanScrollGalleryRight] = useState(false)
  const selectedVariant = hasVariants
    ? (product.variants?.find(
        (v) => String(v.id) === String(selectedVariantId)
      ) ?? product.variants?.[0])
    : undefined
  const activePrice = selectedVariant?.price ?? product.price
  const activeOldPrice =
    selectedVariant && selectedVariant.price !== product.price
      ? undefined
      : product.oldPrice
  const activeSku = selectedVariant?.sku ?? details.sku
  const featureBullets =
    product.keyFeatures && product.keyFeatures.length > 0
      ? product.keyFeatures
      : product.specs

  const isOutOfStock = selectedVariant
    ? selectedVariant.stockQuantity <= 0
    : product.stock !== "inStock"
  const saveAmount =
    activeOldPrice && activeOldPrice > activePrice
      ? activeOldPrice - activePrice
      : 0
  const faqs = initialFaqs ?? details.faqs
  const [reviewsState, setReviewsState] = useState<ProductReviewsPage>(() => {
    if (initialReviews) return initialReviews
    return {
      reviews: details.reviews,
      currentPage: 1,
      lastPage: 1,
    }
  })

  const reviewCount =
    reviewsState.summary?.count ?? getProductReviewCount(product)
  const displayRating = reviewsState.summary?.average ?? product.rating
  const baseGallery =
    details.gallery.length > 0 ? details.gallery : [product.image]
  const gallery = selectedVariant?.image
    ? [
        selectedVariant.image,
        ...baseGallery.filter((img) => img !== selectedVariant.image),
      ]
    : baseGallery
  const safeActiveImageIndex = Math.min(
    activeImageIndex,
    Math.max(gallery.length - 1, 0)
  )
  const activeImage = gallery[safeActiveImageIndex] ?? product.image
  const emiEligible = activePrice >= 5000
  const emiMonthly = Math.ceil(activePrice / 12)
  const stockLabel = selectedVariant
    ? selectedVariant.stockQuantity > 0
      ? "In Stock"
      : "Out of Stock"
    : getStockLabel(product.stock)

  useLayoutEffect(() => {
    const galleryElement = galleryScrollRef.current
    const galleryTrack = galleryTrackRef.current
    if (!galleryElement || !galleryTrack) return

    const updateScrollState = () => {
      const maxScrollLeft =
        galleryElement.scrollWidth - galleryElement.clientWidth

      setHasGalleryOverflow(maxScrollLeft > 1)
      setCanScrollGalleryLeft(galleryElement.scrollLeft > 1)
      setCanScrollGalleryRight(
        maxScrollLeft > 1 && galleryElement.scrollLeft < maxScrollLeft - 1
      )
    }

    updateScrollState()
    galleryElement.addEventListener("scroll", updateScrollState)

    const resizeObserver = new ResizeObserver(updateScrollState)
    resizeObserver.observe(galleryElement)
    resizeObserver.observe(galleryTrack)

    return () => {
      galleryElement.removeEventListener("scroll", updateScrollState)
      resizeObserver.disconnect()
    }
  }, [gallery.length])

  const scrollGallery = (direction: -1 | 1) => {
    const galleryElement = galleryScrollRef.current
    galleryElement?.scrollBy({
      left: direction * Math.max(galleryElement.clientWidth * 0.7, 120),
      behavior: "smooth",
    })
  }

  const measurementHighlights = [
    details.measurements.dimensions
      ? { label: "Dimensions", value: details.measurements.dimensions }
      : null,
    details.measurements.weight
      ? { label: "Weight", value: details.measurements.weight }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null)

  const tabs: { key: DetailTab; label: string }[] = [
    { key: "specification", label: "Specification" },
    { key: "description", label: "Description" },
    { key: "faqs", label: "FAQs" },
    { key: "reviews", label: `Reviews (${reviewCount})` },
  ]

  const handleReviewsLoaded = (next: ProductReviewsPage) => {
    setReviewsState((prev) => {
      const seen = new Set(prev.reviews.map((r) => r.id))
      const merged = [...prev.reviews]
      for (const review of next.reviews) {
        if (!seen.has(review.id)) {
          seen.add(review.id)
          merged.push(review)
        }
      }
      return {
        reviews: merged,
        summary: next.summary ?? prev.summary,
        currentPage: next.currentPage,
        lastPage: next.lastPage,
      }
    })
  }

  const handleAddToCart = () => {
    if (isOutOfStock) return

    addToCart(
      {
        id: product.id,
        name: product.title,
        price: activePrice,
        image: selectedVariant?.image || product.image,
        spec: selectedVariant?.name || featureBullets[0],
        variantId: selectedVariant?.id,
        variantName: selectedVariant?.name,
      },
      quantity
    )
    setIsAdded(true)
    toast.success(
      `${product.title}${selectedVariant ? ` (${selectedVariant.name})` : ""} added to cart`
    )
    window.setTimeout(() => setIsAdded(false), 1500)
  }

  const handleBuyNow = () => {
    if (isOutOfStock) return

    openBuyNow({
      id: product.id,
      name: product.title,
      price: activePrice,
      image: selectedVariant?.image || product.image,
      spec: selectedVariant?.name || featureBullets[0],
      variantId: selectedVariant?.id,
      variantName: selectedVariant?.name,
    })
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return

    event.preventDefault()
    const currentIndex = tabs.findIndex((tab) => tab.key === activeTab)
    const direction = event.key === "ArrowRight" ? 1 : -1
    const nextIndex = (currentIndex + direction + tabs.length) % tabs.length
    const nextTab = tabs[nextIndex]

    setActiveTab(nextTab.key)
    document.getElementById(`product-tab-${nextTab.key}`)?.focus()
  }

  const canGoPrevImage = safeActiveImageIndex > 0
  const canGoNextImage = safeActiveImageIndex < gallery.length - 1

  const goToPrevImage = () => {
    setActiveImageIndex((prev) =>
      Math.max(0, Math.min(prev, gallery.length - 1) - 1)
    )
  }

  const goToNextImage = () => {
    setActiveImageIndex((prev) =>
      Math.min(gallery.length - 1, Math.min(prev, gallery.length - 1) + 1)
    )
  }

  const handlePreviewKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (gallery.length <= 1) return
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      goToPrevImage()
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      goToNextImage()
    }
  }

  return (
    <div className="space-y-6">
      <Card className="gap-0 rounded-xl p-4 shadow-sm sm:p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="relative overflow-hidden rounded-xl border border-border bg-muted/40">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="group relative block aspect-square w-full cursor-zoom-in focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                aria-label="Open full-size image preview"
              >
                <Image
                  src={activeImage}
                  alt={product.title}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-contain p-4 mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/90 px-2 py-1 text-[10px] font-semibold text-foreground shadow-sm">
                  <FaSearchPlus className="size-3" aria-hidden="true" />
                  Preview
                </span>
              </button>
              {saveAmount > 0 && (
                <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground shadow-sm">
                  Save: {formatBdt(saveAmount)}
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 flex min-w-0 items-center gap-2">
                {hasGalleryOverflow && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => scrollGallery(-1)}
                    disabled={!canScrollGalleryLeft}
                    aria-label="Scroll gallery left"
                    className="size-7 shrink-0 rounded-full border-border/80 bg-background/95 shadow-sm enabled:hover:bg-primary enabled:hover:text-primary-foreground"
                  >
                    <FaChevronLeft className="size-3" />
                  </Button>
                )}

                <div className="relative min-w-0 flex-1">
                  <div
                    ref={galleryScrollRef}
                    className="snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                  >
                    <div
                      ref={galleryTrackRef}
                      className="inline-flex min-w-max gap-2"
                    >
                      {gallery.map((image, index) => (
                        <button
                          key={image}
                          type="button"
                          onClick={() => setActiveImageIndex(index)}
                          onDoubleClick={() => {
                            setActiveImageIndex(index)
                            setIsPreviewOpen(true)
                          }}
                          title="Click to view, double-click to zoom"
                          aria-label={`View image ${index + 1} of ${gallery.length}`}
                          aria-pressed={safeActiveImageIndex === index}
                          className={cn(
                            "relative size-16 shrink-0 snap-start overflow-hidden rounded-lg border-2 bg-muted/40 p-1 transition-colors",
                            safeActiveImageIndex === index
                              ? "border-primary"
                              : "border-border hover:border-primary/50"
                          )}
                        >
                          <Image
                            src={image}
                            alt={`${product.title} view ${index + 1}`}
                            width={80}
                            height={80}
                            className="h-full w-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {canScrollGalleryLeft && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 z-10 w-5 bg-gradient-to-r from-card via-card/80 to-transparent"
                    />
                  )}
                  {canScrollGalleryRight && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 z-10 w-5 bg-gradient-to-l from-card via-card/80 to-transparent"
                    />
                  )}
                </div>

                {hasGalleryOverflow && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => scrollGallery(1)}
                    disabled={!canScrollGalleryRight}
                    aria-label="Scroll gallery right"
                    className="size-7 shrink-0 rounded-full border-border/80 bg-background/95 shadow-sm enabled:hover:bg-primary enabled:hover:text-primary-foreground"
                  >
                    <FaChevronRight className="size-3" />
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="md:col-span-7">
            <h1 className="text-xl font-black text-foreground sm:text-2xl">
              {product.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <RatingStars rating={displayRating} />
              <span className="text-sm font-bold text-foreground">
                {displayRating.toFixed(1)}
              </span>
              <span className="text-xs text-muted-foreground">
                ({reviewCount} {reviewCount === 1 ? "Review" : "Reviews"})
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "gap-1",
                  isOutOfStock
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : "border-primary/30 bg-primary/10 text-primary"
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    isOutOfStock ? "bg-destructive" : "bg-primary"
                  )}
                />
                Stock: {stockLabel}
              </Badge>
              <Badge variant="outline">PID: {product.id}</Badge>
              {(activeSku || SHOW_MISSING_PRODUCT_FIELDS) && (
                // TODO(backend): Provide a SKU so this badge can show a real product identifier.
                <Badge
                  variant="outline"
                  className={!activeSku ? "text-muted-foreground" : undefined}
                >
                  SKU: {activeSku ?? "Not specified"}
                </Badge>
              )}
              {product.brand && product.brand !== "Unknown" && (
                <Badge variant="outline">Brand: {product.brand}</Badge>
              )}
              {(details.model || SHOW_MISSING_PRODUCT_FIELDS) && (
                // TODO(backend): Provide a model name/number when available.
                <Badge
                  variant="outline"
                  className={
                    !details.model ? "text-muted-foreground" : undefined
                  }
                >
                  Model: {details.model ?? "Not specified"}
                </Badge>
              )}
              {(details.warranty || SHOW_MISSING_PRODUCT_FIELDS) && (
                // TODO(backend): Provide warranty information when available.
                <Badge
                  variant="outline"
                  className={
                    !details.warranty ? "text-muted-foreground" : undefined
                  }
                >
                  Warranty: {details.warranty ?? "Not specified"}
                </Badge>
              )}
            </div>

            {featureBullets.length > 0 && (
              <ul className="mt-4 space-y-2">
                {featureBullets.map((spec, index) => (
                  <li
                    key={`${spec}-${index}`}
                    className="flex items-start gap-2 text-xs text-muted-foreground sm:text-sm"
                  >
                    <FaCheckCircle className="mt-0.5 shrink-0 text-primary" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            )}

            {measurementHighlights.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {measurementHighlights.map((item) => (
                  <span
                    key={item.label}
                    className="rounded-lg bg-surface-container-low px-2.5 py-1 text-[11px] text-muted-foreground"
                  >
                    <span className="font-semibold text-foreground">
                      {item.label}:
                    </span>{" "}
                    {item.value}
                  </span>
                ))}
              </div>
            )}

            {hasVariants && (
              <div className="mt-4">
                <p className="text-xs font-bold tracking-wide text-foreground uppercase">
                  Select Variant
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants?.map((variant) => {
                    const isSelected =
                      String(variant.id) === String(selectedVariant?.id)
                    const variantOutOfStock = variant.stockQuantity <= 0
                    return (
                      <button
                        key={String(variant.id)}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id)
                          setActiveImageIndex(0)
                          setQuantity(1)
                        }}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors",
                          isSelected
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-background text-foreground hover:border-primary/50",
                          variantOutOfStock && !isSelected && "opacity-70"
                        )}
                        aria-pressed={isSelected}
                        aria-label={`Select variant ${variant.name}`}
                      >
                        <span className="block">{variant.name}</span>
                        <span className="mt-0.5 block text-[10px] font-medium text-muted-foreground">
                          {formatBdt(variant.price)}
                          {variantOutOfStock
                            ? " • Out of stock"
                            : ` • ${variant.stockQuantity} in stock`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface-container-low p-3">
                <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Regular / Discount Price
                </span>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl font-black text-primary">
                    {formatBdt(activePrice)}
                  </span>
                  {saveAmount > 0 && activeOldPrice && (
                    <span className="text-xs text-muted-foreground line-through">
                      {formatBdt(activeOldPrice)}
                    </span>
                  )}
                  {product.discount > 0 && !selectedVariant && (
                    <Badge className="bg-primary text-primary-foreground">
                      -{product.discount}%
                    </Badge>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface-container-low p-3">
                <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                  EMI Start From*
                </span>
                {emiEligible ? (
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-xl font-black text-primary">
                      {formatBdt(emiMonthly)}
                    </span>
                    <span className="text-xs text-muted-foreground">/mo</span>
                  </div>
                ) : (
                  <div className="mt-1">
                    <span className="text-base font-bold text-foreground">
                      Available from ৳5,000
                    </span>
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground">
                  {emiEligible
                    ? "Up to 12 months"
                    : "0% EMI on eligible orders"}
                </p>
                <Button
                  asChild
                  variant="link"
                  className="mt-0.5 h-auto p-0 text-[11px] font-semibold"
                >
                  <Link href="/emi-policy">View EMI Plans</Link>
                </Button>
              </div>
            </div>

            <Separator className="my-5" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div
                role="group"
                aria-label="Quantity"
                className="flex items-center justify-between rounded-lg border border-border bg-muted/40 sm:justify-start"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  disabled={isOutOfStock || quantity <= 1}
                  className="rounded-none text-muted-foreground hover:text-foreground"
                >
                  <FaMinus />
                </Button>
                <span
                  aria-live="polite"
                  className="min-w-9 text-center text-sm font-bold text-foreground"
                >
                  {quantity}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((value) => Math.min(99, value + 1))
                  }
                  disabled={isOutOfStock || quantity >= 99}
                  className="rounded-none text-muted-foreground hover:text-foreground"
                >
                  <FaPlus />
                </Button>
              </div>

              <Button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={cn(
                  "flex-1 font-bold",
                  isAdded
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/90"
                )}
              >
                {isAdded ? (
                  <>
                    <FaCheck />
                    Added
                  </>
                ) : (
                  <>
                    <FaShoppingCart />
                    Add to Cart
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="flex-1 border-primary font-bold text-primary hover:bg-primary/10"
              >
                <FaBolt />
                Buy Now
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="gap-0 rounded-xl p-4 shadow-sm sm:p-6">
        <div
          role="tablist"
          aria-label="Product details"
          onKeyDown={handleTabKeyDown}
          className="flex gap-1 overflow-x-auto border-b border-border"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`product-tab-${tab.key}`}
              aria-controls="product-panel"
              aria-selected={activeTab === tab.key}
              tabIndex={activeTab === tab.key ? 0 : -1}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "-mb-px shrink-0 cursor-pointer border-b-2 px-3 py-2.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-4 sm:text-sm",
                activeTab === tab.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id="product-panel"
          aria-labelledby={`product-tab-${activeTab}`}
          className="pt-4"
        >
          {activeTab === "specification" && (
            <SpecificationPanel
              measurements={details.measurements}
              specGroups={details.specGroups}
            />
          )}
          {activeTab === "description" && (
            <DescriptionPanel
              description={details.description}
              warranty={details.warranty}
            />
          )}
          {activeTab === "faqs" && (
            <FaqsPanel faqs={faqs} productSlug={product.slug} />
          )}
          {activeTab === "reviews" && (
            <ReviewsPanel
              reviews={reviewsState.reviews}
              reviewCount={reviewCount}
              rating={displayRating}
              summary={reviewsState.summary}
              productSlug={product.slug}
              currentPage={reviewsState.currentPage}
              lastPage={reviewsState.lastPage}
              onReviewsLoaded={handleReviewsLoaded}
            />
          )}
        </div>
      </Card>

      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent
          className="w-[calc(100%-2rem)] max-w-[560px] gap-0 overflow-hidden rounded-2xl p-0"
          onKeyDown={handlePreviewKeyDown}
        >
          <DialogTitle className="sr-only">{product.title} preview</DialogTitle>
          <DialogDescription className="sr-only">
            Image {safeActiveImageIndex + 1} of {gallery.length} for{" "}
            {product.title}
          </DialogDescription>

          <div className="relative bg-background">
            {gallery.length > 1 && (
              <span className="absolute top-3 left-3 z-10 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                {safeActiveImageIndex + 1} / {gallery.length}
              </span>
            )}
            <div className="relative mx-auto h-[min(62dvh,520px)] w-full">
              <Image
                src={activeImage}
                alt={`${product.title} preview ${safeActiveImageIndex + 1}`}
                fill
                sizes="(max-width: 1024px) 100vw, 1024px"
                className="object-contain px-12 py-4 sm:px-16 sm:py-6"
              />
            </div>

            {gallery.length > 1 && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={goToPrevImage}
                  disabled={!canGoPrevImage}
                  aria-label="Previous image"
                  className="absolute top-1/2 left-2.5 z-10 size-9 rounded-full border-border bg-background/95 shadow-sm enabled:hover:bg-primary enabled:hover:text-primary-foreground sm:left-4 sm:size-10"
                >
                  <FaChevronLeft className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={goToNextImage}
                  disabled={!canGoNextImage}
                  aria-label="Next image"
                  className="absolute top-1/2 right-2.5 z-10 size-9 rounded-full border-border bg-background/95 shadow-sm enabled:hover:bg-primary enabled:hover:text-primary-foreground sm:right-4 sm:size-10"
                >
                  <FaChevronRight className="size-4" />
                </Button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
