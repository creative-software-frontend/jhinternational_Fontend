# JH International — Backend API Contract (v1)

This document defines the REST API that the Next.js storefront expects. It is
aligned with the current frontend types and screens:

- `lib/data/types.ts` — `Product`, `Brand`, `OrderDetails`, etc.
- `lib/types/filter.ts` — filter groups and query parameters
- `components/modal/AuthModal.tsx` — mobile/email OTP login and registration
- `app/checkout/page.tsx` — checkout form, shipping and payment methods
- `app/track-order/page.tsx` — order tracking timeline
- `app/pc-builder/**` and `app/cc-builder/**` — PC / custom-build component pickers
- `app/blog/page.tsx` — blog listing
- `app/contact/page.tsx` — contact form
- `app/stores/page.tsx` — store locator

---

## 1. Conventions

### Base URL

The frontend reads the base URL from:

```env
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
```

All paths below are relative to that base URL, for example:

```text
https://api.example.com/api/v1/products
```

### Authentication

Protected endpoints require a bearer token:

```http
Authorization: Bearer <jwt>
```

- The browser stores the token under `localStorage["jhinternational_token"]`.
- The browser stores the signed-in user under `localStorage["jhinternational_user"]`.
- `lib/api/client.ts` attaches the token automatically when `requiresAuth: true`.
- Tokens SHOULD be short-lived access tokens. Refresh-token handling can be
  added in a later phase; this contract assumes a single access token.

### Request headers

| Header            | Required            | Notes                                  |
| ----------------- | ------------------- | -------------------------------------- |
| `Content-Type`    | When a JSON body    | `application/json`                     |
| `Accept`          | Recommended         | `application/json`                     |
| `Authorization`   | Protected endpoints | `Bearer <jwt>`                         |
| `Idempotency-Key` | Order creation      | UUID recommended to prevent duplicates |

### Success envelope

All successful responses use the standard envelope:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 24,
    "total": 128,
    "totalPages": 6,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

- `data` is the resource or array.
- `meta` is present for paginated collections. It may be omitted for single
  resources.
- The frontend client type is `ApiResponse<T>`.

### Error envelope

All non-2xx responses use:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "phone": ["Enter a valid Bangladeshi mobile number."],
    "items": ["One or more products are out of stock."]
  }
}
```

- `message` is always present and safe to show to the user.
- `errors` is optional and keyed by field name.
- The client wraps this in an `ApiError` with `status`, `message`, and `errors`.

Common status codes:

| Status | Meaning                                      |
| ------ | -------------------------------------------- |
| `400`  | Invalid request / validation failure         |
| `401`  | Missing, invalid, or expired token           |
| `403`  | Authenticated but not allowed                |
| `404`  | Resource not found                           |
| `409`  | Conflict (duplicate account, stock conflict) |
| `422`  | Business-rule validation failure             |
| `429`  | Rate limited                                 |
| `500`  | Unexpected server error                      |

### Money and identifiers

- All monetary values are numbers in Bangladeshi Taka (BDT), without decimals
  unless explicitly noted. Example: `45999`.
- `Product.id` may be a number or a string. The frontend treats it as
  `string | number`.
- Prefer stable slugs for public product URLs: `/product/{slug}`.
- Dates are ISO 8601 strings (`2026-10-18T10:30:00+06:00`) unless a display
  string is explicitly requested.

---

## 2. Product model

```json
{
  "id": 12,
  "slug": "zotac-gaming-geforce-rtx-5060-amp",
  "brand": "Zotac",
  "title": "Zotac Gaming GeForce RTX 5060 AMP",
  "category": "Graphics Card",
  "specs": ["8GB GDDR7", "PCIe 5.0", "IceStorm 2.0 cooling"],
  "price": 45999,
  "oldPrice": 52000,
  "discount": 12,
  "rating": 4.8,
  "reviewsCount": 86,
  "stock": "inStock",
  "badge": "Hot",
  "sections": ["bestSellers", "featured"],
  "image": "/products/zotac-rtx-5060-amp.webp",
  "claimedPercent": 74,
  "sold": 320,
  "total": 500,
  "save": 6001,
  "sku": "JH-ZOT-RTX5060-AMP",
  "model": "RTX 5060 AMP",
  "warranty": "3 Years Warranty",
  "wattage": 145,
  "gallery": [
    "/products/zotac-rtx-5060-amp.webp",
    "/products/zotac-rtx-5060-amp-2.webp"
  ],
  "description": "Long-form product description...",
  "measurements": {
    "dimensions": "23.5 × 12.2 × 4.5 cm",
    "weight": "1.1 kg",
    "formFactor": "Dual-slot",
    "extra": [{ "label": "Colour", "value": "Black" }]
  },
  "specGroups": [
    {
      "group": "Key Specifications",
      "items": [{ "label": "Memory", "value": "8GB GDDR7" }]
    }
  ],
  "faqs": [
    { "question": "Does it support 4K?", "answer": "Yes." }
  ],
  "reviews": [
    {
      "id": "rev_1",
      "author": "Tanvir",
      "rating": 5,
      "date": "2026-10-18",
      "comment": "Great value."
    }
  ]
}
```

Enum values:

- `stock`: `inStock | outOfStock | upComing | preOrder`
- `sections`: `bestSellers | newArrivals | topDeals | featured`

`wattage` is optional in the type for backwards compatibility. The builders
read `product.wattage ?? 65` (65 W fallback) so the API SHOULD send real
component wattage whenever available.

---

## 3. Products

### `GET /api/v1/products`

Paginated product listing with category and dynamic filters.

Query parameters:

| Param         | Type     | Notes                                                     |
| ------------- | -------- | --------------------------------------------------------- |
| `page`        | integer  | 1-based, default `1`                                      |
| `limit`       | integer  | Default `24`, maximum `100`                               |
| `sort`        | string   | `relevance`, `price_asc`, `price_desc`, `newest`, `rating`|
| `q`           | string   | Free-text search over title, brand, SKU                   |
| `category`    | string   | Category slug, e.g. `monitors`, `graphics-card`           |
| `brand`       | string   | Comma-separated brand slugs, e.g. `asus,msi`              |
| `min_price`   | number   | Minimum price in BDT                                     |
| `max_price`   | number   | Maximum price in BDT                                     |
| `availability`| string   | Comma-separated: `in_stock,pre_order,upcoming`            |
| other keys    | string   | Dynamic facet filters such as `screen_size`, `resolution`, `panel_type`, `memory`, `socket` |

Dynamic filter behavior mirrors `lib/utils/filter-params.ts`:

- Reserved keys: `page`, `limit`, `sort`, `min_price`, `max_price`.
- Every other query key is a facet and may contain comma-separated values.
- Facets are combined with `AND` across groups and `OR` within a group.

Response:

```json
{
  "success": true,
  "data": [
    { "id": 1, "title": "Apple MacBook Air M5", "price": 161500, "...": "..." }
  ],
  "meta": {
    "page": 1,
    "limit": 24,
    "total": 128,
    "totalPages": 6,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### `GET /api/v1/products/{slugOrId}`

Fetch one product by slug or ID. Response:

```json
{
  "success": true,
  "data": { "id": 1, "slug": "apple-macbook-air-m5-13-inch", "...": "..." }
}
```

`404` when not found.

### `GET /api/v1/products/{slugOrId}/related`

Query: `limit` (default `5`). Returns products from the same category first,
then the same brand, then featured products, excluding the current product.

```json
{ "success": true, "data": [{ "id": 2, "...": "..." }] }
```

### Product collections

| Endpoint                                  | Purpose                          |
| ----------------------------------------- | -------------------------------- |
| `GET /api/v1/products/best-sellers`       | Homepage best sellers            |
| `GET /api/v1/products/new-arrivals`       | Latest arrivals                  |
| `GET /api/v1/products/top-deals`          | Top deals                        |
| `GET /api/v1/products/featured`           | Featured products                |
| `GET /api/v1/products/flash-deals`        | Flash deal products              |
| `GET /api/v1/products/latest`             | Latest products section          |
| `GET /api/v1/products/exclusive-deals`    | Exclusive deal products          |

All accept optional `limit` and return `{ success, data }` with the product
array.

---

## 4. Categories, brands, and filter facets

### `GET /api/v1/categories`

Returns the category tree used by the homepage/category navigation.

```json
{
  "success": true,
  "data": [
    {
      "id": "laptops",
      "name": "Laptop",
      "slug": "laptops",
      "productCount": 412,
      "image": "/products/macbook-air-m5.webp",
      "children": [
        {
          "id": "laptops-gaming",
          "name": "Gaming Laptops",
          "slug": "gaming",
          "children": []
        }
      ]
    }
  ]
}
```

### `GET /api/v1/brands`

Query: `category` (optional), `featured` (optional boolean).

```json
{
  "success": true,
  "data": [
    {
      "id": "asus",
      "name": "ASUS",
      "slug": "asus",
      "logo": "/brands/asus.svg",
      "productCount": 42,
      "category": "Laptops",
      "featured": true
    }
  ]
}
```

### `GET /api/v1/filters`

Returns filter groups for a category, matching `FilterGroup` in
`lib/types/filter.ts`.

Query: `category` (required slug).

```json
{
  "success": true,
  "data": [
    {
      "key": "price",
      "label": "Price Range",
      "type": "range",
      "min": 0,
      "max": 1135000,
      "step": 500,
      "defaultOpen": true
    },
    {
      "key": "brand",
      "label": "Brand",
      "type": "checkbox",
      "defaultOpen": true,
      "searchable": true,
      "options": [
        { "value": "msi", "label": "MSI", "count": 14 },
        { "value": "asus", "label": "ASUS", "count": 16 }
      ]
    }
  ]
}
```

### `GET /api/v1/search/suggestions`

Query: `q` (required), `limit` (default `8`). Returns lightweight suggestions.

```json
{
  "success": true,
  "data": [
    { "type": "product", "label": "RTX 5060 AMP", "slug": "zotac-rtx-5060-amp" },
    { "type": "category", "label": "Graphics Card", "slug": "graphics-card" }
  ]
}
```

---

## 5. Authentication (OTP)

The current `AuthModal` supports login and registration via mobile or email,
followed by a 4-digit OTP. The UI expects one token and a user object.

### `POST /api/v1/auth/otp/send`

Public. Sends an OTP to the identifier. Guest checkout uses this endpoint to
verify the customer's mobile number before the order is created.

Request:

```json
{
  "mode": "login",
  "method": "mobile",
  "identifier": "01711976179",
  "fullName": ""
}
```

For registration:

```json
{
  "mode": "register",
  "method": "email",
  "identifier": "customer@example.com",
  "fullName": "Rasel Rana"
}
```

Validation:

- `mode`: `login | register`
- `method`: `mobile | email`
- `identifier`: Bangladeshi mobile (`^(?:\+?880|0)1[3-9]\d{8}$`) or email
- `fullName`: required for `register`, 2+ characters

Response:

```json
{
  "success": true,
  "data": {
    "requestId": "otp_req_01J...",
    "expiresIn": 300,
    "maskedIdentifier": "017*******79"
  }
}
```

Notes:

- Do not return the OTP in production.
- Rate-limit by identifier and IP.

### `POST /api/v1/auth/otp/verify`

Public. Verifies the OTP and returns the session.

Request:

```json
{
  "identifier": "01711976179",
  "otp": "1234",
  "fullName": "Rasel Rana"
}
```

`fullName` is optional and used to create the customer profile when the
identifier is new.

Response:

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOi...",
    "user": {
      "id": "usr_01J...",
      "name": "Rasel Rana",
      "identifier": "01711976179",
      "role": "customer"
    }
  }
}
```

The frontend calls `login(user, token)` and persists:

- `jhinternational_user` (JSON)
- `jhinternational_token` (raw JWT)

### `GET /api/v1/auth/me`

Protected. Returns the current user.

```json
{
  "success": true,
  "data": {
    "id": "usr_01J...",
    "name": "Rasel Rana",
    "identifier": "01711976179",
    "role": "customer"
  }
}
```

### `PATCH /api/v1/auth/me`

Protected. Updates profile fields.

```json
{
  "name": "Rasel Rana",
  "identifier": "customer@example.com"
}
```

### `POST /api/v1/auth/logout`

Protected. Invalidates the current token/session.

```json
{ "success": true, "data": { "loggedOut": true } }
```

---

## 6. Shipping, coupons, and order pricing

### `GET /api/v1/shipping/zones`

Public. Returns the delivery cities, their areas, and the shipping-zone mapping
used by checkout. Falls back to the bundled Bangladesh dataset when offline.

```json
{
  "success": true,
  "data": {
    "freeShippingThreshold": 2000,
    "cities": [
      {
        "id": "dhaka",
        "name": "Dhaka",
        "shippingZone": "inside-dhaka",
        "areas": ["Mirpur", "Gulshan", "Banani", "Dhanmondi", "Uttara"]
      },
      {
        "id": "chattogram",
        "name": "Chattogram",
        "shippingZone": "outside-dhaka",
        "areas": ["Agrabad", "GEC Circle", "Khulshi", "Pahartali"]
      }
    ]
  }
}
```

Shipping fees still come from `SITE_CONFIG.shipping`: `79` inside Dhaka, `119`
outside Dhaka, and free when the subtotal reaches the threshold.

### `POST /api/v1/coupons/validate`

Public or protected (recommended protected for customer-specific coupons).

Request:

```json
{
  "code": "DISCOUNT50",
  "subtotal": 45999
}
```

Response:

```json
{
  "success": true,
  "data": {
    "code": "DISCOUNT50",
    "type": "fixed",
    "value": 500,
    "discountAmount": 500,
    "minimumSubtotal": 1000,
    "message": "Coupon applied"
  }
}
```

Invalid/expired coupon: `422` with `message`.

---

## 7. Orders and checkout

The checkout page collects the customer's `name`, `phone`, `email`, `address`,
`city`, `area`, and optional `note`, plus:

- `shippingMethod`: `inside-dhaka | outside-dhaka`
- `paymentMethod`: `cod | bkash | ssl | upay`
- Optional `couponCode`

The client MUST send product identifiers and quantities only. The server MUST
calculate all prices.

Guest checkout requires OTP verification before the order is created. The
frontend calls `/auth/otp/send` and `/auth/otp/verify`, stores the returned
token, and only then posts to `/orders`. Signed-in customers skip this step.

### `POST /api/v1/orders`

Public with optional Authorization. Creates an order.

Request:

```json
{
  "customer": {
    "name": "Rasel Rana",
    "phone": "01711976179",
    "email": "customer@example.com",
    "address": "House 42, Road 11, Banani, Dhaka",
    "city": "dhaka",
    "area": "Banani",
    "note": "Please call before delivery"
  },
  "shippingMethod": "inside-dhaka",
  "paymentMethod": "cod",
  "items": [
    { "productId": 12, "quantity": 1 },
    { "productId": "sku_99", "quantity": 2 }
  ],
  "couponCode": "DISCOUNT50"
}
```

Server-side pricing rules (mandatory):

1. Look up every `productId` from the database. Reject unknown products (`422`).
2. Ignore any client-supplied prices. Use the current server price.
3. Validate stock. If stock is insufficient, reject with `422` and a
   per-item error.
4. `subtotal = sum(serverUnitPrice * quantity)`.
5. Apply coupon/voucher rules server-side. Never trust a client discount.
6. Shipping:
   - If `subtotal >= 2000`, shipping fee is `0`.
   - Otherwise use `79` for `inside-dhaka` and `119` for `outside-dhaka`.
   - The threshold and fees come from configuration, not hardcoded client data.
7. `total = subtotal - discountAmount + shippingFee`.
8. Persist a price snapshot per line item so historical orders do not change
   when product prices change.
9. Generate a human-readable order ID (for example `TC-98421`).
10. Use `Idempotency-Key` to return the same order for duplicate submissions.

Response:

```json
{
  "success": true,
  "data": {
    "orderId": "TC-98421",
    "status": "pending",
    "subtotal": 45999,
    "discountAmount": 500,
    "shippingFee": 0,
    "total": 45499,
    "currency": "BDT",
    "paymentMethod": "cod",
    "estimatedDelivery": "2026-10-20",
    "items": [
      {
        "productId": 12,
        "name": "Zotac Gaming GeForce RTX 5060 AMP",
        "image": "/products/zotac-rtx-5060-amp.webp",
        "quantity": 1,
        "unitPrice": 45999,
        "lineTotal": 45999
      }
    ]
  }
}
```

### `GET /api/v1/orders`

Protected. Lists the current user's orders.

Query: `page`, `limit`, `status`.

```json
{
  "success": true,
  "data": [
    {
      "orderId": "TC-98421",
      "date": "2026-10-18T10:30:00+06:00",
      "status": "Out for Delivery",
      "total": 45499,
      "itemCount": 1
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 3,
    "totalPages": 1
  }
}
```

### `GET /api/v1/orders/{orderId}`

Protected. Full order details.

### `GET /api/v1/orders/track/{orderId}`

Public. Returns the tracking payload used by `app/track-order/page.tsx`.
The shape matches `OrderDetails`:

```json
{
  "success": true,
  "data": {
    "orderId": "TC-98421",
    "date": "October 18, 2026",
    "status": "Out for Delivery",
    "courier": "RedX Express (Tracking: RX-889320)",
    "estimatedDelivery": "Today, by 5:00 PM",
    "shippingAddress": "House 42, Road 11, Banani, Dhaka",
    "items": [
      { "name": "Zotac Gaming GeForce RTX 5060 AMP", "qty": 1, "price": "৳45,999" }
    ],
    "steps": [
      {
        "title": "Order Placed",
        "date": "Oct 18, 10:30 AM",
        "completed": true,
        "current": false,
        "desc": "Order successfully verified and confirmed."
      },
      {
        "title": "Out for Delivery",
        "date": "Today, 09:30 AM",
        "completed": false,
        "current": true,
        "desc": "Courier rider is on the way."
      }
    ]
  }
}
```

Tracking `price` values are display-ready strings because `OrderItem.price` is
typed as `string`. Order creation/detail endpoints use numeric amounts.

### `POST /api/v1/orders/{orderId}/cancel`

Protected. Allowed only while the order has not shipped.

```json
{ "success": true, "data": { "orderId": "TC-98421", "status": "cancelled" } }
```

### Payment callbacks (future phase)

If online payments are enabled, the backend should expose provider webhooks:

- `POST /api/v1/payments/sslcommerz/callback`
- `POST /api/v1/payments/bkash/callback`
- `POST /api/v1/payments/upay/callback`

These are server-to-server endpoints and must validate provider signatures.

---

## 8. PC Builder and Custom-build component picker

The builders need category metadata and products for each component slot.

### `GET /api/v1/builders/pc/categories`

```json
{
  "success": true,
  "data": [
    {
      "id": "cpu",
      "name": "Processor (CPU)",
      "description": "Choose a compatible processor",
      "required": true,
      "icon": "cpu"
    },
    {
      "id": "gpu",
      "name": "Graphics Card",
      "description": "Optional dedicated graphics",
      "required": false,
      "icon": "gpu"
    }
  ]
}
```

### `GET /api/v1/builders/cc/categories`

Same shape, for the custom-build (CC) flow.

### `GET /api/v1/builders/{pc|cc}/components`

Query:

| Param      | Type    | Notes                                      |
| ---------- | ------- | ------------------------------------------ |
| `category` | string  | Required component category, e.g. `cpu`    |
| `page`     | integer | Default `1`                                |
| `limit`    | integer | Default `24`                               |
| `sort`     | string  | Same values as product listing             |
| `min_price`, `max_price`, `brand` | | Same as product listing          |

Response: the same paginated `Product` collection. Consumers use
`product.wattage ?? 65` when saving a builder item.

Optional compatibility endpoint:

### `POST /api/v1/builders/pc/compatibility`

Request:

```json
{
  "items": [{ "category": "cpu", "productId": 12 }]
}
```

Response:

```json
{
  "success": true,
  "data": {
    "compatible": true,
    "estimatedWattage": 420,
    "warnings": []
  }
}
```

---

## 9. Blog

### `GET /api/v1/blogs`

Query: `category`, `q`, `featured`, `page`, `limit`.

```json
{
  "success": true,
  "data": [
    {
      "id": "post-1",
      "title": "The Ultimate 2026 High-End PC Building Guide",
      "slug": "ultimate-2026-pc-building-guide",
      "excerpt": "Discover how to balance thermal management...",
      "category": "PC Building",
      "author": "Tanvir Ahmed",
      "date": "October 18, 2026",
      "readTime": "6 min read",
      "image": "/products/zotac-rtx-5060-amp.webp",
      "featured": true
    }
  ]
}
```

### `GET /api/v1/blogs/{slug}`

Returns one post with optional `content` (HTML or Markdown) and `related`.

### `GET /api/v1/blogs/categories`

Returns the category labels used by the blog filter tabs.

---

## 10. Contact

### `POST /api/v1/contact`

Public. Matches the contact form.

Request:

```json
{
  "fullName": "Rasel Rana",
  "email": "customer@example.com",
  "phone": "01711976179",
  "subject": "Order Support",
  "message": "I need help with my order."
}
```

Validation:

- `fullName`: 2+ characters
- `email`: valid email
- `phone`: optional, Bangladeshi mobile format when provided
- `subject`: one of `Order Support`, `Custom PC Build Quote`,
  `Warranty & Returns`, `Wholesale / Business`, `Other`
- `message`: 10–2000 characters

Response:

```json
{
  "success": true,
  "data": {
    "ticketId": "msg_01J...",
    "message": "Thanks! Our team will reply within 24 hours."
  }
}
```

Recommended anti-spam: rate limit, honeypot field, and/or CAPTCHA.

---

## 11. Stores

### `GET /api/v1/stores`

Public. Query: `q` (optional, matches name/address/area).

```json
{
  "success": true,
  "data": [
    {
      "id": "multiplan",
      "name": "JH International",
      "placeId": "ChIJc-zbise4VTcRA3uOHA_suRI",
      "address": "Shop No-16, 51, 51/A, Resourceful Paltan City, Purana Paltan, Dhaka 1000, Bangladesh",
      "phone": "01711976179",
      "hours": "Sat -Thu : 9 :00 AM - 8: 00 PM",
      "area": "Resourceful Paltan City",
      "image": "/latest-products/zotac-rtx-5060-amp.webp",
      "features": ["Flagship Showroom", "PC Building & Testing", "Official Warranty Point"]
    }
  ]
}
```

### `GET /api/v1/stores/{id}`

Returns a single store.

---

## 12. Misc

### `GET /api/v1/health`

Public health check.

```json
{ "success": true, "data": { "status": "ok", "version": "1.0.0" } }
```

### CORS

Allow the storefront origins (for example `https://jhinternationalbd.com` and
local development origins). Allow `Authorization`, `Content-Type`, and
`Idempotency-Key`. Allow methods `GET, POST, PATCH, DELETE, OPTIONS`.

### Caching

- Product list/detail: cacheable with short TTL and `ETag`.
- Categories/brands/stores: cacheable with medium TTL.
- Auth/orders/cart/checkout: `Cache-Control: no-store`.

---

## 13. Frontend integration checklist

- Set `NEXT_PUBLIC_API_BASE_URL` in the deployment environment. Keep
  `.env.example` placeholder-only.
- Use `apiFetch<T>(path, { query, requiresAuth })` from `lib/api/client.ts`.
- Read the token from `STORAGE_KEYS.AUTH_TOKEN`.
- Handle `ApiError` and render `message` / `errors` near the relevant fields.
- Never calculate the final order total on the client. Display the server's
  returned totals.
- Keep `Product.wattage` populated for builder components; fall back to `65`
  only when the API omits it.
