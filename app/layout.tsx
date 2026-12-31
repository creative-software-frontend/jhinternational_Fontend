import { SITE_CONFIG } from "@/lib/config/site.config"
import { Noto_Sans_Bengali } from "next/font/google"
import "./globals.css"
import { cn } from "@/lib/utils"
import CartSidebar from "@/components/CartSidebar"
import FloatingCartButton from "@/components/FloatingCartButton"
import { Toaster } from "sonner"
import { ShopProvider } from "@/context/ShopContext"
import BuyNowModal from "@/components/modal/BuyNowModal"
import { Metadata } from "next"
import { Suspense } from "react"
import TopProgressBar from "@/components/loaders/TopProgressBar"
import LayoutWrapper from "@/components/LayoutWrapper"
import AuthModal from "@/components/modal/AuthModal"
import { AuthProvider } from "@/context/AuthContext"
import BottomNav from "@/components/BottomNav"
import FloatingActionButtons from "@/components/FloatingActionButtons"
import { getMegamenu } from "@/lib/api/category.api"
import { getCompanySettings, getSocialLinks } from "@/lib/api/settings.api"
import type { Category } from "@/lib/data/Categories.data"

function stripCategoryIcons(categories: Category[]): Category[] {
  return categories.map((category) => {
    const { icon, children, ...rest } = category
    void icon
    return {
      ...rest,
      ...(children && children.length > 0
        ? { children: stripCategoryIcons(children) }
        : {}),
    }
  })
}

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-noto-bengali",
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  applicationName: SITE_CONFIG.name,
  title: {
    default: `${SITE_CONFIG.name} | PC Builder & Computer Store in Bangladesh`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description:
    "Shop genuine computer components, gaming PCs, laptops, accessories, and custom builds in Bangladesh with expert support and nationwide delivery.",
  keywords: [
    SITE_CONFIG.name,
    "computer store Bangladesh",
    "PC builder",
    "gaming PC",
    "laptop",
    "desktop",
    "computer accessories",
    "motherboard",
    "graphics card",
    "monitor",
    "peripheral",
  ],
  icons: {
    icon: "/images/icon.png",
  },
  authors: [{ name: SITE_CONFIG.name }],
  creator: SITE_CONFIG.name,
  publisher: SITE_CONFIG.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_BD",
    url: "/",
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} | PC Builder & Computer Store in Bangladesh`,
    description:
      "Discover premium computer hardware, custom PC builds, and tech accessories with trusted support and fast delivery across Bangladesh.",
    images: [
      {
        url: "/images/icon.png",
        width: 512,
        height: 512,
        alt: SITE_CONFIG.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_CONFIG.name} | PC Builder & Computer Store in Bangladesh`,
    description:
      "Build your dream PC with high-performance components and genuine tech products from Bangladesh's trusted computer store.",
    images: ["/images/icon.png"],
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [categories, companySettings, socialLinks] = await Promise.all([
    getMegamenu()
      .then((items) => stripCategoryIcons(items))
      .catch((error) => {
        console.error("[layout] Failed to load categories:", error)
        return undefined
      }),
    getCompanySettings(),
    getSocialLinks(),
  ])

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", notoSansBengali.variable)}
    >
      <body>
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        <AuthProvider>
          <ShopProvider>
            <LayoutWrapper
              categories={categories}
              companySettings={companySettings}
              socialLinks={socialLinks}
            >
              {children}
            </LayoutWrapper>
            <CartSidebar />
            <BottomNav />
            <FloatingActionButtons />
            <FloatingCartButton />
            <BuyNowModal />
            <AuthModal />
          </ShopProvider>
        </AuthProvider>
        <Toaster position="top-right" />
      </body>
    </html>
  )
}
