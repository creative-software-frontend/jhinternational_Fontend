# JH International — Beginner Project Guide

This is a **Next.js 16 storefront** for a computer/electronics shop in Bangladesh. It sells laptops, components, monitors, accessories, custom PCs, and CCTV setups.

The important thing to know first:

- If `NEXT_PUBLIC_API_BASE_URL` is **empty**, the site runs fully on **demo data** stored in `lib/data/` and `lib/api/`.
- If `NEXT_PUBLIC_API_BASE_URL` is **set**, the app tries to talk to a **real backend** using the endpoints described in `API_CONTRACT.md`.
- No source file was changed while creating this guide. Only this file was added.

> **বাংলায়:** এই প্রজেক্টটি Next.js দিয়ে বানানো একটি ই-কমার্স সাইট। ব্যাকএন্ড URL না দেওয়া থাকলে সাইটটি `lib/data` ফোল্ডারের ডেমো ডেটা দিয়ে চলে। `.env.local`-এ আসল API URL দিলে সাইটটি ব্যাকএন্ড থেকে ডেটা আনতে শুরু করবে।

---

## 1. Quick Start & Commands

### 1.1 What you need

| Tool | Version / note |
| --- | --- |
| Node.js | 20 or newer |
| npm | Comes with Node.js |
| Git | Optional, but useful |
| Code editor | VS Code is fine |

### 1.2 First-time setup

```bash
# 1) Install dependencies
npm install

# 2) Optional: create a local environment file
cp .env.example .env.local

# 3) Start the development server
npm run dev
```

Open **http://localhost:3000**.

Leave `NEXT_PUBLIC_API_BASE_URL=` empty in `.env.local` to stay in **demo mode**.

> **Caution:** `.gitignore` currently does **not** ignore `.env.local`. Do not commit real secrets. See section 4-D.

### 1.3 All commands

| Command | What it does | When to use it |
| --- | --- | --- |
| `npm install` | Installs packages from `package.json` | First time, or after `package.json` changes |
| `npm run dev` | Starts Next.js in development with hot reload | Daily development |
| `npm run build` | Creates an optimized production build | Before deploying |
| `npm start` | Runs the production build | After `npm run build` |
| `npm run lint` | Runs ESLint | Before committing |
| `npm run format` | Runs Prettier on `**/*.{ts,tsx}` | To auto-format code |
| `npm run typecheck` | Runs `tsc --noEmit` | To check TypeScript errors |

Run the dev server on another port if 3000 is busy:

```bash
npm run dev -- -p 3001
```

### 1.4 Demo mode vs live mode

| Situation | What happens |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` is empty | Products, blogs, coupons, orders, auth, and contact form use local mock logic |
| `NEXT_PUBLIC_API_BASE_URL` has a value | `lib/api/*.ts` calls the real backend |
| You edit `.env.local` | Restart `npm run dev` so Next.js picks up the change |

The switch is controlled by `isApiConfigured()` in `lib/api/client.ts`.

> **বাংলায়:** `.env.local`-এ API URL খালি থাকলে সাইট ডেমো ডেটায় চলবে। URL দিলে আসল সার্ভার ব্যবহার হবে। URL বদলানোর পরে ডেভ সার্ভার বন্ধ করে আবার চালু করতে হবে।

### 1.5 Useful demo values

| Thing | Demo value |
| --- | --- |
| OTP code | Any 4 digits (for example `1234`) |
| Coupon `SAVE10` | 10% off, minimum order ৳1,000 |
| Coupon `WELCOME500` | ৳500 off, minimum order ৳2,000 |
| Track order demo IDs | `TC-98421`, `TC-54320` |
| Track order URL | `/track-order?order=TC-98421` |

### 1.6 Common problems

| Problem | Fix |
| --- | --- |
| Port 3000 already in use | `npm run dev -- -p 3001` |
| Images show broken | Check the file exists under `public/`; the path in code must match the real file name |
| Type errors after editing | `npm run typecheck` |
| Lint errors | `npm run lint` |
| Env change not applied | Stop and restart `npm run dev` |
| Build fails on a fresh machine | Delete `.next/` and run `npm run build` again |

---

## 2. Folder Map

### 2.1 Top-level folders

```text
jhinternational_Fontend/
├── app/                 # Pages, routes, layouts, global CSS
├── components/          # Reusable UI and page sections
├── context/             # React providers (shop + auth)
├── hooks/               # Cart/favorites/compare/builders state + infinite scroll
├── lib/                 # API calls, config, mock data, helpers, types
├── public/              # Images used by the site
├── API_CONTRACT.md      # Backend API contract (read this before connecting)
├── README.md            # Default Next.js template readme
├── package.json         # Scripts and dependencies
├── next.config.ts       # Image config + category URL rewrites
├── tsconfig.json        # TypeScript config (`@/*` points to project root)
├── eslint.config.mjs    # ESLint config
├── postcss.config.mjs   # PostCSS/Tailwind config
└── components.json      # shadcn/ui config
```

| Folder | Plain-English purpose | বাংলায় |
| --- | --- | --- |
| `app/` | Every URL lives here. Each `page.tsx` is a page. | প্রতিটি পেজ বা রুট এখানে থাকে। |
| `components/` | Reusable pieces like header, footer, product card, filters. | বারবার ব্যবহারের UI অংশ। |
| `components/ui/` | Small shadcn/Radix building blocks: button, card, dialog, input. | ছোট UI কম্পোনেন্ট। |
| `components/layout/` | Header, footer, home-page sections, category sidebar. | লেআউট ও হোম সেকশন। |
| `components/listing/` | Product grid, toolbar, old sidebar. | প্রোডাক্ট লিস্টিং অংশ। |
| `components/product-detail/` | Product detail view and related-products sidebar. | প্রোডাক্ট ডিটেইল ভিউ। |
| `components/modal/` | Login modal and Buy Now modal. | লগইন ও বাই নাউ মডাল। |
| `components/skeletons/` | Loading placeholders. | লোডিং স্কেলেটন। |
| `context/` | Global state providers: shop state and auth state. | গ্লোবাল স্টেট। |
| `hooks/` | localStorage-backed state hooks and infinite scroll. | লোকাল স্টোরেজ স্টেট হুক। |
| `lib/api/` | All backend calls and their mock fallbacks. | ব্যাকএন্ড API কল। |
| `lib/config/` | Site-wide business settings. | সাইটের মূল সেটিংস। |
| `lib/data/` | Demo products, categories, brands, blogs, pillars, types. | ডেমো ডেটা। |
| `lib/mocks/` | Demo filter options. | ডেমো ফিল্টার। |
| `lib/utils/` | Search/filter/sort and product-detail helpers. | হেল্পার ফাংশন। |
| `public/` | Product images, brand logos, icons, banners. | ছবি ও লোগো। |

### 2.2 Every page/route

| URL | File | What it shows |
| --- | --- | --- |
| `/` | `app/page.tsx` | Home page with hero, deals, categories, latest/featured products |
| `/about` | `app/about/page.tsx` | About story, stats, values, milestones, team |
| `/blog` | `app/blog/page.tsx` | Blog index with category filter and search |
| `/blog/[slug]` | `app/blog/[slug]/page.tsx` | Single blog post, related posts |
| `/brands` | `app/brands/page.tsx` | Brand directory with A–Z filter and search |
| `/brands/[brandName]` | `app/brands/[brandName]/page.tsx` | Products filtered by one brand |
| `/career` | `app/career/page.tsx` | Benefits, job openings, hiring steps |
| `/category` | `app/category/page.tsx` | All top-level categories |
| `/category/[...slug]` | `app/category/[...slug]/page.tsx` | Product listing for a category path |
| `/cc-builder` | `app/cc-builder/page.tsx` | CCTV system builder summary |
| `/cc-builder/choose` | `app/cc-builder/choose/page.tsx` | Pick a CCTV component |
| `/cc-builder/print` | `app/cc-builder/print/page.tsx` | Printable CCTV build quote |
| `/checkout` | `app/checkout/page.tsx` | Address, OTP (guest), coupon, shipping, payment, place order |
| `/compare` | `app/compare/page.tsx` | Up to 4 products side by side |
| `/contact` | `app/contact/page.tsx` | Contact details and contact form |
| `/emi-policy` | `app/emi-policy/page.tsx` | 0% EMI bank/tenure information |
| `/faq` | `app/faq/page.tsx` | Searchable FAQ by category |
| `/favorites` | `app/favorites/page.tsx` | Saved favorites from localStorage |
| `/flash-deals` | `app/flash-deals/page.tsx` | Countdown, filter tabs, deal products |
| `/latest-products` | `app/latest-products/page.tsx` | New-arrival listing with filters |
| `/order-success` | `app/order-success/page.tsx` | Order confirmation + tracking link |
| `/pc-builder` | `app/pc-builder/page.tsx` | PC build summary, wattage, price, add all to cart |
| `/pc-builder/choose` | `app/pc-builder/choose/page.tsx` | Pick a PC component |
| `/pc-builder/print` | `app/pc-builder/print/page.tsx` | Printable PC build quote |
| `/privacy` | `app/privacy/page.tsx` | Privacy policy |
| `/product/[slug]` | `app/product/[slug]/page.tsx` | Product detail page |
| `/returns` | `app/returns/page.tsx` | Returns and refunds policy |
| `/search` | `app/search/page.tsx` | Search results using the same listing UI |
| `/stores` | `app/stores/page.tsx` | Store locator with search |
| `/terms` | `app/terms/page.tsx` | Terms and conditions |
| `/track-order` | `app/track-order/page.tsx` | Track an order by ID |
| `/warranty` | `app/warranty/page.tsx` | Warranty terms and claim steps |
| Error boundary | `app/error.tsx` | Friendly error page |
| 404 page | `app/not-found.tsx` | Friendly not-found page |

### 2.3 Friendly URL rewrites

`next.config.ts` rewrites some short URLs to category pages:

| Short URL | Goes to |
| --- | --- |
| `/laptops` and `/laptops/...` | `/category/laptops` and sub-paths |
| `/monitors` and `/monitors/...` | `/category/monitors` and sub-paths |
| `/components` | `/category/computer-components` |
| `/computer-components/...` | `/category/computer-components/...` |
| `/gaming-console` and sub-paths | `/category/gaming-console` (category is currently commented out) |
| `/storage-devices` and sub-paths | `/category/storage-devices` and sub-paths |

### 2.4 How the app is assembled

```text
app/layout.tsx
└── AuthProvider
    └── ShopProvider
        └── LayoutWrapper
            ├── Header
            ├── <your page>
            └── Footer
        ├── CartSidebar
        ├── BottomNav
        ├── FloatingActionButtons
        ├── FloatingCartButton
        ├── BuyNowModal
        └── AuthModal
```

`LayoutWrapper` hides the Header and Footer on `/pc-builder/print` and `/cc-builder/print` so those pages print cleanly.

> **বাংলায়:** `app/layout.tsx` হলো পুরো সাইটের মা-লে-আউট। এখানে হেডার, ফুটার, কার্ট, লগইন মডাল সব যুক্ত করা আছে। প্রিন্ট পেজে হেডার-ফুটার লুকানো থাকে।

---

## 3. Everything Implemented So Far

### 3.1 Global shell

| Feature | Where it lives |
| --- | --- |
| Fixed black header with hotline, hours, store locator, track order, currency | `components/layout/Header.tsx` |
| Logo, desktop search form, mobile search link | `components/layout/Header.tsx` |
| "IT Solution" button that opens `/flash-deals` | `components/layout/Header.tsx` |
| "System Builder" dropdown with PC Builder and CC Builder | `components/layout/Header.tsx` |
| Login/avatar dropdown and logout | `components/layout/Header.tsx` + `context/AuthContext.tsx` |
| Category menu (desktop multi-column + mobile sheet) | `components/layout/CategoriesSidebar.tsx` |
| Footer with contact info, links, payment banner, BCS logo | `components/layout/Footer.tsx` |
| Mobile bottom navigation (Home, Categories, Builder, Cart, Account) | `components/BottomNav.tsx` |
| Floating cart button with animated total | `components/FloatingCartButton.tsx` |
| Floating scroll-to-top, phone, WhatsApp buttons | `components/FloatingActionButtons.tsx` |
| Toast notifications | `sonner` + `app/layout.tsx` |
| Login/registration modal with OTP | `components/modal/AuthModal.tsx` |
| Buy Now modal | `components/modal/BuyNowModal.tsx` |
| Cart sidebar | `components/CartSidebar.tsx` |

### 3.2 Home page

Home sections in order, from `app/page.tsx`:

1. `HeroSection` — large marketing banner, promo cards, price highlights.
2. `HurryUpDeals` — two promo banners (earbuds and wireless charger).
3. `ValuePillars` — 6 trust badges from `lib/data/pillars.data.ts`.
4. `FeaturedCategories` — 14 category shortcut tiles.
5. ~~`FlashDeals`~~ — imported but the JSX render is commented out.
6. `ExclusiveDeals` — up to 6 products from `topDeals`.
7. `LatestProductsSection` — first 6 `newArrivals` products.
8. `FeaturedProducts` — up to 6 featured products.
9. `BrandsMarquee` — scrolling brand logos.

> **বাংলায়:** হোম পেজে হিরো ব্যানার, ডিল, ক্যাটাগরি, নতুন প্রোডাক্ট, ফিচার্ড প্রোডাক্ট এবং ব্র্যান্ড লোগো দেখানো হয়। ফ্ল্যাশ ডিল সেকশনটি কোডে আছে কিন্তু দেখানো হচ্ছে না।

### 3.3 Browsing and discovery

| Feature | Details |
| --- | --- |
| Product listing | `components/ProductListing.tsx` |
| Product grid | `components/listing/ProductGrid.tsx` |
| Skeleton loading | `components/skeletons/ProductGridSkeleton.tsx`, `ListingPageSkeleton.tsx` |
| Toolbar (sort, result count, filter button) | `components/listing/ProductToolbar.tsx` |
| Filter sidebar | `components/filters/FilterSidebar.tsx` |
| Filter options | `lib/mocks/category-filters.mock.ts` |
| Client-side price/availability/facet filtering | `lib/utils/product-query.ts` |
| Filter URL parsing/building | `lib/utils/filter-params.ts` |
| Search | `app/search/page.tsx` |
| Category index | `app/category/page.tsx` |
| Category listing | `app/category/[...slug]/page.tsx` |
| Brand directory | `app/brands/page.tsx` |
| Brand listing | `app/brands/[brandName]/page.tsx` |
| Latest products | `app/latest-products/page.tsx` |
| Flash deals | `app/flash-deals/page.tsx` |
| Infinite scroll | `hooks/useInfiniteScroll.ts` (first 8 items, then 4 at a time) |
| Pagination | 36 products per page inside `ProductListing.tsx` |

**Important:** listing filters and sorting currently run **in the browser** on the already-fetched list. The API mode fetches products from `/products`, but the sidebar facet options still come from the local mock file.

> **বাংলায়:** প্রোডাক্ট লিস্টিংয়ে ফিল্টার, সর্ট, ইনফিনিট স্ক্রল এবং পেজিনেশন আছে। ফিল্টারের অপশনগুলো আপাতত `lib/mocks/category-filters.mock.ts` থেকে আসে।

### 3.4 Product card

`components/ui/ProductCard.tsx` supports three display modes:

| Mode | Used on | What it shows |
| --- | --- | --- |
| `default` | Normal listings | Image, brand, rating, title, specs, price, stock, Add to Cart |
| `grab` | Flash deals | Deal-style card with stock progress |
| `builder` | PC/CC builder choose pages | Compact card with a select action |

Add-to-cart logic and the max-total guard are in `components/product-card/actions/DefaultActions.tsx`.

### 3.5 Product detail page

`app/product/[slug]/page.tsx` loads the product and related products. The main UI is `components/product-detail/ProductDetailView.tsx`.

| Feature | Details |
| --- | --- |
| Image gallery | Main image + thumbnails |
| Brand, model, SKU, warranty | Resolved by `lib/utils/product-detail.ts` |
| Rating and review count | From product data or generated demo reviews |
| Price, old price, discount | From product data |
| EMI estimate | `Math.ceil(price / 36)` with a link to `/emi-policy` |
| Stock label | In Stock / Out of Stock |
| Quantity selector | 1 to 99 |
| Add to Cart | Uses global shop context |
| Buy Now | Opens `BuyNowModal` |
| Tabs | Specification, Description, FAQs, Reviews (keyboard accessible) |
| Related products sidebar | `components/product-detail/RelatedProductsSidebar.tsx` |
| SEO metadata | `generateMetadata()` in the page file |

> **বাংলায়:** প্রোডাক্ট ডিটেইল পেজে ছবি, দাম, EMI, স্টক, স্পেসিফিকেশন, FAQ, রিভিউ এবং রিলেটেড প্রোডাক্ট আছে। Add to Cart ও Buy Now দুটোই কাজ করে।

### 3.6 Cart and Buy Now

| Feature | Details |
| --- | --- |
| Cart storage | `hooks/useCartState.ts` → `localStorage` key `jhinternational_cart` |
| Add one / add many | `addToCart`, `addMultipleToCart` |
| Change quantity | `updateQuantity` |
| Remove / clear | `removeFromCart`, `clearCart` |
| Free-shipping progress bar | `components/CartSidebar.tsx`, threshold from `SITE_CONFIG.shipping.freeShippingThreshold` |
| Cart subtotal | Sum of price × quantity |
| Checkout button | Links to `/checkout` |
| Buy Now modal | `components/modal/BuyNowModal.tsx` |
| Buy Now payment | Cash on Delivery only |
| Buy Now guest flow | Sends OTP, verifies any 4 digits in demo mode, then creates order |

### 3.7 Checkout → success → tracking

| Step | What happens |
| --- | --- |
| 1. Open `/checkout` | Cart items are shown; empty cart is handled |
| 2. Guest check | Guest sees an OTP section; logged-in users get prefilled details |
| 3. Address | Name, phone, email (optional), city, area, full address, note |
| 4. Coupon | Code is validated through `validateCoupon()` |
| 5. Shipping | Inside Dhaka ৳79, outside Dhaka ৳119, free above ৳2,000 |
| 6. Payment | Cash on Delivery, Bkash, Card/Mobile Wallet (SSL), Upay |
| 7. Place order | `createOrder()` posts product IDs and quantities only |
| 8. Success | Redirects to `/order-success?order=...` |
| 9. Tracking | `/track-order?order=...` looks up the order |

Relevant files:

- `app/checkout/page.tsx`
- `app/order-success/page.tsx`
- `app/track-order/page.tsx`
- `app/track-order/TrackOrderClient.tsx`
- `lib/api/order.api.ts`

> **বাংলায়:** চেকআউটে ঠিকানা, কুপন, শিপিং, পেমেন্ট মেথড আছে। অর্ডার সফল হলে অর্ডার আইডি দেখায় এবং সেই আইডি দিয়ে ট্র্যাক করা যায়। গেস্ট কাস্টমারকে OTP যাচাই করতে হয়।

### 3.8 Login, registration, and OTP

- Files: `components/modal/AuthModal.tsx`, `context/AuthContext.tsx`, `lib/api/auth.api.ts`.
- Login and registration both use a 4-digit OTP.
- Demo mode accepts **any 4 digits** and returns a fake token (`mock-jwt-token`).
- User and token are saved in `localStorage`.
- Logout clears both and calls the backend logout endpoint when configured.

> **বাংলায়:** লগইন ও রেজিস্ট্রেশন OTP দিয়ে হয়। ডেমোতে যেকোনো ৪ ডিজিট কাজ করবে। লগইন তথ্য ব্রাউজারের localStorage-এ থাকে।

### 3.9 PC Builder and CC Builder

| Feature | PC Builder | CC Builder |
| --- | --- | --- |
| Summary page | `app/pc-builder/page.tsx` | `app/cc-builder/page.tsx` |
| Choose component page | `app/pc-builder/choose/page.tsx` | `app/cc-builder/choose/page.tsx` |
| Client selector | `app/pc-builder/choose/ChooseComponentClient.tsx` | `app/cc-builder/choose/ChooseComponentClient.tsx` |
| Printable quote | `app/pc-builder/print/page.tsx` | `app/cc-builder/print/page.tsx` |
| Category list | `PC_CATEGORIES` in `lib/data/Categories.data.ts` | `CC_CATEGORIES` in the same file |
| State hook | `hooks/usePcBuilderState.ts` | `hooks/useCcBuilderState.ts` |
| Storage key | `jhinternational_pc_build` | `jhinternational_cc_build` |

Both builders:

- Let the user pick one product per category.
- Show total price and total wattage.
- Let the user remove one part or clear the whole build.
- Add every selected part to the cart at once.
- Print a quote (the print page calls `window.print()` automatically).

> **বাংলায়:** PC Builder-এ CPU, RAM, GPU ইত্যাদি বেছে নিয়ে নিজের পিসি বানানো যায়। CC Builder-এ ক্যামেরা, DVR/NVR, স্টোরেজ বেছে নিয়ে CCTV সেটআপ বানানো যায়। দুটোই দাম ও ওয়াট হিসাব করে এবং সব পার্টস একসাথে কার্টে যোগ করতে পারে।

### 3.10 Favorites and Compare

| Feature | Status |
| --- | --- |
| Favorites page `/favorites` | ✅ Works with localStorage |
| Compare page `/compare` | ✅ Works with localStorage, max 4 items |
| Favorites hook | `hooks/useFavoritesState.ts` |
| Compare hook | `hooks/useCompareState.ts` |
| Add/remove favorite buttons on product cards | 🚧 Commented out |
| Compare/favorite icons in header | 🚧 Commented out |
| "My Favorites" link in user dropdown | ✅ Active |

Because the add buttons are commented out, these pages can currently only be filled by re-enabling those buttons or by writing directly to localStorage.

> **বাংলায়:** Favorites ও Compare পেজ আছে এবং localStorage-এ কাজ করে। কিন্তু প্রোডাক্ট কার্ডের Wishlist/Compare বাটন আপাতত কমেন্ট করা, তাই নতুন করে পণ্য যোগ করা যাচ্ছে না।

### 3.11 Blog

| Feature | Details |
| --- | --- |
| Blog index | `app/blog/page.tsx` |
| Blog detail | `app/blog/[slug]/page.tsx` |
| Demo posts | `lib/data/blogPosts.data.ts` (5 posts) |
| Blog API | `lib/api/blog.api.ts` |
| Category filter | Browser-side category buttons |
| Search | Browser-side search box |
| Related posts | Same category, shown on detail page |

**Caveat:** the blog **index** reads `lib/data/blogPosts.data.ts` directly. Only the **detail** page uses `getBlogBySlug()`. In live mode, the index will still show demo posts.

> **বাংলায়:** ব্লগ ইনডেক্স আপাতত ডেমো পোস্ট দেখায়। বিস্তারিত পেজ API থেকেও ডেটা আনতে পারে। ব্যাকএন্ড থেকে ব্লগ আনলে ইনডেক্স পেজও আপডেট করতে হবে।

### 3.12 Static and policy pages

| Page | File | Content |
| --- | --- | --- |
| About | `app/about/page.tsx` | Story, stats, values, timeline, team |
| Career | `app/career/page.tsx` | Benefits, 4 job openings, hiring steps |
| Stores | `app/stores/page.tsx` | Store cards + search (data from `SITE_CONFIG.stores`) |
| Contact | `app/contact/page.tsx` | Phone, email, address, form |
| FAQ | `app/faq/page.tsx` | 5 categories, searchable Q&A |
| EMI Policy | `app/emi-policy/page.tsx` | Bank list, tenures, steps |
| Warranty | `app/warranty/page.tsx` | Warranty terms and claim steps |
| Returns | `app/returns/page.tsx` | Return eligibility and process |
| Privacy | `app/privacy/page.tsx` | Privacy policy |
| Terms | `app/terms/page.tsx` | Terms and conditions |

### 3.13 API layer and mock mode

Every API file has a demo fallback:

| File | What it handles | Demo behavior |
| --- | --- | --- |
| `lib/api/client.ts` | Base URL, auth header, error handling | No network call if URL is empty |
| `lib/api/product.api.ts` | Products, categories, search, collections | Uses `lib/data/products.data.ts` |
| `lib/api/order.api.ts` | Shipping zones, coupons, orders, tracking | Uses local cities and mock orders |
| `lib/api/auth.api.ts` | OTP send/verify, profile, logout | Any 4-digit OTP works |
| `lib/api/blog.api.ts` | Blog list/detail | Uses `lib/data/blogPosts.data.ts` |
| `lib/api/contact.api.ts` | Contact form | Returns a fake ticket ID |

Global state:

- `context/ShopContext.tsx` combines cart, favorites, compare, PC build, and CC build.
- `context/AuthContext.tsx` handles the logged-in user.

### 3.14 localStorage keys

Defined in `lib/storageKeys.ts`:

| Key | What it stores |
| --- | --- |
| `jhinternational_cart` | Cart items |
| `jhinternational_favorites` | Favorite items |
| `jhinternational_compare` | Compare items |
| `jhinternational_pc_build` | Selected PC parts |
| `jhinternational_cc_build` | Selected CCTV parts |
| `jhinternational_user` | Logged-in user |
| `jhinternational_token` | Auth token |
| `jhinternational_mock_orders` | Orders created in demo mode |

### 3.15 Key flows in plain English

**A. Browse → cart → checkout**

1. The user opens a category, search result, or product page.
2. Product data comes from the API or `lib/data/products.data.ts`.
3. "Add to Cart" saves the item in localStorage through `useCartState`.
4. The cart sidebar shows items, quantity controls, and the subtotal.
5. `/checkout` collects address, coupon, shipping, and payment.
6. `createOrder()` sends **only product IDs and quantities** to the server.
7. On success the user sees `/order-success` and can track the order.

> **বাংলায়:** প্রোডাক্ট দেখে কার্টে যোগ করুন। কার্ট থেকে চেকআউটে গিয়ে ঠিকানা, কুপন, শিপিং ও পেমেন্ট দিন। অর্ডার সফল হলে অর্ডার আইডি দিয়ে ট্র্যাক করুন।

**B. Guest login during checkout**

1. Guest enters name, phone, address.
2. `sendOtp()` is called.
3. In demo mode any 4 digits are accepted by `verifyOtp()`.
4. The returned user and token are saved.
5. The order is created immediately after verification.

> **বাংলায়:** গেস্ট কাস্টমার ফোন নম্বর দিয়ে OTP নেবে। ডেমোতে যেকোনো ৪ ডিজিট দিলেই লগইন হবে এবং অর্ডার তৈরি হবে।

**C. Building a custom PC**

1. Open `/pc-builder`.
2. Click a category to open `/pc-builder/choose?cat=...`.
3. Pick a product; it is saved under that category in localStorage.
4. Return to `/pc-builder` to see total price and wattage.
5. "Add All to Cart" or print the quote.

> **বাংলায়:** PC Builder-এ প্রতিটি ক্যাটাগরি থেকে একটি পার্ট বেছে নিন। সব পার্টের দাম ও ওয়াট একসাথে দেখা যাবে। চাইলে সব কার্টে যোগ করুন বা প্রিন্ট করুন।

---

## 4. Cleanup Watchlist

Everything below was checked in the current code. Nothing was deleted.

### 4-A. Unused files

These files have **no active import** anywhere in `app/`, `components/`, `context/`, `hooks/`, or `lib/`:

| File | What it is | Safe next step |
| --- | --- | --- |
| `components/AsyncProductGrid.tsx` | Old async product grid | Delete after confirming no future use |
| `components/listing/ProductSidebar.tsx` | Old listing sidebar | Delete |
| `components/SubMenuItem.tsx` | Exports `SubMenuList`, an old submenu | Delete |
| `components/ui/HeaderCartButton.tsx` | Old header cart icon; only appears in a comment in `Header.tsx` | Delete |
| `components/ui/drawer.tsx` | shadcn drawer primitive, unused | Delete if no drawer is planned |
| `components/ui/navigation-menu.tsx` | shadcn navigation menu, unused | Delete if no dropdown menu is planned |
| `components/ui/pagination.tsx` | shadcn pagination, unused (custom pagination exists) | Delete |
| `components/ui/sonner.tsx` | shadcn Toaster wrapper, unused (`sonner` is imported directly) | Delete |
| `lib/data/flashProducts.data.ts` | Old flash-deal product data | Delete |

### 4-B. Commented-out / disabled features

| Location | What is commented out | User-visible effect |
| --- | --- | --- |
| `app/page.tsx:37` | `<FlashDeals flashProducts={flashProducts} />` | Home page has no dedicated flash-deals section |
| `app/page.tsx:25-26` | `flashProducts` is fetched but never used | Wasted request on the home page |
| `components/layout/Header.tsx:253-263` | Compare icon | Compare page has no header entry |
| `components/layout/Header.tsx:265-279` | Favorites icon | Favorites only reachable from user dropdown |
| `components/layout/Header.tsx:280-281` | `<HeaderCartButton />` | Header cart icon replaced by floating cart |
| `components/ui/ProductCard.tsx:94-123` | Wishlist/compare buttons in default card | Users cannot add favorites/compare from cards |
| `components/ui/ProductCard.tsx:183-212` | Wishlist/compare buttons in compact card | Same limitation on compact cards |
| `app/blog/page.tsx:153` | `<FilterTabs ... />` | Blog uses its own category buttons instead |
| `app/flash-deals/page.tsx:26-27` | Old state for deals and category | Dead code |
| `app/flash-deals/page.tsx:84-98` | Duplicate filter button row | Dead code (the live row is `FilterTabs`) |
| `components/layout/FeaturedCategories.tsx:71` | Old `Card` wrapper | Visual only |
| `components/layout/FeaturedCategories.tsx:73` | Old inner icon wrapper | Visual only |
| `components/layout/Footer.tsx:32-46` | Social icons row | Footer social row is not shown there |
| `components/layout/Footer.tsx:129-146` | Instagram social link | Instagram is hidden |
| `components/layout/Header.tsx:39-44` | Trending keyword list | Trending row is disabled |
| `components/layout/Header.tsx:171-186` | Trending keyword row | Same |
| `components/CartSidebar.tsx:119-208` | Old cart-items wrapper | Dead code |
| `components/layout/HeroSection.tsx:35-37` | Old Material Symbols icon | Visual only |
| `lib/config/site.config.ts:93` | Instagram entry | Instagram is not in the social config |
| `lib/data/Categories.data.ts:249-337` | Entire Gaming Console category tree | `/gaming-console` rewrite has no matching category |
| `app/layout.tsx:17-33` | DM Sans, Inter, Geist Mono fonts | Only Noto Sans Bengali is loaded |

> **বাংলায়:** উপরের ফিচারগুলো কোডে আছে কিন্তু বন্ধ। এগুলোর মধ্যে উল্লেখযোগ্য হলো Wishlist/Compare বাটন, হেডার কার্ট আইকন, হোমের ফ্ল্যাশ ডিল সেকশন এবং Gaming Console ক্যাটাগরি।

### 4-C. Mock / demo data

| File | What is fake or hardcoded |
| --- | --- |
| `lib/data/products.data.ts` | 57 products with prices, stock, ratings, sections |
| `lib/data/Categories.data.ts` | Full category tree, hardcoded product counts (for example 412, 921), PC/CC builder categories |
| `lib/data/brands.data.ts` | 26 brands |
| `lib/data/blogPosts.data.ts` | 5 blog posts; no `content` field, so detail body falls back to the excerpt |
| `lib/data/flashProducts.data.ts` | Old deal data (unused) |
| `lib/data/pillars.data.ts` | 6 trust badges |
| `lib/mocks/category-filters.mock.ts` | Filter names, options, and counts |
| `lib/api/product.api.ts` | In demo mode, flash deals are simply the first 4 products |
| `lib/api/order.api.ts` | `SAVE10`, `WELCOME500`, Dhaka/Chattogram/Rajshahi city list, `TC-98421`, `TC-54320` |
| `lib/api/auth.api.ts` | Any 4-digit OTP is accepted; fake token |
| `lib/api/contact.api.ts` | Fake ticket ID |
| `lib/utils/product-detail.ts` | Generated gallery, spec groups, FAQs, reviews, warranty by category |
| `app/about/page.tsx` | Stats, timeline, team names |
| `app/career/page.tsx` | 4 job openings and benefits |
| `app/faq/page.tsx` | FAQ questions and answers |
| `app/emi-policy/page.tsx` | Bank list and tenures |
| `app/warranty/page.tsx`, `app/returns/page.tsx`, `app/privacy/page.tsx`, `app/terms/page.tsx` | Policy copy |
| `components/layout/HeroSection.tsx` | Marketing copy and USD prices (`$1,899`, `$1,399`, `$1,199`) |
| `components/layout/HurryUpDeals.tsx` | Promo banners with hardcoded links |

### 4-D. Minor quirks

| Quirk | Details / file |
| --- | --- |
| Site URL has a trailing dot | `SITE_CONFIG.url` is `https://jhinternationalbd.com.` in `lib/config/site.config.ts` |
| Wrong Open Graph image | `app/layout.tsx` uses `/icon.png`, but the real file is `public/images/icon.png` |
| Wrong store image | `SITE_CONFIG.stores[0].image` points to `/latest-products/zotac-rtx-5060-amp.webp`; the real file is `public/products/zotac-rtx-5060-amp.webp` |
| Missing category fallback image | `app/category/page.tsx` uses `/images/latest-products/placeholder.webp`, which does not exist |
| Store count mismatch | About/Career say “6 stores”, but `SITE_CONFIG.stores` has only 1 |
| Dead links on home hero | `components/layout/HeroSection.tsx` uses `href="#"` for Explore Builds, Configure Now, Grab Deal, Start Build |
| Dead links in footer | “Our Service Area” links are all `#` |
| Social links are placeholders | Facebook/YouTube/LinkedIn use `#` |
| Dead promo links | `components/layout/HurryUpDeals.tsx` links to `/deals/earbuds` and `/deals/wireless-charger`, which have no page |
| Dead 404 link | `app/not-found.tsx` links to `/shop`, which has no page |
| Invalid featured-category links | `components/layout/FeaturedCategories.tsx` uses slugs like `laptop`, `desktop`, `graphics-card`, `television`, `router`, `monitor`, `printer`, `wifi-cam`; the real slugs are mostly plural/different |
| “IT Solution” label | Header button links to `/flash-deals` |
| Missing `/components/:path*` rewrite | `next.config.ts` rewrites only exact `/components`, while other categories rewrite sub-paths |
| Gaming console rewrite | `/gaming-console` points to a category that is commented out |
| `font-heading` has no token | `app/globals.css` defines `--font-sans` but not `--font-heading`; the DM Sans definition is commented out in `app/layout.tsx` |
| `.env.local` not ignored | `.gitignore` has an empty env section, so real secrets could be committed |
| Wildcard remote images | `next.config.ts` allows any HTTPS image host |
| Default README | `README.md` is still the Next.js template readme |
| No sitemap/robots/manifest | `app/` has no `sitemap.ts`, `robots.ts`, or `manifest.ts` |
| Fixed header spacing | `LayoutWrapper` uses `pt-48`; tall screens may look too empty |
| Flash-deal filter may be empty | Demo flash deals are the first 4 products; tabs like “Accessories” or “Storage” may not match their categories |
| Blog index ignores API | `app/blog/page.tsx` imports `blogPosts` directly |
| Blog posts have no full content | `lib/data/blogPosts.data.ts` has no `content` field; detail pages show the excerpt |
| Wishlist/compare cannot be filled | Product-card add buttons are commented out |
| Compare page link is hidden | Only the commented header icon pointed to `/compare` |
| Favorites link is hidden | Only the user dropdown links to `/favorites` |
| Cart promo code is UI-only | The “Apply” button in `components/CartSidebar.tsx` has no click handler |
| Cart always says shipping is free | The summary shows “Free” even when the free-shipping threshold is not reached |
| Checkout shows client totals | `/checkout` calculates the displayed total on the client; server totals are not shown on `/order-success` |
| Buy Now is COD only | `components/modal/BuyNowModal.tsx` hardcodes `paymentMethod: "cod"` |
| “My Orders” page does not exist | FAQ and Returns mention it, but there is no `app/orders` or account page |
| Unused API exports | `getAllProducts`, `getProductsByBrand`, `getMe`, `updateUser` are exported but not used by any page |
| Hardcoded product counts | Category `productCount` values (412, 921, etc.) do not match the 57 demo products |

> **বাংলায়:** উপরের ছোট সমস্যাগুলো এখনই সাইট ভাঙছে না, কিন্তু লাইভ করার আগে ঠিক করা ভালো। যেমন ভুল ছবির পাথ, `#` লিংক, ৬টি স্টোরের কথা বলা কিন্তু কনফিগে ১টি স্টোর, এবং `.env.local` গিটে চলে যাওয়ার ঝুঁকি।

---

## 5. Where Do I Go to Update What?

### 5.1 Business information

| What you want to change | File to edit |
| --- | --- |
| Shop name, legal name, short name | `lib/config/site.config.ts` |
| Website URL | `lib/config/site.config.ts` → `url` |
| Phone numbers, hotline, hours | `lib/config/site.config.ts` → `contact` |
| Emails (general, careers, privacy) | `lib/config/site.config.ts` → `contact` |
| Head office address | `lib/config/site.config.ts` → `contact.address` |
| Social links | `lib/config/site.config.ts` → `socialLinks` |
| Footer link groups | `lib/config/site.config.ts` → `footerLinks` |
| Store list (address, phone, hours, features, image) | `lib/config/site.config.ts` → `stores` |
| Currency and symbol | `lib/config/site.config.ts` → `currency` |
| Free-shipping threshold and delivery fees | `lib/config/site.config.ts` → `shipping` |
| Storage key prefix | `lib/config/site.config.ts` → `storageKeyPrefix` |

### 5.2 Header, footer, and home page

| What you want to change | File to edit |
| --- | --- |
| Header hotline, hours, search, buttons, user menu | `components/layout/Header.tsx` |
| Category dropdown / mobile category menu | `components/layout/CategoriesSidebar.tsx` |
| Footer layout, payment banner, BCS logo, social icons | `components/layout/Footer.tsx` |
| Home hero copy, prices, promo cards | `components/layout/HeroSection.tsx` |
| Two promo banners and their links | `components/layout/HurryUpDeals.tsx` |
| Trust badges | `lib/data/pillars.data.ts` |
| Featured category tiles and links | `components/layout/FeaturedCategories.tsx` |
| Brand marquee logos | `components/layout/BrandsMarquee.tsx` |
| Home-page section order | `app/page.tsx` |
| Latest/featured/exclusive section titles | `components/layout/HomeProductSection.tsx` and its wrappers |
| Mobile bottom navigation | `components/BottomNav.tsx` |
| Floating phone/WhatsApp buttons | `components/FloatingActionButtons.tsx` |

### 5.3 Catalog and content

| What you want to change | File to edit |
| --- | --- |
| Products, prices, stock, specs, badges, images | `lib/data/products.data.ts` |
| Product TypeScript shape | `lib/data/types.ts` |
| Category tree and product counts | `lib/data/Categories.data.ts` |
| PC Builder categories | `lib/data/Categories.data.ts` → `PC_CATEGORIES` |
| CC Builder categories | `lib/data/Categories.data.ts` → `CC_CATEGORIES` |
| Brands and logos | `lib/data/brands.data.ts` |
| Blog posts (index) | `lib/data/blogPosts.data.ts` |
| Filter groups/options | `lib/mocks/category-filters.mock.ts` |
| Generated product specs/FAQs/reviews/warranty | `lib/utils/product-detail.ts` |
| Image files | `public/products/`, `public/brands/`, `public/images/` |

### 5.4 Commerce rules and demo behavior

| What you want to change | File to edit |
| --- | --- |
| Shipping cities and areas | `lib/api/order.api.ts` → `BD_SHIPPING_CITIES` |
| Demo coupons | `lib/api/order.api.ts` → `MOCK_COUPONS` |
| Demo trackable orders | `lib/api/order.api.ts` → `MOCK_ORDERS` |
| Demo order number format | `lib/api/order.api.ts` → `buildMockOrderNumber()` |
| Demo OTP behavior | `lib/api/auth.api.ts` |
| Contact form subjects | `lib/api/contact.api.ts` → `CONTACT_SUBJECTS` |
| Contact form validation | `components/contact/ContactForm.tsx` |
| Checkout fields and validation | `app/checkout/page.tsx` |
| Payment method list | `app/checkout/page.tsx` (UI) + `lib/api/order.api.ts` (`PaymentMethod` type) |
| Buy Now flow | `components/modal/BuyNowModal.tsx` |
| Order success message | `app/order-success/page.tsx` |
| Track-order demo IDs | `app/track-order/TrackOrderClient.tsx` and `lib/api/order.api.ts` |

### 5.5 Static pages

| What you want to change | File to edit |
| --- | --- |
| About story, stats, values, timeline, team | `app/about/page.tsx` |
| Careers, benefits, job openings | `app/career/page.tsx` |
| Store locator layout | `app/stores/page.tsx` |
| Contact page layout | `app/contact/page.tsx` |
| FAQ categories/questions | `app/faq/page.tsx` |
| EMI banks and steps | `app/emi-policy/page.tsx` |
| Warranty sections | `app/warranty/page.tsx` |
| Returns policy | `app/returns/page.tsx` |
| Privacy policy | `app/privacy/page.tsx` |
| Terms and conditions | `app/terms/page.tsx` |

### 5.6 API, SEO, and technical settings

| What you want to change | File to edit |
| --- | --- |
| Backend base URL | `.env.local` (variable `NEXT_PUBLIC_API_BASE_URL`) |
| API request behavior, auth header, errors | `lib/api/client.ts` |
| Product API calls | `lib/api/product.api.ts` |
| Order/coupon/tracking API calls | `lib/api/order.api.ts` |
| Auth API calls | `lib/api/auth.api.ts` |
| Blog API calls | `lib/api/blog.api.ts` |
| Contact API calls | `lib/api/contact.api.ts` |
| Global SEO metadata | `app/layout.tsx` |
| Per-page SEO metadata | The matching `app/**/layout.tsx` or `page.tsx` |
| Category URL rewrites | `next.config.ts` |
| Remote image hosts | `next.config.ts` → `images.remotePatterns` |
| Global colors, spacing, fonts | `app/globals.css` |
| Loaded fonts | `app/layout.tsx` |
| TypeScript path alias (`@/`) | `tsconfig.json` |
| shadcn aliases | `components.json` |
| Lint rules | `eslint.config.mjs` |
| Formatting rules | `.prettierrc` and `.prettierignore` |

---

## 6. Backend Connection — 3-Step Checklist

### Step 1 — Point the frontend to the backend

1. Create or edit `.env.local` in the project root.
2. Add the base URL:

```env
NEXT_PUBLIC_API_BASE_URL=https://your-backend.example.com/api/v1
```

3. Restart the dev server:

```bash
npm run dev
```

**Important details:**

- `lib/api/client.ts` strips trailing slashes.
- The value must be the part **before** `/products`, `/orders`, `/auth/...`.
- If your backend uses `/api/v1`, include it in the env value.
- Do **not** leave the variable empty if you want live mode.
- Set the same variable in your hosting provider before `npm run build`.
- `NEXT_PUBLIC_*` values are baked into the build.

Checklist:

- [ ] `.env.local` exists and contains `NEXT_PUBLIC_API_BASE_URL=...`
- [ ] The URL ends before `/products`
- [ ] `.env.local` is **not** committed to Git
- [ ] Dev server was restarted
- [ ] The backend is reachable from your browser/network

> **বাংলায়:** `.env.local`-এ ব্যাকএন্ডের বেস URL দিন, যেমন `https://your-backend.com/api/v1`। তারপর ডেভ সার্ভার রিস্টার্ট করুন। URL-এর শেষে `/products` বা `/orders` দেবেন না।

### Step 2 — Match the API contract

Open `API_CONTRACT.md` and compare it with the frontend calls below.

| Frontend function | Endpoint it calls | File |
| --- | --- | --- |
| `queryProducts()` | `GET /products` | `lib/api/product.api.ts` |
| `getProductBySlugOrId()` | `GET /products/{slugOrId}` | `lib/api/product.api.ts` |
| `getRelatedProducts()` | `GET /products/{slugOrId}/related` | `lib/api/product.api.ts` |
| `getLatestProducts()` | `GET /products/latest` | `lib/api/product.api.ts` |
| `getExclusiveDealProducts()` | `GET /products/exclusive-deals` | `lib/api/product.api.ts` |
| `getFeaturedProducts()` | `GET /products/featured` | `lib/api/product.api.ts` |
| `getFlashDealProducts()` | `GET /products/flash-deals` | `lib/api/product.api.ts` |
| `sendOtp()` | `POST /auth/otp/send` | `lib/api/auth.api.ts` |
| `verifyOtp()` | `POST /auth/otp/verify` | `lib/api/auth.api.ts` |
| `logout()` | `POST /auth/logout` | `lib/api/auth.api.ts` |
| `getShippingZones()` | `GET /shipping/zones` | `lib/api/order.api.ts` |
| `validateCoupon()` | `POST /coupons/validate` | `lib/api/order.api.ts` |
| `createOrder()` | `POST /orders` | `lib/api/order.api.ts` |
| `trackOrder()` | `GET /orders/track/{orderId}` | `lib/api/order.api.ts` |
| `getBlogs()` | `GET /blogs` | `lib/api/blog.api.ts` |
| `getBlogBySlug()` | `GET /blogs/{slug}` | `lib/api/blog.api.ts` |
| `submitContact()` | `POST /contact` | `lib/api/contact.api.ts` |

The frontend expects the standard response envelope:

```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

It also expects:

- Errors as `{ success: false, message, errors }` with a non-2xx status.
- Money in BDT numbers.
- Product `id` as `string | number`.
- Auth token saved under `jhinternational_token`.
- Order creation to send **product IDs and quantities only**.
- The server to calculate subtotal, discount, shipping, and total.
- `Product.wattage` for builder components (fallback is 65 if missing).

Backend-side rules that must be implemented from `API_CONTRACT.md`:

1. Validate every product ID.
2. Ignore client prices.
3. Check stock.
4. Calculate subtotal on the server.
5. Apply coupons on the server.
6. Apply shipping: free above the threshold, otherwise ৳79 inside Dhaka / ৳119 outside.
7. Return `orderId`, totals, and `estimatedDelivery`.
8. Use `Idempotency-Key` to avoid duplicate orders.

Checklist:

- [ ] Response envelope matches `{ success, data, meta }`
- [ ] Error envelope matches `{ success, message, errors }`
- [ ] CORS allows the frontend origin
- [ ] Auth token header is `Authorization: Bearer <jwt>`
- [ ] `Product` fields match `lib/data/types.ts`
- [ ] Server calculates all order totals
- [ ] Coupons are validated on the server
- [ ] `wattage` is present for builder products

> **বাংলায়:** `API_CONTRACT.md`-এর সাথে মিলিয়ে দেখুন—response structure, error structure, token header, product fields, এবং অর্ডারের দাম সার্ভারে হিসাব হচ্ছে কিনা। ক্লায়েন্ট থেকে দাম পাঠানো যাবে না।

### Step 3 — Test every live flow

Run these checks with the real backend configured:

**Catalog**

- [ ] Home page loads products and images
- [ ] `/category/...` shows products
- [ ] `/brands` and `/brands/...` work
- [ ] `/search?q=...` returns results
- [ ] `/latest-products` shows new arrivals
- [ ] `/flash-deals` shows deal products
- [ ] `/product/[slug]` opens and related products appear
- [ ] Filters and sorting behave correctly
- [ ] Product images are allowed by `next.config.ts`

**Auth**

- [ ] OTP send works for mobile and email
- [ ] OTP verify returns a token and user
- [ ] Page refresh keeps the user logged in
- [ ] Logout clears the token
- [ ] Protected requests include the bearer token

**Cart and checkout**

- [ ] Add to cart, change quantity, remove, clear
- [ ] Coupon validation works
- [ ] Shipping zones and areas load from `/shipping/zones`
- [ ] Guest OTP checkout works
- [ ] Logged-in checkout works
- [ ] `POST /orders` succeeds
- [ ] Server totals are correct
- [ ] `/order-success` shows the order ID
- [ ] `/track-order` finds the new order
- [ ] Payment redirect works when `paymentUrl` is returned

**Builders**

- [ ] PC Builder categories and products load
- [ ] CC Builder categories and products load
- [ ] Wattage and totals calculate
- [ ] "Add all to cart" works
- [ ] Print pages open and print

**Content**

- [ ] Blog detail loads from the API
- [ ] Contact form submits and shows a ticket ID
- [ ] Static pages still render correctly

**Deploy**

- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm run build` passes
- [ ] Environment variable is set in hosting
- [ ] `.env.local` is not committed
- [ ] Production smoke test passes

> **বাংলায়:** লাইভ মোডে সব ফ্লো একবার করে টেস্ট করুন—প্রোডাক্ট, সার্চ, লগইন OTP, কার্ট, কুপন, অর্ডার, ট্র্যাকিং, বিল্ডার, ব্লগ এবং কন্টাক্ট ফর্ম। শেষে `typecheck`, `lint`, `build` চালিয়ে ডিপ্লয় করুন।

### Known frontend gaps to fix before full live mode

These items still use local/static data even after the backend URL is set:

| Area | Current source | What to do |
| --- | --- | --- |
| Category tree | `lib/data/Categories.data.ts` | Connect `GET /categories` or update the static tree |
| Brand directory | `lib/data/brands.data.ts` | Connect `GET /brands` |
| Store locator | `SITE_CONFIG.stores` | Connect `GET /stores` |
| Blog index | `lib/data/blogPosts.data.ts` | Use `getBlogs()` |
| Filter facets | `lib/mocks/category-filters.mock.ts` | Use the API `filters` data |
| PC/CC builder categories | `PC_CATEGORIES` / `CC_CATEGORIES` | Connect the builder endpoints from `API_CONTRACT.md` |
| Checkout total display | Client calculation | Display the server-returned total |
| Flash deal collection | First 4 products in demo | Ensure `/products/flash-deals` returns real deals |

---

**Final note:** This guide is a map, not a rulebook. When a file changes, update the matching line in sections 2, 3, and 5 so the next person does not have to guess.
