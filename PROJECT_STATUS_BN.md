# JH International Frontend — প্রজেক্ট স্ট্যাটাস (বাংলা)

_শেষ আপডেট: 2026-12-17_

এই ডকুমেন্টটি JH International (Next.js App Router) ফ্রন্টএন্ডের বর্তমান লাইভ API ইন্টিগ্রেশন স্ট্যাটাস, সেটআপ নিয়ম, ঝুঁকি/নোট এবং পরবর্তী কাজের রোডম্যাপ সহজ বাংলায় সংক্ষেপে রাখে।

## ১) এখন প্রজেক্ট কীভাবে চলছে (Live vs Mock)

### ডিফল্ট মোড: Live API
- ফ্রন্টএন্ড এখন **ডিফল্টভাবে Live API** ব্যবহার করে।
- `.env.local` এ সেট করুন:

```env
NEXT_PUBLIC_API_BASE_URL=https://app.nextgenitsolutionbd.com/api/v1
# Development only: set to "mock" to use local demo data instead of the live API (forbidden in production)
NEXT_PUBLIC_DATA_MODE=
```

- `NEXT_PUBLIC_DATA_MODE` ফাঁকা/`live` থাকলে লাইভ API কল হবে।
- `NEXT_PUBLIC_DATA_MODE=mock` শুধু **development/test** এ কাজ করবে (লোকাল ডেমো/মক ডাটা দেখাবে)।
- **Production এ mock সম্পূর্ণ নিষিদ্ধ।** `NODE_ENV=production` এবং `NEXT_PUBLIC_DATA_MODE=mock` হলে অ্যাপ ইচ্ছাকৃতভাবে এরর দেবে (সাইলেন্টলি মক ডাটায় fallback করবে না)।
- `NEXT_PUBLIC_API_BASE_URL` না থাকলে লাইভ মোডে সাইলেন্ট ফলব্যাক হবে না; স্পষ্ট এরর দেখাবে (কনফিগ ঠিক করতে হবে)।

### ডেভেলপার ইন্ডিকেটর
- ডেভেলপমেন্টে mock মোড চালু থাকলে পেজের উপরে একটি ছোট ব্যানার দেখাবে: `DEV MOCK DATA MODE — Live backend API is bypassed`।

## ২) ব্যাকএন্ড API বর্তমান স্ট্যাটাস (লাইভ বেস URL)

বেস URL: `https://app.nextgenitsolutionbd.com/api/v1`

| API | স্ট্যাটাস | ফ্রন্টএন্ড ব্যবহার |
|---|---|---|
| `GET /products` | ✅ কাজ করছে (200) | প্রোডাক্ট লিস্টিং/হোম/সার্চ/কালেকশন fallback (bounded `per_page`) |
| `GET /products/{slug}` | ✅ কাজ করছে (200) | প্রোডাক্ট ডিটেইল পেজ |
| `GET /product-categories` | ✅ কাজ করছে (200) | ক্যাটেগরি লিস্টিং (`/category`) |
| `GET /product-categories/{slug}` | ✅ কাজ করছে (200) | ক্যাটেগরি রিজলভ (API helper প্রস্তুত) |
| `GET /product-categories/{slug}/products` | ✅ কাজ করছে (200) | ক্যাটেগরি/সাবক্যাটেগরি প্রোডাক্ট লিস্টিং, related products |
| `POST /contact` | ✅ কাজ করছে (200/201 expected) | কন্টাক্ট ফর্ম সাবমিট |
| `POST /orders` | ✅ কাজ করছে (রুট আছে) | চেকআউট অর্ডার তৈরি (payload schema ব্যাকএন্ডের সাথে যাচাই প্রয়োজন) |
| `POST /coupons/validate` | ✅ কাজ করছে (রুট আছে) | কুপন ভ্যালিডেশন (422 হলে UI ক্র্যাশ করবে না, invalid হিসেবে দেখাবে) |
| `POST /auth/otp/send` | ❌ 404 (এখনো নেই) | OTP পাঠানো (লাইভে এন্ডপয়েন্ট না থাকলে স্পষ্ট মেসেজ দেখাবে) |
| `POST /auth/otp/verify` | ❌ 404 (এখনো নেই) | OTP যাচাই (লাইভে এন্ডপয়েন্ট না থাকলে স্পষ্ট মেসেজ দেখাবে) |
| `GET /auth/me` | ❌ 404 (এখনো নেই) | সেশন ইউজার রিড (লাইভে এন্ডপয়েন্ট না থাকলে এরর হতে পারে) |
| `POST /auth/logout` | ❌ 404 (এখনো নেই) | সার্ভার লগআউট (লাইভে এন্ডপয়েন্ট না থাকলে এরর হতে পারে) |
| `GET /shipping/methods` | ❌ 404 (এখনো নেই) | শিপিং মেথড (এখন fallback কনফিগ ব্যবহার হচ্ছে) |
| `GET /shipping/zones` | ❌ 404 (এখনো নেই) | শিপিং জোন (এখন fallback BD জোন/এরিয়া ব্যবহার হচ্ছে) |
| `GET /orders/track/{orderNumber}` | ❌ 404 (এখনো নেই) | অর্ডার ট্র্যাকিং (লাইভে mock order দেখাবে না; API কল করবে) |
| `GET /brands` / `GET /brands/{slug}` | ❌ 404 (এখনো নেই) | ব্র্যান্ড ডাটা (এখনও লোকাল ডাটা/প্রোডাক্ট ফিল্টার নির্ভর) |
| `GET /filter-options` | ❌ 404 (এখনো নেই) | ফিল্টার অপশন (এখনও লোকাল/derived ফিল্টার) |
| `GET /products/featured` | ❌ 404 (এখনো নেই) | Featured collection (fallback: `/products?per_page=6`) |
| `GET /products/latest` | ❌ 404 (এখনো নেই) | Latest collection (fallback: `/products?per_page=6`) |
| `GET /products/exclusive-deals` | ❌ 404 (এখনো নেই) | Exclusive deals (fallback: `/products?per_page=6`) |
| `GET /products/flash-deals` | ❌ 404 (এখনো নেই) | Flash deals (fallback: `/products?per_page=6`) |
| `GET /products/{id}/related` | ❌ 404 (এখনো নেই) | Related products (fallback: category products, তারপর `/products`) |
| `GET /blogs` / `GET /blogs/{slug}` | ❌ 404 (এখনো নেই) | ব্লগ (mock ডাটা/এন্ডপয়েন্ট রেডি; লাইভে এন্ডপয়েন্ট লাগবে) |
| `GET /builders/pc/components` | ❌ 404 (এখনো নেই) | PC builder (এখনও লোকাল ডাটা) |
| `GET /builders/cc/components` | ❌ 404 (এখনো নেই) | CC builder (এখনও লোকাল ডাটা) |

### ব্যাকএন্ড ডেপ্লয় হলে ফ্রন্টএন্ডে যেখানে আপডেট লাগবে
- **Auth OTP**: `lib/api/auth.api.ts` এর endpoint/response mapping যাচাই/অ্যাডজাস্ট করতে হবে।
- **Shipping**: `lib/api/order.api.ts` এর `getShippingZones()` কে `/shipping/methods` (বা চূড়ান্ত endpoint) এ সুইচ করতে হবে।
- **Track Order**: `lib/api/order.api.ts` এর `trackOrder()` response shape (OrderDetails) ব্যাকএন্ডের সাথে মিলিয়ে অ্যাডাপ্টার লাগতে পারে।
- **Featured/Latest/Exclusive/Flash/Related**: `lib/api/product.api.ts` এর TODO fallback গুলোকে নির্দিষ্ট endpoint এ বদলাতে হবে।
- **Brands/Filters/Blogs/Builders**: আলাদা adapter + page wiring লাগবে (বর্তমানে fallback/mock/local)।

## ৩) এই আপডেটে কী পরিবর্তন করা হয়েছে

- `lib/api/client.ts`: strict env guard (`DATA_MODE`, `isMockMode()`), production-এ mock নিষিদ্ধ, API base URL না থাকলে স্পষ্ট এরর, Laravel pagination-friendly `ApiResponse/PaginationMeta` সাপোর্ট।
- `.env.example`: লাইভ base URL + `NEXT_PUBLIC_DATA_MODE` ডকুমেন্ট করা হয়েছে।
- `components/MockModeBanner.tsx` + `LayoutWrapper.tsx`: dev-only mock banner দেখায়।
- `lib/api/adapters/product.adapter.ts`: লাইভ Laravel প্রোডাক্ট DTO -> UI `Product` অ্যাডাপ্টার (safe defaults, image/gallery/rating/specs/stock mapping)।
- `lib/api/adapters/category.adapter.ts` + `lib/api/category.api.ts`: লাইভ ক্যাটেগরি DTO -> UI `Category` ম্যাপিং।
- `lib/api/product.api.ts`: `per_page` ব্যবহার, `search` param, লাইভে `/products` ও `/product-categories/{slug}/products` ব্যবহার, ডিটেইল/রিলেটেড/কালেকশন fetch bounded (৬/সীমিত), DTO adapter ব্যবহার।
- `app/category/page.tsx` + `app/category/[...slug]/page.tsx`: লাইভ ক্যাটেগরি API ব্যবহার।
- `lib/api/contact.api.ts`: লাইভ payload Laravel ফরম্যাটে (`name`) পাঠানো এবং response safe parse।
- `lib/api/order.api.ts`: কুপন 422 হলে checkout ক্র্যাশ না করে invalid রেসপন্স; shipping zones 404 fallback; track order লাইভে mock serve করে না।
- `lib/api/auth.api.ts`: লাইভ মোডে mock token দেয় না; OTP endpoint 404 হলে স্পষ্ট মেসেজ।
- লাইভ ডাটা রুটগুলোতে `export const dynamic = "force-dynamic"` যোগ করা হয়েছে (build-time stale data/CI offline issue কমাতে): `app/page.tsx`, `app/category/page.tsx`, `app/category/[...slug]/page.tsx`, `app/brands/[brandName]/page.tsx`, `app/latest-products/page.tsx`, `app/search/page.tsx`, `app/product/[slug]/page.tsx`, `app/flash-deals/page.tsx`।

## ৪) সিকিউরিটি ও টেকনিক্যাল নোট

- **কোনো `dangerouslySetInnerHTML` ব্যবহার করা হয়নি।** ব্যাকএন্ড `description` HTML থাকলে `stripHtmlToParagraphs()` দিয়ে ট্যাগ/এনটিটি সরিয়ে plain text paragraph বানানো হয় (XSS ঝুঁকি কমাতে)।
- **No silent mock fallback in production.** Production এ সবসময় লাইভ API।
- **Bounded fetch:** হোম/কালেকশন fallback এ `per_page: 6` ব্যবহার করা হয়েছে; সব প্রোডাক্ট এনে তারপর JS filter করা হয়নি।
- **`force-dynamic`:** লাইভ ডাটা রুটগুলো build-time এ freeze না হয় এবং backend offline থাকলেও build ভাঙার ঝুঁকি কমাতে যোগ করা হয়েছে।
- **Type safety:** নতুন কোডে `any`/ts-ignore ব্যবহার করা হয়নি।

## ৫) ব্যাকএন্ড ডেভেলপারদের জন্য ফিক্স/রিকোয়েস্ট (গুরুত্বপূর্ণ)

1. **`APP_DEBUG=false`** প্রোডাকশনে অবশ্যই করুন (সিকিউরিটি)।
2. API 404 রেসপন্স JSON ফরম্যাটে দিন (সейчас HTML 404 পাওয়া যায়)।
3. `POST /orders` এর চূড়ান্ত payload schema ডকুমেন্ট করুন (items, customer, shipping/payment fields) এবং frontend এর সাথে মিলিয়ে নিন।
4. Product API তে দরকারি ফিল্ড স্ট্যাবিলাইজ করুন: `rating`, `reviews_count`/`reviewsCount`, `specs/specifications` (structured), `stock`/`in_stock` consistency।
5. Auth/Shipping/Tracking/Collections (featured/latest/exclusive/related) endpoint গুলো ডেপ্লয় করুন (উপরে 404 তালিকা দেখুন)।
6. CORS/HTTPS কনফিগ নিশ্চিত করুন যাতে `https://...` frontend থেকে API কল স্থিরভাবে কাজ করে।

## ৬) পরবর্তী কাজ (Next Steps)

- ব্যাকএন্ডের 404 endpoint গুলো আসলে সেগুলোর জন্য adapter + wiring সম্পূর্ণ করা।
- Product listing এ server-side pagination/meta UI (Laravel `meta.current_page/last_page`) যুক্ত করা।
- Auth সেশন (real token) + protected order create flow ব্যাকএন্ডের সাথে এন্ড-টু-এন্ড টেস্ট।
- Brand/filter/blog/builder endpoint লাইভ হলে mock/local fallback কমিয়ে লাইভে নেয়া।

## 18) এই পাস আপডেট (Live GET wiring + Product Variants + Brand/Filter/Builder GET adapters)

### Live GET curl verification (base: configured `NEXT_PUBLIC_API_BASE_URL` = `https://app.nextgenitsolutionbd.com/api/v1`, no `.env` printed)
| Endpoint | Live status | Notes |
|---|---:|---|
| `GET /products` | 200 | Paginated `{data,links,meta}`; product keys include `category/subcategory/brand` (string), `price_range`, `stock_quantity`, `in_stock`, `product_type`, `spec_list/specifications/specs/variants` (currently empty/null in sample) |
| `GET /products/featured` | 200 | Same product shape, works |
| `GET /products/latest` | 200 | Same product shape, works |
| `GET /products/exclusive-deals` | 200 | Works (empty `data` currently) |
| `GET /products/{slug}` | 200 | Detail works; includes `gallery[]`, `description` HTML, `spec_list/specifications/variants` arrays, `availability` (null in sample), `stock_quantity` |
| `GET /products/{slug}/related` | 200 | Works (empty `data` for sample) |
| `GET /product-categories?with_counts=1` | 200 | `products_count` present (nested children also have counts) |
| `GET /product-categories/{slug}` | 200 | Works |
| `GET /product-categories/{slug}/products` | 200 | Works |
| `GET /brands?with_counts=1` | 200 | Returns `image`, `banner_image`, `products_count` |
| `GET /filters` | 200 | Returns `{price{min,max,brackets}, availability[], brands[{name,count}], specs[]}` |
| `GET /filters?category={slug}` | 200 | Works |
| `GET /search?q=intel` | 200 | Works |
| `GET /search?q=a` | 302 redirect | Live server redirects short/1-char `q=a` to site root (unsafe for frontend fetch). Guarded in code (see below). |
| `GET /builders/pc/categories` | 404 | Not deployed on live server yet |
| `GET /builders/cc/categories` | 404 | Not deployed on live server yet |
| `GET /builders/pc/components` | 404 | Not deployed on live server yet |
| `GET /builders/cc/components` | 404 | Not deployed on live server yet |

### এই পাসে কী wired/implemented হলো
- **Product adapter hardened (`lib/api/adapters/product.adapter.ts`):**
  - `spec_list[]` (`{name,slug,value:string|string[],unit}`) + legacy `specifications[]` (`{key,value,group_name}`) দুটোই support করে।
  - `spec_list` থেকে `specGroups` ("Key Specifications") + quick `specs[]` bullets বানায়; array value `join(", ")` করে এবং `unit` append করে।
  - `variants[]` mapped (`stock_quantity -> stockQuantity`, `price` number fallback, `options/attributes` support, `image/sku` support)।
  - `availability` label mapping added (`In stock/Out of stock/Pre-order/Upcoming` -> internal stock enum) + `stock_quantity` fallback।
  - category/subcategory/brand object-or-string shape safe; `gallery` + `gallery_images` merge; HTML description stripped safely.
- **Types updated (`lib/data/types.ts`):** `ProductVariant`, `ProductSpecListItem`; `Product` এ `productType`, `stockQuantity`, `variants`, `specList`, `priceRange`; `Brand` এ `bannerImage`.
- **Product detail variant UI (`components/product-detail/ProductDetailView.tsx`):** variant options render, selected variant price/stock/SKU/image switch, out-of-stock variant disable, selected variant cart/buy-now payload এ `variantId/variantName/price/image` যায়।
- **Cart variant-aware (`hooks/useCartState.ts`, `components/CartSidebar.tsx`):** cart identity now `id + variantId`; `addToCart/addMultiple/remove/updateQuantity` variant-safe; cart line shows variant name; composite key `${id}-${variantId}`।
- **Brands GET wired:** `lib/api/adapters/brand.adapter.ts` + `lib/api/brand.api.ts` (`GET /brands?with_counts=1`, 404 হলে static fallback with warning). `app/brands/page.tsx` server component + `components/BrandDirectoryClient.tsx` (no logo filter; initials fallback). `app/brands/[brandName]/page.tsx` live brand lookup.
- **Filters GET wired:** `lib/api/adapters/filter.adapter.ts` + `lib/api/filter.api.ts` (`GET /filters?category=...`, live 200 -> adapted; 404 হলে mock fallback with warning). `ProductListing` now accepts optional `filterGroups` prop; category/brand/search pages pass live filters.
- **Categories:** `GET /product-categories?with_counts=1` wired and adapter maps `products_count`.
- **Search hardened (`lib/api/product.api.ts`, `app/search/page.tsx`):** empty `q` does NOT call `/search` (falls back to normal product listing). `q` length `<2` avoids the live 302-redirect bug observed for `/search?q=a` by using normal product query path; normal searches (`q>=2`) use real `GET /search`.
- **Related products:** prefers live `GET /products/{slug}/related` (200 now), then category fallback, then generic fallback.
- **Builder GET services:** `lib/api/builder.api.ts` added for `getBuilderCategories/getBuilderComponents` (`pc|cc`). Live endpoints currently 404, so service logs warning and falls back safely (categories fallback/local config, components fallback empty -> caller uses category products). PC/CC choose pages now attempt builder components endpoint first, then fallback to existing category product fetch (no crash).

### Explicitly NOT done (rule-compliant)
- কোনো `POST/PATCH` order/auth/contact/coupon/compatibility mutation flow implement/change করা হয়নি।
- `.env` / `.env.local` read/print/edit করা হয়নি।
- Existing layouts (home 6-col compact, listing 4-col add+buy-now, flipped product detail) preserve রাখা হয়েছে।

### Verification (this pass, after final edit)
- `npm run typecheck` ✅ (pass)
- `npm run lint` ✅ (0 errors; 6 pre-existing warnings in unrelated layout/footer files)
- `npm run build` ✅ (pass; `/search`, `/category/[...slug]`, `/brands/[brandName]`, product pages dynamic as expected)

### Open / next
- Backend deploy হলে `/builders/*` live 404 gone হবে; current adapter already 1-line-ready fallback pattern এ আছে।
- `/search?q=a` live 302 server-side issue backend-এ fix হওয়া দরকার (frontend guard আছে)।
- Backend এ real variant product + populated `spec_list/specifications/availability` আসলে UI already ready; শুধু live data verify বাকি।
- Orders/Auth OTP/Shipping/Coupon/Contact/PC-CC compatibility POST flows intentionally untouched (next scoped pass)।
## 19) এই পাস আপডেট (Homepage collection GET wiring + Live categories + fallback/image/filter fix)

### কী পরিবর্তন হয়েছে
- **Homepage collection endpoints এখন লাইভে যুক্ত (GET only):**
  - `getLatestProducts()` → `GET /products/latest?per_page=6`
  - `getFeaturedProducts()` → `GET /products/featured?per_page=6`
  - `getExclusiveDealProducts()` → `GET /products/exclusive-deals?per_page=6`
  - Mock mode (`NEXT_PUBLIC_DATA_MODE=mock`, dev-only) এ আগের bundled demo data behavior অপরিবর্তিত।
- **Header/Sidebar-এ লাইভ ক্যাটাগরি যুক্ত:**
  - `app/layout.tsx` (server) এখন `getCategories()` fetch করে `LayoutWrapper -> Header -> CategoriesSidebar` এ পাঠায়।
  - `lib/api/category.api.ts` এ live fetch-এ `next: { revalidate: 60 }` যোগ করা হয়েছে, যাতে static routes-ও build-time এ ভেঙে না পড়ে এবং ক্যাটাগরি ৬০ সেকেন্ড পর রিফ্রেশ হয়।
  - Live mode-এ API খালি অ্যারে দিলে আর silently static categories fallback হবে না; layout-এ safe `catch` আছে যাতে category API down হলেও shell render ভেঙে না পড়ে (error log হবে, categories prop `undefined` হলে sidebar bundled fallback দেখাবে)।
- **ভাঙা placeholder ইমেজ ফিক্স:**
  - `lib/api/adapters/product.adapter.ts` এ `/products/placeholder.jpg` (public-এ ফাইল ছিল না) → `/images/icon.png` করা হয়েছে।
  - `app/layout.tsx` এর OpenGraph/Twitter image `/icon.png` → `/images/icon.png` করা হয়েছে।
- **Live filter fallback fix (`lib/api/filter.api.ts`):**
  - Live mode-এ `/filters` 200 কিন্তু minimal/empty shape দিলে আর fake mock monitor brands (AOC/BenQ ইত্যাদি) inject হবে না; এখন adapted result-ই return হয়।
  - শুধু `/filters` endpoint missing হলে (404) mock filter fallback থাকবে (UI usable রাখতে)।
- **Minor cleanup:** `CategoriesSidebar.tsx` এর unused `isHovered` variable সরানো হয়েছে।
- **`/returns` route চেক:** `app/returns/` সঠিক জায়গায় আছে; `app/order-success/returns/` পাওয়া যায়নি (কোনো restore প্রয়োজন হয়নি)।

### যাচাইকরণ (এই পাস)
- `rg -n "placeholder.jpg" app components lib` → কোনো ম্যাচ নেই।
- `npm run typecheck` ✅
- `npm run lint` ✅
- `npm run build` ✅ (`/returns` route build output-এ আছে)

### পরের ধাপ (Next)
- ব্রাউজারে লাইভ GET flow টেস্ট: home collections (latest/featured/exclusive), category pages, header/sidebar categories, product detail/gallery, filter sidebar।
- POST API গুলো খালি `{}` / minimal payload দিয়ে নিরাপদ ৪২২ probe করে verify করা (Orders, Auth OTP, Coupons, Contact, PC Compatibility) — কোনো production-destructive POST mutation নয়।
- `/filters` live response minimal হলে UI-তে empty-state/message polish (optional)।

## 20) এই পাস আপডেট (Phase 1: Orders/Checkout/Track + OTP/AuthModal cleanup)
- `POST /orders` এখন লাইভে `stellar-api-docs.md` অনুযায়ী payload পাঠায় (`customer_name`, `customer_phone`, `delivery_area`, `delivery_address`, `items[].product_id/variant_id/qty`) এবং ক্লায়েন্ট কখনো authoritative price পাঠায় না।
- Checkout-এ Guest OTP ফ্লো সরানো হয়েছে; অর্ডার পাবলিকভাবে করা যায়। 422 হলে ফিল্ড এরর/মেসেজ UI-তে দেখানো হয়।
- `trackOrder` এখন ফোন নম্বর বাধ্যতামূলক (`/orders/track/{orderNumber}?phone=...`) করে কল করে; ট্র্যাক পেজে Order ID + Phone input আছে এবং `pending` হলে ইনলাইন কনফার্মেশনের সাথে Cancel ফ্লো আছে (কোনো `window.confirm` নেই)।
- `order-success` পেজ `order` + `phone` থাকলে ট্র্যাক লিংকে ফোনসহ পাঠায় যাতে ট্র্যাকিং অটো লোড হয়।
- `BuyNowModal` থেকে OTP ধাপ সরানো হয়েছে; সরাসরি অর্ডার, `variantName` দেখানো হয়, 422/এরর ইনলাইন, সাকসেসে ট্র্যাক লিংকে ফোনসহ যায়।
- `AuthModal`-এ ভাঙা OTP স্টেপের বদলে “Email/Password ব্যাকএন্ডে আসছে” নোটিশ + `/track-order` লিংক দেখানো হয় (ফেক লগইন/মৃত API কল নেই)।
- `APP_DEBUG=true` থাকলে প্রোডে সিকিউরিটি ঝুঁকি থাকে — ব্যাকএন্ড টিমকে `APP_DEBUG=false` রাখতে বলুন।

## 21) এই পাস আপডেট (Phase 2: Blogs + Company Settings live integration)

### কী করা হয়েছে
- **Blogs API (GET only, `stellar-api-docs.md` §7):**
  - `lib/api/adapters/blog.adapter.ts` যোগ করা হয়েছে: `LiveBlogCategoryDto/LiveBlogDto` → `BlogCategory/BlogPost` mapping।
  - `adaptLiveBlog` এখন `author_name`, `published_date|published_at`, `read_time/read_time_minutes`, `is_featured`, `badge`, category (object/string) ম্যাপ করে।
  - `content` HTML কখনো raw render করা হয়নি; `stripHtmlToParagraphs()` দিয়ে safe plain-text paragraphs বানানো হয়।
  - `image` null/relative/broken হলে `/images/icon.png` fallback।
  - detail response-এ root-level `related_blogs[]` (বা fallback `data.related_blogs`) + `related_products[]` (`adaptLiveProductList`) support করা হয়েছে।
- **`lib/api/blog.api.ts` আপডেট:**
  - `getBlogCategories()` live mode-এ `GET /blogs/categories`; mock mode-এ bundled posts থেকে derive।
  - `getBlogs()` live mode-এ `GET /blogs` (`category, search, featured, sort, per_page, page`) params পাঠায়।
  - `getBlogBySlug()` live mode-এ `GET /blogs/{slug}`; 404 → `undefined` (notFound flow safe)।
- **Blog UI wiring:**
  - `app/blog/page.tsx` এখন async server component (`force-dynamic`) এবং `getBlogs` + `getBlogCategories` parallel fetch করে।
  - interactive UI আলাদা করা হয়েছে `components/blog/BlogListClient.tsx` এ (search/category filter client-side)।
  - empty live blog list হলে clean empty state দেখায় (crash নয়)।
  - `app/blog/[slug]/page.tsx` live article paragraphs, related blogs, এবং `relatedProducts` থাকলে `ProductCard variant="compact"` grid দেখায়।
- **Company Settings (`GET /company-settings`, §8):**
  - `lib/api/settings.api.ts` যোগ: DTO + `ResolvedCompanySettings` + `mergeCompanySettings` + `getCompanySettings()` (mock defaults, live fetch revalidate 60s, layout-safe fallback)।
  - null/empty live fields `SITE_CONFIG` defaults দিয়ে merge হয় (blank phone/address/email/map দেখাবে না)।
  - `map_url` শুধুমাত্র `https://www.google.com/maps/embed` দিয়ে শুরু হলে iframe-এ ব্যবহার হয়; না হলে safe default embed থাকে।
- **Wiring:**
  - `app/layout.tsx` → `LayoutWrapper` → `Header/Footer` এ `companySettings` pass করা হয়েছে (hotline/phones/email/hours/address dynamic)।
  - `app/contact/page.tsx` server component (`force-dynamic`) হয়ে live company settings দিয়ে hotline/email/address/map render করে।
  - `Footer`-এর unused `LogoImage`/`socialIcons` cleanup করা হয়েছে।
- **Tests:** `tests/blog-settings-adapter.test.ts` যোগ (blog adapter + company settings merge/map-url safety)।

### স্পষ্টভাবে করা হয়নি (Phase boundary)
- Orders/Checkout/Auth/Builder mutation বা builder wiring এই পাসে স্পর্শ করা হয়নি (Builders = Phase 3B)।
- `.env/.env.local` দেখা/এডিট করা হয়নি।

## 22) এই পাস আপডেট (Phase 3A: Homepage Brand/Category live wiring)

### কী করা হয়েছে
- **`app/page.tsx` (Server Component):** `getBrands()` এবং `getCategories()` এখন হোমপেজে লাইভ API থেকে আনা হয়। প্রোডাক্ট ফেচের আগের `Promise.all` আচরণ অপরিবর্তিত (প্রোডাক্ট ফেচ ফেল করলে পেজ আগের মতোই fail হয়)। নতুন ফেচগুলো `Promise.allSettled` দিয়ে করা হয়েছে — `/product-categories` বা `/brands` ট্রানজিয়েন্টলি ব্যর্থ হলে সংক্ষিপ্ত `console.warn` লগ হয়, এবং localStorage/static fallback না দিয়ে খালি অ্যারে (`[]`) পাঠানো হয়, ফলে পুরো হোমপেজ 500 হয়ে যায় না।
- **`components/layout/FeaturedCategories.tsx`:** হার্ডকোডেড ১৪টি ক্যাটেগরি সরানো হয়েছে। এখন `{ categories }: { categories: Category[] }` prop নেয়, শুধু টপ-লেভেল ক্যাটেগরি `slice(0, 14)` দেখায়, খালি লিস্টে `null` রিটার্ন করে (ফাঁকা সেকশন হেডিং দেখায় না), প্রতিটি আইটেম `/category/{slug}` এ লিংক করে, key `category.id || category.slug`, এবং আইকন না থাকলে `FaTag` fallback দেখায়। RSC boundary ভাঙা হয়নি (কোনো `"use client"` নেই; `IconType` ফাংশন সার্ভারেই render হয়)। `page-shell`, টাইপোগ্রাফি, `lg:grid-cols-7` গ্রিড অপরিবর্তিত।
- **`components/layout/BrandsMarquee.tsx`:** হার্ডকোডেড ব্র্যান্ড অ্যারে সরানো হয়েছে। এখন `{ brands }: { brands: Brand[] }` prop নেয়, খালি লিস্টে `null` রিটার্ন করে। ছোট লিস্টে `.animate-marquee` (keyframe `-50%`) এর জন্য `baseTrack` কে কমপক্ষে ১০ আইটেম পর্যন্ত পুনরাবৃত্তি করে তারপর দুইটি অভিন্ন হাফে ডুপ্লিকেট করা হয় (`[...baseTrack, ...baseTrack]`) — সিমলেস লুপ নিশ্চিত হয়। প্রতিটি কার্ড `/brands/{slug}` এ `aria-label` সহ লিংক করা হয়; key `${brand.id || brand.slug}-${index}`। লোগো না থাকলে (Missing/খালি/whitespace-only) কোনো `undefined` `Image` `src` যায় না — পরিবর্তে কেন্দ্রে brand নামের টাইপোগ্রাফিক fallback দেখায়; লোগো থাকলে প্যাডেড কন্টেইনারে `max-w-[80%] object-contain` ইমেজ (ওয়াইড লোগো `w-44` কার্ডে overflow করে না)। "View All Brands" লিংক `/brands` এ অপরিবর্তিত।
- **Tests:** `tests/home-sections.test.ts` যোগ করা হয়েছে (শুধু pure helper ফাংশন; নতুন কোনো প্যাকেজ/npm install নেই) — খালি অ্যারে, ১৪-আইটেম ক্যাপ, ছোট/বড় ব্র্যান্ড লিস্টে ম্যারকুই ট্র্যাক, এবং missing/খালি/whitespace লোগো ফলব্যাক কভার করে। বর্তমান Vitest setup `environment: "node"` + adapter-টেস্ট কনভেনশন, তাই React কম্পোনেন্ট render টেস্ট (jsdom/testing-library) যোগ করা হয়নি।

### যাচাইকরণ (এই পাস)
- `npm test` ✅
- `npm run typecheck` ✅ (`strict: true`; কোনো `any`/`@ts-ignore`/`@ts-expect-error` নেই)
- `npm run lint` ✅
- `npm run build` ✅

## 23) এই পাস আপডেট (Phase 3B: PC/CC Builder live wiring + fallback/bug fixes)

### কী করা হয়েছে
- **`lib/api/builder.api.ts`:**
  - `BuilderCategorySummary` তে optional `required?: boolean` যোগ করা হয়েছে (local fallback-এ `PC_CATEGORIES/CC_CATEGORIES` থেকে populate হয়)।
  - `getBuilderCategories(type)` live mode-এ `/builders/{type}/categories` ব্যবহার করে; `404`, empty/invalid payload, বা transient error হলে local fallback categories দেয় (builder page 500 হবে না)।
  - `getBuilderComponents(type, categorySlug)` live mode-এ `/builders/{type}/components?category=...` ব্যবহার করে; payload product-shaped না হলে `[]` দেয়, এবং `404/422`/unexpected error হলে `[]` রিটার্ন করে যাতে choose page নিরাপদে `getProductsByCategory([slug])` fallback নিতে পারে।
  - `checkPcCompatibility(componentIds)` যোগ করা হয়েছে (PC only): valid positive integer IDs filter করে; valid ID না থাকলে network call ছাড়াই safe empty compatible result দেয়; `POST /builders/pc/compatibility` body `{ components: validIds }` পাঠায়।
  - Compatibility response unwrapped shape (`{ compatible, errors, warnings, estimated_watt, total_price }`) এবং defensive wrapped `{ data: ... }` shape দুটোই handle করে; `errors/warnings` string-array normalize করে।
- **Builder state hooks (`hooks/usePcBuilderState.ts`, `hooks/useCcBuilderState.ts`):**
  - `localStorage.getItem(...) || "[]"` bug ঠিক করা হয়েছে → `"{}"`.
  - JSON parse guard: শুধুমাত্র plain non-null non-array object accept করে, অন্য কিছু হলে `{}`।
  - Wattage bug ঠিক: 0 selected items হলে `0W`; 1+ selected items হলে base `75W + sum(item.wattage)`.
  - Pure helper export (`parse*BuilderBuild`, `calculate*BuilderWattage`) যোগ করা হয়েছে যাতে node Vitest-এ logic test করা যায়।
- **RSC-safe builder UI split:**
  - `app/pc-builder/page.tsx` server component (`force-dynamic`) এখন `getBuilderCategories("pc")` fetch করে এবং serializable `categories` prop দিয়ে `PcBuilderClient` render করে (try/catch fallback local PC categories)।
  - `app/pc-builder/PcBuilderClient.tsx` client component: icon/required client-side slug/id map থেকে resolve করে (unknown live category -> `FaMicrochip` / `false`)। `IconType` function RSC boundary cross করে না।
  - Slot key alignment: `slotKey = category.id ? String(category.id) : category.slug` (পুরনো localStorage keys যেমন `CPU-Cooler`, `gpus`, `psus`, `casings` কাজ করে; future live slug/id-ও কাজ করবে)।
  - PC compatibility UI: selected build থেকে valid numeric IDs নিলে >=2 হলে 250ms debounce + stale-response ignore/AbortController দিয়ে compatibility check; error/422/abort হলে banner clear করে degrade gracefully (builder ভাঙে না)। Compatible/warnings/errors/estimated watt banner দেখায়।
  - `app/cc-builder/page.tsx` server component + `app/cc-builder/CcBuilderClient.tsx` একই pattern (CC categories, slot key/icon/required fallback, কোনো fake CC compatibility call নেই)।
- **Choose pages:**
  - `app/pc-builder/choose/page.tsx` ও `app/cc-builder/choose/page.tsx` এখন `id` বা `slug` দুটো দিয়েই local category match করে।
  - Local match না পেলে live `getBuilderCategories(type)` (try/catch) থেকে name/slug resolve করার চেষ্টা করে; তারপর `getBuilderComponents` -> empty হলে `getProductsByCategory([productSlug])` fallback।
- **Print pages:**
  - `app/pc-builder/print/page.tsx` currency bug fix: `$` → `৳` (item price + total)।
  - PC/CC print pages এখন `cat.id` বা `cat.slug` key দিয়ে item খুঁজে; static list-এ না থাকা live-only slot keys ও `extraItems` হিসেবে print table-এ দেখায় (selection হারাবে না)।
- **Tests:** `tests/builder.api.test.ts` যোগ করা হয়েছে (Vitest node env, existing mock pattern):
  - `checkPcCompatibility` unwrapped response, wrapped `data` response, invalid ID filter, no-valid-ID => no network call।
  - `getBuilderCategories` empty-array fallback + 404 fallback।
  - `getBuilderComponents` 422/404/ non-product payload => `[]`।
  - builder state helper: object-only parse + 0-item wattage `0` + 75W base when items exist।

### যাচাইকরণ (এই পাস)
- `npm test` ✅
- `npm run typecheck` ✅
- `npm run lint` ✅
- `npm run build` ✅

### Backend-blocked / পরের ধাপ
- Live builder categories/components এখনও seeded/tagged না হলে API `[]`/404/422 দিতে পারে; frontend fallback চালু থাকবে।
- `POST /builders/pc/compatibility` live shape/backend rule change হলে adapter normalization adjust লাগতে পারে (frontend already defensive)।
- CC compatibility endpoint নেই (intentionally not called). Backend দিলে আলাদা scoped pass লাগবে।
- Orders/Auth/Shipping/Tracking/Coupon POST flows এই পাসে untouched।

## 24) এই পাস আপডেট (Category 404 + uncounted filters + BuyNowModal overflow)

### কী পরিবর্তন হয়েছে
- **`lib/api/product.api.ts`:** লাইভ `queryProducts()` এ `categorySlug` থাকলে `/product-categories/{slug}/products` 404 দিলে আর ক্র্যাশ করে না — `[]` রিটার্ন করে। 404 ছাড়া সব ApiError/network error আগের মতোই rethrow হয় (query serialization অপরিবর্তিত)।
- **`components/ProductListing.tsx`:** `mode="build"` এ খালি লিস্টে এখন নির্দিষ্ট মেসেজ এবং `breadcrumbs[0].url` ব্যবহার করে “Back to …” লিংক দেখায়; `default`/`grab` মোড ও আগের empty state অপরিবর্তিত।
- **`lib/types/filter.ts` + `lib/api/adapters/filter.adapter.ts`:** `FilterOption.count` এখন optional। লাইভ `/filters` response-এ availability বা string spec option-এ count না থাকলে আগের হার্ডকোডেড `0` এর বদলে `count: undefined` যায়। Brand-এ আসল number count থাকলে সেটি অপরিবর্তিত থাকে, না থাকলে `undefined`।
- **`components/filters/FilterSidebar.tsx`:** শুধুমাত্র `typeof option.count === "number" && option.count === 0` হলেই (checked না হলে) option disable হয়; count unknown হলে checkbox enable থাকে এবং ডানদিকের count badge render হয় না। Mock/brand-এর real `0` count আগের মতোই disabled থাকে।
- **`components/ui/dialog.tsx`:** `DialogContent`-এ `grid-cols-1` + `min-w-0` যোগ করা হয়েছে, ফলে wide child দিয়ে horizontal blowout হয় না। `AuthModal`-এর `sm:max-w-4xl` দুই-কলাম লেআউট অপরিবর্তিত।
- **`components/modal/BuyNowModal.tsx`:** `overflow-hidden` সরিয়ে `flex flex-col` + `overflow-x-hidden overflow-y-auto` (`max-h-[calc(100dvh-2rem)]`) ব্যবহার — ছোট ভিউপোর্টে vertical scroll কাজ করে। Header-এ `pr-12`, form/ wrappers/selects-এ `w-full min-w-0`, city/area-এ `grid-cols-1 sm:grid-cols-2`, এবং product title-এ `truncate text-wrap` এর বদলে `line-clamp-2 break-words`।
- **Tests:** নতুন `tests/product-api.test.ts` (404 → `[]`, 500/network → rethrow); `tests/adapters.test.ts` (uncounted availability/specs/brand, availability value mapping) ও `tests/product-query.test.ts` (`inStock`/`outOfStock`/`preOrder`/`upComing` mapping) আপডেট করা হয়েছে।

### যাচাইকরণ (এই পাস, শেষ এডিটের পর)
- `npm test` ✅ (8 files, 46 tests)
- `npm run typecheck` ✅ (`strict: true`; কোনো `any`/`@ts-ignore`/`@ts-expect-error` নেই)
- `npm run lint` ✅ (0 errors; 2 pre-existing warnings in `app/checkout/page.tsx`)
- `npm run build` ✅

### Open / next
- লাইভ `/filters` যখন real count পাঠাবে, তখন count badge/disable আগের মতো কাজ করবে; এখন count না থাকলে সব option selectable থাকে।
- BuyNowModal-এর চূড়ান্ত visually responsive check browser-এ করা যেতে পারে (unit tests/node environment-এ CSS render টেস্ট করা হয়নি)।

## 25) এই পাস আপডেট (Phase 1 pre-launch: checkout/order-api/formatBdt/site config)

### কী পরিবর্তন হয়েছে
- **`formatBdt` extraction:** `lib/utils/format.ts` এ একই formatter export করা হয়েছে। `lib/data/products.data.ts` এখন শুধু re-export করে; runtime imports (`app/checkout/page.tsx`, `components/ui/ProductCard.tsx`, `components/CartSidebar.tsx`, `components/modal/BuyNowModal.tsx`, `components/product-detail/*`, `lib/api/order.api.ts`, `lib/api/adapters/order.adapter.ts`) সরাসরি `@/lib/utils/format` থেকে নেয়।
- **`lib/api/order.api.ts` (coupon live bugfix):** `CouponValidationPayload`-এ optional `subtotal?: number` যোগ। Live mode-এ `validateCoupon()` আর mock `products` lookup (`getSubtotalFromItems`) কল করে না; `subtotal` না থাকলে/invalid হলে network request ছাড়াই `valid:false` + "Cart subtotal is required..." রিটার্ন করে। valid subtotal থাকলে `/coupons/validate` এ শুধু `{code, subtotal}` পাঠায়। Mock mode-এ explicit subtotal থাকলে সেটি, না থাকলে আগের mock lookup fallback।
- **`createOrder()` cleanup:** live path থেকে dead `hasToken`/spread সরানো হয়েছে; `getAuthToken` import রাখা হয়েছে (track/my-orders context-safe)।
- **`app/checkout/page.tsx` (pre-launch UX):** unused `login`/`openLoginModal` destructure warning সরানো; `redirectToOrder(order, phone)` এখন `/order-success?order=...&phone=...` পাঠায়। Payment method COD-only (`z.literal("cod")`, bKash/SSL/Upay অপশন/UI সরানো) + honest helper note। Coupon input/apply flow সাময়িকভাবে disabled (muted notice), কারণ backend `POST /orders` coupon apply নিশ্চিত নয়; তাই coupon state/handler/import/discount summary cleanup করা হয়েছে। Order note textarea disabled + helper note (payload এ note না পাঠানোর কারণে silent loss এড়াতে)। Shipping summary-তে subtle note: "Delivery charge is confirmed by our team if adjusted for your area." Shipping rate logic/FALLBACK zones অপরিবর্তিত।
- **`lib/config/site.config.ts` typo fixes:** URL trailing dot সরানো (`https://jhinternationalbd.com`), contact/store hours normalize (`Sat - Thu: 9:00 AM - 8:00 PM`), footer service label `Mult photocopier Servicing` → `Multifunction Photocopier Servicing`। `stores[0].image`, `socialLinks`, `#` hrefs স্পর্শ করা হয়নি।
- **Tests:** `tests/order-api.test.ts` যোগ (live coupon missing/invalid subtotal => no fetch + error; live coupon sends explicit subtotal; `formatBdt` output)।

### যাচাইকরণ (শেষ এডিটের পর)
- `npm test` ✅ (9 files, 50 tests)
- `npm run typecheck` ✅
- `npm run lint` ✅ (0 errors, 0 warnings)
- `npm run build` ✅

### Open / backend-blocked
- Backend `POST /orders` এ `coupon_code` server-side apply/verify নিশ্চিত হলে checkout coupon UI পুনরায় চালু করা যাবে।
- Backend order-note field নিশ্চিত হলে note textarea enable + payload এ পাঠানো যাবে।
- Online payment gateways (bKash/SSL/Upay) backend/payment flow নিশ্চিত হলে checkout-এ পুনরায় যোগ করা যাবে।
- `stores[0].image` এখনো `/latest-products/zotac-rtx-5060-amp.webp` (অপরিবর্তিত); `public/` এ store/logo asset আছে কিনা রিপোর্টে উল্লেখ করা হলো।

## 26) এই পাস আপডেট (Live shipping methods GET /shipping/methods integration)

### কী পরিবর্তন হয়েছে
- **`GET /shipping/methods` live wiring (`lib/api/order.api.ts`):** `getShippingZones()` এখন live mode-এ `/shipping/methods` কল করে এবং root `meta.free_above` (apiFetch envelope preserve করে) পড়েছে। DTO normalize/validate করা হয় (`fee/base_fee/free_delivery/districts/is_fallback`)। Live mode-এ fetch fail/empty/invalid হলে hardcoded `79/119/150/2000/3000` fallback হয় না — error throw হয় যাতে UI honest unavailable state দেখাতে পারে।
- **Shipping model:** `ShippingMethod` type + `ShippingZonesResponse` এ `methods[]`, `freeShippingThreshold: number|null`, `source` যোগ করা হয়েছে। `ShippingZone` এ `sub-dhaka` যোগ; `Narayanganj` কে `sub-dhaka` তে ঠিক করা হয়েছে।
- **Helpers:** `buildCitiesFromShippingMethods()`, `resolveShippingMethodForCity()` (case-insensitive, fallback method support), `calculateShippingFee()` (null method/loading-safe, `free_above` threshold, `freeDelivery`) export করা হয়েছে।
- **Mock alignment:** `SITE_CONFIG.shipping` mock-only defaults live verified values এ align (`3000/80/120/150`, `subDhaka: 120`)। Mock shipping zones এখন একই values/method shape দেয়।
- **Checkout (`app/checkout/page.tsx`):** city select backend-driven methods/cities থেকে; fallback method থাকলে "Other District (Outside Dhaka)" option + custom district input। Known areas থাকলে select, backend-only district (e.g. Gazipur/Savar/Keraniganj/Tongi) হলে area text input (fake sub-area invent করা হয়নি)। Shipping method auto-matched read-only cards (manual override নেই, Chattogram -> Inside Dhaka সম্ভব নয়)। Live error/loading এ fake fee দেখায় না; summary তে "To be confirmed"/"Total (excl. delivery)" দেখায়। Free-above badge `meta.free_above` থেকে দেখায়।
- **BuyNowModal:** একই shipping resolver/fee logic reuse, loading/error/other-district/area-text handling, matched method label, no fake live fallback prices। Existing overflow/mobile fixes অপরিবর্তিত।
- **Tests:** `tests/shipping-api.test.ts` যোগ (live envelope+meta parsing, Narayanganj/Sub-Dhaka mapping, Gazipur/Savar/Keraniganj/Tongi empty areas, no hardcoded fallback on fetch fail/empty, resolver matches, fee calc 2500/3000/freeDelivery/null).

### যাচাইকরণ (শেষ এডিটের পর)
- `npm test` ✅
- `npm run typecheck` ✅
- `npm run lint` ✅
- `npm run build` ✅

### Open / backend-confirmation
- `POST /orders` এ `shipping_method_id` পাঠানো এখনো করা হয়নি (backend contract confirm হয়নি; `delivery_area` আগের verified field-ই আছে)।
- Product-level `free_shipping: true` business rule backend/order confirm flow-এর সাথে আলাদা নিশ্চিত করা লাগতে পারে।

## 27) এই পাস আপডেট (Career live GET /jobs + store image + EMI 12-month fix)

### কী করা হয়েছে
- **`lib/api/job.api.ts` (নতুন):** `JobPost` interface, defensive `adaptLiveJobList(raw)` (array বা `{data:[...]}`, title-হীন/অবৈধ আইটেম বাদ, snake_case aliases, id/slug/index fallback), এবং `getJobs()` — live mode-এ `GET /jobs` (`cache: "no-store"`), mock mode-এ `[]`, error caller-এ propagated (fake job নেই)।
- **`app/career/page.tsx`:** `force-dynamic`; `getJobs()` + `getCompanySettings({fresh:true})` `Promise.allSettled` দিয়ে fetch; live company settings `career` email use (`SITE_CONFIG` fallback); ৪টি হার্ডকোডেড opening সরানো; ৩টি অবস্থা (error / empty / live jobs) — কোনো fake fallback নেই; `Apply Now` mailto subject এখন `encodeURIComponent("Application: ${job.title}")`; `"6 Store Locations"` → `"Prime Dhaka Location"`; hiring step 01 ও bottom CTA-তে dynamic `careersEmail`।
- **`lib/config/site.config.ts`:** শুধু `stores[0].image` → `/images/logo.png` (ডিস্কে `public/images/logo.png` ফাইলের উপস্থিতি যাচাই করা হয়েছে)।
- **`components/product-detail/ProductDetailView.tsx`:** EMI Calculation `activePrice / 12`; `activePrice >= 5000` হলে `${formatBdt(emiMonthly)} /mo` + `"Up to 12 months"`, নিচে হলে `"Available from ৳5,000"` + `"0% EMI on eligible orders"` (monthly figure নেই) — `View EMI Plans` লিংক অপরিবর্তিত।
- **`tests/job-api.test.ts` (নতুন):** adapter invalids/aliases/index-id, live `/jobs` fetch + normalization, network/500 error propagation, mock mode `[]` (no fetch)।

### যাচাইকরণ (শেষ এডিটের পর)
- শেষ এডিটের পর `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` — সবই রান করা হয়েছে; ফলাফল রিপোর্টে দেওয়া আছে।

### Open / next
- `/jobs` live response-এ এখন `data: []` — প্রকৃত job item schema seeded হলে optional fields (deadline-এর date format সহ) আবার যাচাই করতে হবে।
- `POST /jobs/{id}/apply` field contract নিশ্চিত না হওয়ায় ইন-পেজ আবেদন ফর্ম যোগ করা হয়নি; আবেদন এখন mailto লিংক দিয়ে হয়।
- `app/about/page.tsx` ও `lib/data/pillars.data.ts`-এ `"Up to 36 months"` EMI claim আছে — এই পাসের scope বাইরে, আলাদা পাসে fixing প্রয়োজন।
