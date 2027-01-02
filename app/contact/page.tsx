import { SITE_CONFIG } from "@/lib/config/site.config"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import ContactForm from "@/components/contact/ContactForm"
import {
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaArrowRight,
  FaPinterest,
} from "react-icons/fa"
import {
  FaFacebookF,
  FaFacebookMessenger,
  FaYoutube,
  FaInstagram,
  FaLinkedinIn,
  FaTiktok,
  FaXTwitter,
} from "react-icons/fa6"
import type { IconType } from "react-icons"
import {
  getCompanySettings,
  getSocialLinks,
  isSafeSocialUrl,
  type SocialPlatformKey,
} from "@/lib/api/settings.api"

export const dynamic = "force-dynamic"

export const metadata = {
  title: `Contact Us | ${SITE_CONFIG.name}`,
  description: `Get in touch with ${SITE_CONFIG.name} for sales, support, and queries about your next build.`,
}

const socialIcons: Record<SocialPlatformKey, IconType> = {
  facebook: FaFacebookF,
  messenger: FaFacebookMessenger,
  youtube: FaYoutube,
  instagram: FaInstagram,
  linkedin: FaLinkedinIn,
  tiktok: FaTiktok,
  x: FaXTwitter,
  pinterest: FaPinterest,
}

export default async function ContactPage() {
  const [settings, socialLinks] = await Promise.all([
    getCompanySettings({ fresh: true }),
    getSocialLinks({ fresh: true }),
  ])

  const visibleSocialLinks = socialLinks.filter(
    (link) => socialIcons[link.key] && isSafeSocialUrl(link.href)
  )

  const contacts = [
    {
      icon: FaPhoneAlt,
      title: "Hotline",
      lines: [settings.phones.join(", "), settings.officeHours],
    },
    {
      icon: FaEnvelope,
      title: "Email Support",
      lines: [settings.email, "Response within 24 hours"],
    },
    {
      icon: FaMapMarkerAlt,
      title: "Head Office",
      lines: [settings.address],
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      <section className="page-shell px-4 sm:px-6">
        <div className="mb-6">
          <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-foreground">Contact Us</span>
          </div>
        </div>

        <div className="group relative flex flex-col justify-between overflow-hidden rounded-xl bg-inverse-surface p-6 text-inverse-on-surface shadow-md sm:p-10">
          <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary/20 blur-3xl"></div>
          <div className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-tertiary-container/20 blur-2xl"></div>

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-fixed px-3 py-1 text-xs font-bold tracking-wider text-on-tertiary-fixed uppercase">
              <FaPhoneAlt size={14} />
              Get In Touch
            </span>
            <h1 className="font-heading mt-4 text-2xl leading-tight font-black tracking-tight text-white sm:text-3xl">
              We&apos;re Here To Help You Build &amp; Upgrade
            </h1>
            <p className="mt-4 max-w-xl text-base text-inverse-on-surface/85">
              Have a question about a product, an order, or want a custom build
              quote? Reach out to our team and we&apos;ll get back to you fast.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {contacts.map((contact) => {
            const Icon = contact.icon
            return (
              <Card
                key={contact.title}
                className="group rounded-xl border-border bg-card py-0 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
              >
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                      {contact.title}
                    </h3>
                    {contact.lines.map((line) => (
                      <p
                        key={line}
                        className="mt-0.5 text-xs text-muted-foreground"
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="page-shell px-4 pt-12 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="rounded-xl border-border bg-card py-0 shadow-sm lg:col-span-7">
            <CardContent className="p-6 sm:p-8">
              <h2 className="font-heading text-xl font-extrabold tracking-tight text-foreground">
                Send Us A Message
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Fill out the form and our support team will reply within 24
                hours.
              </p>

              <ContactForm />
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4 lg:col-span-5">
            <Card className="rounded-xl border-border bg-card py-0 shadow-sm">
              <CardContent className="p-5">
                <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                  Visit Our Flagship Store
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {settings.address}
                </p>

                {settings.mapEmbedUrl ? (
                  <div className="mt-4 aspect-video w-full overflow-hidden rounded-xl border border-border bg-muted">
                    <iframe
                      title={`${settings.officeName} Flagship Store Location`}
                      src={settings.mapEmbedUrl}
                      className="h-full w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="mt-4 flex aspect-video items-center justify-center rounded-xl bg-muted text-xs text-muted-foreground">
                    Store location is not configured yet.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border bg-card py-0 shadow-sm">
              <CardContent className="p-5">
                <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                  Follow Us
                </h3>
                {visibleSocialLinks.length > 0 && (
                  <div className="mt-3 flex items-center gap-2">
                    {visibleSocialLinks.map((social) => {
                      const Icon = socialIcons[social.key]
                      return (
                        <a
                          key={social.key}
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={social.label}
                          className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container text-muted-foreground transition-all hover:bg-primary hover:text-primary-foreground"
                        >
                          <Icon className="text-sm" />
                        </a>
                      )
                    })}
                  </div>
                )}
                <Link
                  href="/about"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary transition-all hover:underline"
                >
                  <span>Learn more about us</span>
                  <FaArrowRight />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  )
}
