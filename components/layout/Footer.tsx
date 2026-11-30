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
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {/* Col 1: About & Hotline */}
            {/* neutral-400 */}
            <div className="flex flex-col gap-4 rounded border border-neutral-400 p-4 lg:col-span-1">
              <Link href="/" className="flex flex-col rounded-lg bg-card">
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
            {SITE_CONFIG.footerLinks.map((section) => (
              <div
                key={section.title}
                className="rounded border border-neutral-400 p-3"
              >
                <h4 className="mb-4 font-heading text-sm font-bold tracking-wider uppercase">
                  {section.title}
                </h4>
                <ul className="flex flex-col gap-2.5 text-xs">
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
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            {/* Pay With */}
            <div className="">
              <h4 className="mb-4 font-heading text-sm font-bold tracking-wider uppercase">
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
