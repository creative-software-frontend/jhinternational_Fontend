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
  FaAndroid,
} from "react-icons/fa"
import Image from "next/image"
import LogoImage from "@/public/images/logo.png"

const socialIcons = {
  facebook: FaFacebookF,
  youtube: FaYoutube,
  instagram: FaInstagram,
  linkedin: FaLinkedinIn,
}

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-inverse-surface/80 bg-inverse-surface pt-6 pb-8 text-inverse-on-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* socials */}
        <div className="mb-6 flex items-center justify-center gap-2">
          {SITE_CONFIG.socialLinks.map((social) => {
            const Icon = socialIcons[social.key]
            return (
              <a
                key={social.key}
                href={social.href}
                aria-label={social.label}
                className="hover:opacity-50-foreground flex w-fit items-center justify-center rounded-full p-3 transition-all transition-opacity hover:bg-primary"
              >
                <Icon className="text-3xl" />
              </a>
            )
          })}
        </div>

        {/* Main Footer Links Grid */}
        <div className="border-b border-border pb-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
            {/* Col 1: About & Hotline */}
            <div className="flex flex-col gap-4 lg:col-span-1">
              <Link href="/" className="flex flex-col">
                <Image src={LogoImage} alt="Logo" width={200} height={200} />
              </Link>
              <p className="text-xs leading-relaxed text-inverse-on-surface/85">
                Bangladesh&apos;s premier retail destination for high-end gaming
                Devices and Computer Accessories.
              </p>
              <div className="flex flex-col gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <FaPhoneAlt className="shrink-0 text-inverse-primary" />
                  <span>
                    Hotline:{" "}
                    <strong className="text-inverse-on-surface">
                      {SITE_CONFIG.contact.phones.join(",")}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <FaEnvelope className="shrink-0 text-inverse-primary" />
                  <span>Support: {SITE_CONFIG.contact.email}</span>
                </div>
                <div className="flex items-start gap-2">
                  <FaMapMarkerAlt className="mt-0.5 shrink-0 text-inverse-primary" />
                  <span>{SITE_CONFIG.contact.address.full}</span>
                </div>
              </div>
            </div>

            {/* Col 2: Useful Links */}
            <div>
              <h4 className="mb-4 font-heading text-sm font-bold tracking-wider uppercase">
                Useful Links
              </h4>
              <ul className="flex flex-col gap-2.5 text-xs">
                <li>
                  <Link
                    href="/about"
                    className="transition-opacity hover:opacity-50"
                  >
                    About Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="transition-opacity hover:opacity-50"
                  >
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/career"
                    className="transition-opacity hover:opacity-50"
                  >
                    Career Opportunities
                  </Link>
                </li>
                <li>
                  <Link
                    href={SITE_CONFIG.legal.privacy.href}
                    className="transition-opacity hover:opacity-50"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href={SITE_CONFIG.legal.terms.href}
                    className="transition-opacity hover:opacity-50"
                  >
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link
                    href="/blog"
                    className="transition-opacity hover:opacity-50"
                  >
                    Tech Blog &amp; Reviews
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 2: Customer Services */}
            <div>
              <h4 className="mb-4 font-heading text-sm font-bold tracking-wider uppercase">
                Customer Service
              </h4>
              <ul className="flex flex-col gap-2.5 text-xs">
                <li>
                  <Link
                    href="/track-order"
                    className="transition-opacity hover:opacity-50"
                  >
                    Track Your Order
                  </Link>
                </li>
                <li>
                  <Link
                    href="/emi-policy"
                    className="transition-opacity hover:opacity-50"
                  >
                    0% EMI Guide
                  </Link>
                </li>
                <li>
                  <Link
                    href="/warranty"
                    className="transition-opacity hover:opacity-50"
                  >
                    Warranty Claim Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/returns"
                    className="transition-opacity hover:opacity-50"
                  >
                    Returns &amp; Refunds
                  </Link>
                </li>
                <li>
                  <Link
                    href="/stores"
                    className="transition-opacity hover:opacity-50"
                  >
                    Store Locator
                  </Link>
                </li>
                <li>
                  <Link
                    href="/faq"
                    className="transition-opacity hover:opacity-50"
                  >
                    Frequently Asked Questions
                  </Link>
                </li>
              </ul>
            </div>
            {/* Col 3: Pay With */}
            <div>
              <h4 className="mb-4 font-heading text-sm font-bold tracking-wider uppercase">
                Pay With
              </h4>
              <Image
                src={paymentBanner}
                alt="payment Banner"
                width={200}
                height={200}
                // className="object-cover"
              />
            </div>
            {/* Col 4: Membership */}
            <div>
              <h4 className="mb-4 font-heading text-sm font-bold tracking-wider uppercase">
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
        <div className="flex flex-col items-center justify-between gap-4 pt-8 text-xs md:flex-row">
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
