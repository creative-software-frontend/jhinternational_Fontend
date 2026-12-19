type SocialLinkKey = "facebook" | "youtube" | "instagram" | "linkedin"

interface SocialLink {
  key: SocialLinkKey
  label: string
  href: string
}

interface LegalLink {
  label: string
  href: string
}

interface FooterSection {
  title: string
  links: readonly LegalLink[]
}

interface StoreLocation {
  id: string
  name: string
  placeId: string
  address: string
  phone: string
  hours: string
  area: string
  image: string
  features: readonly string[]
}

interface SiteConfig {
  name: string
  shortName: string
  legalName: string
  url: string
  contact: {
    phones: readonly string[]
    hotlineShort: string
    email: string
    careersEmail: string
    privacyEmail: string
    hours: string
    address: {
      line1: string
      line2: string
      full: string
      store: string
    }
  }
  socialLinks: readonly SocialLink[]
  legal: {
    privacy: LegalLink
    terms: LegalLink
  }
  footerLinks: readonly FooterSection[]
  currency: {
    code: string
    symbol: string
    locale: string
  }
  shipping: {
    freeShippingThreshold: number
    insideDhaka: number
    subDhaka: number
    outsideDhaka: number
  }
  storageKeyPrefix: string
  stores: readonly StoreLocation[]
}

export const SITE_CONFIG = {
  name: "JH International",
  shortName: "JH International",
  legalName: "JH International",
  url: "https://jhinternationalbd.com",
  contact: {
    phones: ["01711976179", "01758714353"],
    hotlineShort: "01711976179",
    email: "jhinternational786@gmail.com",
    careersEmail: "careers@jhinternational786.com.bd",
    privacyEmail: "privacy@jhinternational786.com.bd",
    hours: "Sat - Thu: 9:00 AM - 8:00 PM",
    address: {
      line1: "51,51/A Resourceful Paltan City (Ground Floor)",
      line2: "Purana Paltan, Dhaka-1000",
      full: "51,51/A Resourceful Paltan City (Ground Floor), Purana Paltan, Dhaka-1000",
      store:
        "Shop No-16, 51, 51/A, Resourceful Paltan City, Purana Paltan, Dhaka 1000, Bangladesh",
    },
  },
  socialLinks: [
    { key: "facebook", label: "Facebook", href: "#" },
    { key: "youtube", label: "YouTube", href: "#" },
    { key: "instagram", label: "Instagram", href: "#" },
    { key: "linkedin", label: "LinkedIn", href: "#" },
  ],
  legal: {
    privacy: { label: "Privacy Policy", href: "/privacy" },
    terms: { label: "Terms & Conditions", href: "/terms" },
  },
  footerLinks: [
    {
      title: "Useful Links",
      links: [
        { label: "About Us", href: "/about" },
        { label: "Contact Us", href: "/contact" },
        { label: "Career Opportunities", href: "/career" },
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms & Conditions", href: "/terms" },
        { label: "Tech Blog & Reviews", href: "/blog" },
      ],
    },
    {
      title: "Customer Service",
      links: [
        { label: "Track Your Order", href: "/track-order" },
        { label: "0% EMI Guide", href: "/emi-policy" },
        { label: "Warranty Claim Policy", href: "/warranty" },
        { label: "Returns & Refunds", href: "/returns" },
        { label: "Store Locator", href: "/stores" },
        { label: "Frequently Asked Questions", href: "/faq" },
      ],
    },
    {
      title: "Our Service Area",
      links: [
        { label: "Desktop & Laptop Servicing", href: "#" },
        { label: "Networking", href: "#" },
        { label: "Data Recovery", href: "#" },
        { label: "CCTV & Security System", href: "#" },
        { label: "PBX & IP Phone", href: "#" },
        { label: "Printer Servicing", href: "#" },
        { label: "Multifunction Photocopier Servicing", href: "#" },
        { label: "Online & Offline IPS & UPS", href: "#" },
      ],
    },
  ],
  currency: {
    code: "BDT",
    symbol: "৳",
    locale: "EN",
  },
  shipping: {
    freeShippingThreshold: 3000,
    insideDhaka: 80,
    subDhaka: 120,
    outsideDhaka: 150,
  },
  storageKeyPrefix: "jhinternational",
  stores: [
    {
      id: "multiplan",
      name: "JH International",
      placeId: "ChIJc-zbise4VTcRA3uOHA_suRI",
      address:
        "Shop No-16, 51, 51/A, Resourceful Paltan City, Purana Paltan, Dhaka 1000, Bangladesh",
      phone: "01711976179",
      hours: "Sat - Thu: 9:00 AM - 8:00 PM",
      area: "Resourceful Paltan City",
      image: "/latest-products/zotac-rtx-5060-amp.webp",
      features: [
        "Flagship Showroom",
        "PC Building & Testing",
        "Official Warranty Point",
      ],
    },
  ],
} as const satisfies SiteConfig
