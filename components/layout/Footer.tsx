import { SITE_CONFIG } from "@/lib/config/site.config"
import Link from "next/link"
import paymentBanner from "@/public/images/payment-banner.webp"
import bcsLogo from "@/public/images/bcs-logo.webp"
import {
  FaFacebookF,
  FaYoutube,
  FaInstagram,
  FaLinkedinIn,
  FaPhoneAlt,
  FaEnvelope,
  FaMapMarkerAlt,
  FaFacebookMessenger,
  FaWhatsapp,
} from "react-icons/fa"
import Image from "next/image"
import type { ResolvedCompanySettings } from "@/lib/api/settings.api"

export default function Footer({
  companySettings,
}: {
  companySettings: ResolvedCompanySettings
}) {
  const whatsappHref = companySettings.whatsapp
    ? `https://wa.me/${companySettings.whatsapp.replace(/[^0-9]/g, "")}`
    : `https://wa.me/88${SITE_CONFIG.contact.hotlineShort}`
  return (
    <footer className="mt-16 border-t border-inverse-surface/80 bg-black pt-6 pb-8 text-inverse-on-surface *:antialiased">
      {/* sm:px-6 lg:px-8 */}
      <div className="page-shell px-6 pt-8">
        {/* socials */}
        {/* <div className="mb-6 flex items-center justify-center gap-2">
          {SITE_CONFIG.socialLinks.map((social) => {
            const Icon = socialIcons[social.key]
            return (
              <a
                key={social.key}
                href={social.href}
                aria-label={social.label}
                className="hover:opacity-50-foreground flex w-fit items-center justify-center rounded-full p-3 transition-all hover:bg-primary"
              >
                <Icon className="text-3xl" />
              </a>
            )
          })}
        </div> */}

        {/* Main Footer Links Grid */}
        <div className="border-b border-border pb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 *:xl:border-slate-700">
            {/* Col 1: Contact */}
            <div className="flex flex-col gap-4 py-3 lg:col-span-1">
              <h4 className="font-heading text-[22px] font-semibold">
                Contact Us
              </h4>

              <div className="flex flex-col gap-3 pr-3 text-base">
                <a
                  href={`tel:${companySettings.hotlineShort}`}
                  className="flex items-center gap-2 transition-opacity hover:opacity-70"
                >
                  <FaPhoneAlt className="shrink-0 text-inverse-primary" />
                  <span>
                    Hotline:{" "}
                    <strong className="text-inverse-on-surface">
                      {companySettings.hotlineShort}
                    </strong>
                  </span>
                </a>

                <a
                  href={`mailto:${companySettings.email}`}
                  className="flex items-center gap-2 transition-opacity hover:opacity-70"
                >
                  <FaEnvelope className="shrink-0 whitespace-nowrap text-inverse-primary" />
                  <span>
                    Email:{" "}
                    <strong className="text-inverse-on-surface">
                      {companySettings.email}
                    </strong>
                  </span>
                </a>

                <div className="flex items-start gap-2">
                  <FaMapMarkerAlt className="mt-0.5 shrink-0 text-inverse-primary" />
                  <span>
                    <strong className="text-inverse-on-surface">
                      Head Office:
                    </strong>{" "}
                    {companySettings.address}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={
                    SITE_CONFIG.socialLinks.find(
                      (item) => item.key === "facebook"
                    )?.href ?? "#"
                  }
                  aria-label="Facebook"
                  className="flex size-10 items-center justify-center rounded-full bg-[#1877F2] transition-transform hover:-translate-y-0.5"
                >
                  <FaFacebookF className="text-lg" />
                </a>
                <a
                  href="#"
                  aria-label="Messenger"
                  className="flex size-10 items-center justify-center rounded-full bg-[#0084FF] transition-transform hover:-translate-y-0.5"
                >
                  <FaFacebookMessenger className="text-lg" />
                </a>
                {SITE_CONFIG.socialLinks.find(
                  (item) => item.key === "youtube"
                ) && (
                  <a
                    href={
                      SITE_CONFIG.socialLinks.find(
                        (item) => item.key === "youtube"
                      )?.href ?? "#"
                    }
                    aria-label="YouTube"
                    className="flex size-10 items-center justify-center rounded-full bg-[#FF0000] transition-transform hover:-translate-y-0.5"
                  >
                    <FaYoutube className="text-lg" />
                  </a>
                )}
                {SITE_CONFIG.socialLinks.find(
                  (item) => item.key === "instagram"
                ) && (
                  <a
                    href={
                      SITE_CONFIG.socialLinks.find(
                        (item) => item.key === "instagram"
                      )?.href ?? "#"
                    }
                    aria-label="Instagram"
                    className="flex size-10 items-center justify-center rounded-full bg-[#E4405F] transition-transform hover:-translate-y-0.5"
                  >
                    <FaInstagram className="text-lg" />
                  </a>
                )}
                {SITE_CONFIG.socialLinks.find(
                  (item) => item.key === "linkedin"
                ) && (
                  <a
                    href={
                      SITE_CONFIG.socialLinks.find(
                        (item) => item.key === "linkedin"
                      )?.href ?? "#"
                    }
                    aria-label="LinkedIn"
                    className="flex size-10 items-center justify-center rounded-full bg-[#0A66C2] transition-transform hover:-translate-y-0.5"
                  >
                    <FaLinkedinIn className="text-lg" />
                  </a>
                )}
                <a
                  href={whatsappHref}
                  aria-label="WhatsApp"
                  className="flex size-10 items-center justify-center rounded-full bg-[#25D366] transition-transform hover:-translate-y-0.5"
                >
                  <FaWhatsapp className="text-lg" />
                </a>
              </div>

              <div className="flex gap-2">
                <Link
                  href="/stores"
                  className="inline-flex items-center gap-1 rounded border border-inverse-primary px-2.5 py-2 text-sm text-inverse-primary transition-colors hover:bg-inverse-primary hover:text-inverse-surface"
                >
                  <FaMapMarkerAlt />
                  Our Location
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1 rounded border border-inverse-primary px-3 py-2 text-sm text-inverse-primary transition-colors hover:bg-inverse-primary hover:text-inverse-surface"
                >
                  <FaEnvelope className="-mt-0.5" />
                  Complain Box
                </Link>
              </div>
            </div>
            {SITE_CONFIG.footerLinks.map((section) => (
              <div
                key={section.title}
                className="p-3 lg:pr-8 xl:border-l xl:pl-8"
              >
                <h4 className="font-heading mb-4 text-[22px] font-semibold">
                  {section.title}
                </h4>
                <ul className="flex flex-col gap-2.5 text-base">
                  {section.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="transition-opacity hover:opacity-50"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-14 grid grid-cols-1 gap-26 sm:grid-cols-2">
            {/* Pay With */}
            <div className="">
              <h4 className="font-heading mb-4 text-[22px] font-semibold">
                Pay With
              </h4>
              <Image
                src={paymentBanner}
                alt="payment Banner"
                width={400}
                height={400}
                className="w-120"
              />
            </div>
            {/*Membership */}
            <div>
              <h4 className="font-heading mb-4 text-[22px] font-semibold">
                Membership
              </h4>
              <Image
                src={bcsLogo}
                alt="bcs logo"
                width={100}
                height={100}
                // className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Payment Partners */}
        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-sm font-semibold md:flex-row">
          <p className="text-inverse-on-surface/85">
            &copy; {new Date().getFullYear()} {SITE_CONFIG.legalName}. All
            rights reserved.
          </p>
          <a href="https://zerodegree.com.bd/">Developed By Zero Degree</a>
        </div>
      </div>
    </footer>
  )
}
