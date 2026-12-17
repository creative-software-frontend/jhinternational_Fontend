# Stellar API v1 (Compact Reference)

* **Base URLs**: Local `http://stellar.test/api/v1` | Live `https://app.nextgenitsolutionbd.com/api/v1`
* **Headers**: All requests require `Accept: application/json`. JSON `POST`/`PATCH` bodies require `Content-Type: application/json`. Auth routes require `Authorization: Bearer {token}`.
* **Labels**: `Real` = verified in Postman | `Expected` = inferred from code (untested) | `Pending` = fields not yet confirmed.
* **Currency**: Actual responses return `৳` (some PDF excerpts showed `Tk` due to font limits).

## 1. Products

### `GET /products`, `/products/latest`, `/products/featured`, `/products/exclusive-deals`, `/search` \[Real\]

Paginated list. Empty result returns `data: []`, `meta.total: 0`.

```json
{
  "data": [{
    "id": 5, "name": "sandle", "slug": "sandle", "sku": "HERB-002",
    "badge": "Best Seller-2", "category": "Ledis sandle", "subcategory": "Jutar bari",
    "brand": "Apex", "section": "Jutar bari", "short_description": "nice sandle",
    "price": 1600, "compare_price": 2000, "discount_percent": 20,
    "price_range": "৳ 1,000 – ৳ 2,000", "stock_quantity": 2, "in_stock": true,
    "availability": null, "product_type": "variant", "is_featured": false,
    "free_shipping": false, "image": "http://stellar.test/storage/products/....jpg",
    "gallery": ["http://stellar.test/storage/products/gallery/....jpg"],
    "spec_values": {}, "created_at": "2026-11-09 07:33:22"
  }],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "from": 1, "last_page": 1, "per_page": 15, "to": 4, "total": 4, "path": "..." }
}
```

* **Update \[Real\]**: Variant products in list responses now also include `variants[]` (`{id, name, options: {Size, Color}, sku, price, stock_quantity, image|null}`), `gallery[]`, and populated `spec_values` (e.g. `{"ram":"8GB","builder":["pc","cc"],"processor":"Intel Core i7"}`).

### `GET /products/{slugOrId}` \[Real\]

All list fields + detail fields:

```json
{
  "description": "string",
  "specifications": [{ "key": "best", "value": "canvas" }],
  "spec_values": { "ram": "8GB", "builder": ["pc", "cc"], "processor": "Intel Core i7" },
  "spec_list": [
    { "name": "RAM", "slug": "ram", "value": "8GB", "unit": null },
    { "name": "Builder", "slug": "builder", "value": ["pc", "cc"], "unit": null }
  ],
  "variants": [
    { "id": 53, "name": "Black / S", "options": { "Size": "S", "Color": "Black" }, "sku": null, "price": 2500, "stock_quantity": 1, "image": "...jpg|null" }
  ]
}
```

* **Notes**: `spec_list[].value` can be `string` or `string[]`. `variants[].image` can be `null`. Product `stock_quantity` equals sum of variant stocks (e.g. 69).

### `GET /products/{slugOrId}/related` \[Real\]

`{ "data": [ /* list-format products */ ] }` — no `links`/`meta`, no `description`/`specifications`.

## 2. Product Categories

### `GET /product-categories?with_counts=1` \[Real\]

Top-level sorted by `sort_order`; subcategories in `children[]` (no nested `children` inside subcategories). `products_count` only returned with `with_counts=1`.

```json
{
  "data": [{
    "id": 1, "name": "Ledis sandle", "slug": "ledis-sandle", "parent_id": null,
    "image": "...jpg", "cover_image": "...jpg", "meta_title": "#ledis-sandle",
    "meta_description": "...", "sort_order": 3, "products_count": 2,
    "children": [{
      "id": 2, "name": "Jutar bari", "slug": "jutar-bari", "parent_id": 1,
      "image": "...webp", "cover_image": "...webp", "meta_title": "...",
      "meta_description": "...", "sort_order": 3, "products_count": 1
    }]
  }]
}
```

### `GET /product-categories/{slugOrId}` \[Real\]

Same shape as above plus `"parent": null` for top-level. Calling with a subcategory slug returns `"parent": { "id": 1, "name": "Ledis sandle", "slug": "ledis-sandle" }` \[Expected\]. Omits `products_count` unless `with_counts=1`.

### `GET /product-categories/{slugOrId}/products`

Same paginated shape as Product List (`data`, `links`, `meta`).

## 3. Brands & Filters

### `GET /brands?with_counts=1` \[Real\]

`{ "data": [{ "id": 1, "name": "Apex", "slug": "apex", "image": "...webp", "banner_image": "...jpg", "sort_order": 1, "products_count": 4 }] }`

### `GET /filters?category={slug}` \[Real\]

```json
{
  "data": {
    "price": {
      "min": 1300, "max": 1600,
      "brackets": [
        { "label": "Under ৳ 500", "min": null, "max": 500 },
        { "label": "৳ 500 – ৳ 1,000", "min": 500, "max": 1000 },
        { "label": "Above ৳ 150,000", "min": 150000, "max": null }
      ]
    },
    "availability": ["In stock", "Out of stock", "Pre-order", "Upcoming"],
    "brands": [{ "name": "Apex", "count": 2 }],
    "specs": []
  }
}
```

When category has specifications enabled \[Expected\]: `"specs": [{ "slug": "ram", "name": "RAM", "type": "dropdown", "unit": null, "options": ["8GB", "16GB"] }]`.

## 4. Orders

* **Latest Updates \[Real\]**:
  * Order responses (`POST /orders`, track, cancel, `GET /orders`) now include `order_status_label` (e.g. `"Cancelled"`, `"Pickup Cancelled"`) and `items[].variant_id` (int for variants; `null` for simple/legacy orders).
  * `GET /orders` and `GET /orders/{orderNumber}` now authenticate via `Authorization: Bearer {token}` (no `phone` query required; returns OTP-verified phone's orders; `401 Unauthenticated` without token).
* **Frontend Status Note**: `order_status` can return raw courier statuses (e.g. `pickup_cancelled`, `in_review`, `hold`) beyond `pending|confirmed|shipped|delivered|cancelled` — add a default badge/label fallback. `tracking_code` populates once courier is booked.

### Common Order Object \[Real\]

```json
{
  "order_number": "OD261215-1", "order_date": "2026-12-15 11:47:05",
  "order_status": "pending", "order_status_label": "Pending", "payment_status": "unpaid",
  "customer_name": "Test User", "customer_phone": "01712345678", "customer_email": "test@example.com",
  "delivery_area": "Dhaka", "delivery_address": "Test address, Dhaka",
  "items": [{ "product_id": 8, "variant_id": 57, "product_name": "boys-juta - White / S", "quantity": 1, "unit_price": 2500, "line_total": 2500 }],
  "subtotal": 2500, "delivery_charge": 80, "total_amount": 2580, "tracking_code": null
}
```

| Endpoint | Status / Auth / Limit | Request | Response / Notes |
| --- | --- | --- | --- |
| `POST /orders` | `201` / Public / `throttle:10,1` \[Real\] | JSON: `customer_name`, `customer_phone`, `customer_email` (opt), `delivery_area`, `delivery_address`, `items[]` (`product_id`, `variant_id` if variant, `qty`) | `{ success: true, message: "Order placed successfully.", data: Order }`. Server computes prices/charges/total (ignores client values). `422` if `qty > stock`. |
| `GET /orders/track/{orderNumber}?phone=...` | `200` / Public \[Real\] | Query: `phone` (alias: `/orders/track?order_number=...&phone=...`) | `{ success: true, message: "Order retrieved successfully.", data: Order }`. Works on cancelled orders (`order_status: "cancelled"`). |
| `GET /orders/{orderNumber}` | `200` / Bearer token \[Real\] | Legacy: `?phone=...` | `{ success: true, data: Order }` (no `message` key). |
| `GET /orders` | `200` / Bearer token \[Real\] | Legacy: `?phone=...` | `{ success: true, data: Order[], meta: { current_page, last_page, per_page: 10, total } }`. Sorted newest first (`order_date`). |
| `POST /orders/{orderNumber}/cancel` | `200` / Public / `throttle:10,1` \[Real\] | `{ "phone": "01712345678" }` | `{ success: true, message: "Order cancelled successfully.", data: Order }`. Restores product & variant stock. Already cancelled → `422`. |

**Verified Stock Test \[Real\]** (product 8 / variant 57 `White / S`): before order `69` / `3` → after place `68` / `2` → after cancel `69` / `3`.

## 5. Auth

| Endpoint | Status / Auth / Limit | Request | Response / Notes |
| --- | --- | --- | --- |
| `POST /auth/otp/request` | `200` / Public / `throttle:5,1` \[Expected; 422 Real\] | `{ "phone": "01712345678" }` | `{ success: true, message: "OTP sent to your phone.", data: { expires_in: 300, resend_after: 60, debug_otp: "482913" } }`. `debug_otp` only when `APP_ENV=local`. |
| `POST /auth/otp/verify` | `200` / Public / `throttle:10,1` \[Expected; Fields Pending\] | Confirm via `AuthController.php` or empty `{}` 422 | \`{ success: true, message: "Logged in successfully.", data: { token: "1 |
| `GET /auth/me` | `200` / `auth:sanctum` \[Expected\] | — | `{ success: true, data: { id, name, phone, email, phone_verified_at, created_at } }`. |
| `PATCH /auth/me` | `200` / `auth:sanctum` \[Expected\] | Profile fields | `{ success: true, message: "Profile updated successfully.", data: { id, name, email, ... } }`. |
| `POST /auth/logout` | `200` / `auth:sanctum` | No body | `{ success: true, message: "Logged out successfully." }`. Revokes current Sanctum token. |

## 6. Builder API \[Real\]

| Endpoint | Request | Response / Notes |
| --- | --- | --- |
| `GET /builders/{type}/categories` | — | `{ "data": [{ "slug": "oren-valdez", "name": "Oren Valdez", "products_count": 1 }] }` |
| `GET /builders/{type}/components` | Verify exact URL/query | Same shape observed in Postman (`slug`, `name`, `products_count`). |
| `POST /builders/pc/compatibility` | `{ "components": array\|object }` (req; inner format needs `BuilderController.php`) \[422 Real\] | `{ "compatible": true, "errors": [], "warnings": [], "estimated_watt": 0, "total_price": 2500 }`. No `success`/`message` keys. |

## 7. Blogs \[Expected\]

Only `status = published` and `published_at <= now()`. Base image path: `storage/app/public/blogs/` (requires `storage:link` and live `APP_URL=https://app.nextgenitsolutionbd.com`).

### `GET /blogs`

Query params: `category` (slug or ID), `featured` (`1`|`0`), `search` (matches title/excerpt/content), `sort` (`latest` default|`oldest`|`popular`), `per_page` (1–50, default 15), `page`.

* Excludes `content` and `related_products[]` (returns `products_count`).
* If `is_featured: false`, `badge` falls back to category name (or `null`). Empty → `data: []`, `meta.total: 0`. No image → `image: null`.

```json
{
  "data": [{
    "id": 1, "title": "...", "slug": "...", "excerpt": "...",
    "image": "...jpg|null", "is_featured": true, "badge": "Featured Article",
    "author_name": "Tanvir Ahmed", "read_time_minutes": 6, "read_time": "6 min read",
    "published_at": "2026-10-18T10:00:00+06:00", "published_date": "October 18, 2026",
    "views_count": 12, "products_count": 2,
    "category": { "id": 1, "name": "PC Building Guides", "slug": "pc-building-guides" }
  }],
  "links": { "first": "...", "last": "...", "prev": null, "next": null },
  "meta": { "current_page": 1, "from": 1, "last_page": 1, "per_page": 15, "to": 1, "total": 1, "path": "..." }
}
```

### `GET /blogs/{slug}`

Accepts slug or numeric ID; increments `views_count` +1.

* Adds `data.content` (HTML string from rich-text editor), `data.related_products[]` (active products with live `id, name, slug, sku, badge, category, brand, price, compare_price, discount_percent, price_range, stock_quantity, in_stock, availability, image`), and root-level `related_blogs[]` (max 3: same category first, backfilled with latest; same shape as list item).

### `GET /blogs/categories`

Only `is_active = true`, ordered by `sort_order`, `name`. `blogs_count` counts published only. Route must be registered before `/blogs/{slug}`. `{ "data": [{ "id": 1, "name": "PC Building Guides", "slug": "pc-building-guides", "sort_order": 1, "blogs_count": 3 }] }`

**Frontend quick calls**: Hero `featured=1&per_page=1` | Grid `featured=0&per_page=9&page=1` | Tabs `/blogs/categories` | Filter `?category=...&search=...&sort=popular` | Detail `/blogs/{slug}`.\
**Admin routes** (`blogs.manage`): `/admin/blogs`, `/admin/blog-categories`. Auto-generated on save: `slug`, `excerpt`, `read_time_minutes`, `author_name`, `published_at`.

## 8. Company Settings \[Real\]

`GET /company-settings` (`200`, public, read-only). Returns 19 fields from `/admin/company-settings` (note: `/contact-info` is a separate 4-field table). Returns `"data": null` if no row; empty fields are `null`.

| Group | Fields |
| --- | --- |
| Company Info | `office_name`, `slogan`, `description`, `office_hours`, `address`, `map_url` |
| Website & Contact | `website_label`, `website_url`, `email`, `phone`, `phone_2`, `whatsapp`, `whatsapp_2`, `pabx_hotline`, `sales_hotline`, `career` |
| Corporate & Reg | `corporate_status`, `reg_no`, `trading_id` |

Response wrapper: `{ "success": true, "message": "Company settings retrieved successfully", "data": { ... } }`.\
Notes: For iframe embeds, put Google Maps `Share > Embed a map` URL (`https://www.google.com/maps/embed?pb=...`) in `map_url`. Replace test values (`office_name`, `email`, `website_url`, `phone`, `reg_no`) before live deploy.

## 9. Other POST Routes & Webhooks

| Endpoint | Status | Notes / Fields |
| --- | --- | --- |
| `POST /contact` | Confirmed \[422 Real\] | Required: `name` (str), `message` (str). Optional fields (e.g. `email`, `phone`, `subject`) need `Api/ContactController.php`. |
| `POST /coupons/validate` | Pending | `throttle:20,1`. Confirm fields via `Api/CouponController.php` or empty `{}` 422. |
| `POST /jobs/{jobPost}/apply` | Pending | Career application (`multipart/form-data` if CV upload). Confirm via `Api/JobPostController.php`. |
| `POST /webhooks/redx` | Server-only | `CourierWebhookController@redx` — do not call from frontend. |
| `POST /webhooks/carrybee` | Server-only | `CourierWebhookController@carrybee` — do not call from frontend. |

## 10. Error Responses

Laravel standard validation format: `message` shows first error + `(and N more errors)`; read `errors.<field>[0]` (nested keys use dot notation: `items.0.qty`, `items.0.variant_id`).

| Case | Status | Response |
| --- | --- | --- |
| Order/track wrong phone or order# \[Expected\] | 404 | `{ "success": false, "message": "No order found with this order number and phone." }` |
| Product / Category / Blog not found \[Expected\] | 404 | `{ "message": "No query results for model [App\\Models\\{Product\|Blog}]." }` |
| Validation fail (search/order/otp) \[Expected\] | 422 | `{ "message": "The q field is required.", "errors": { "q": ["The q field is required."] } }` |
| Insufficient stock \[Expected\] | 422 | `{ "message": "...", "errors": { "items.0.qty": ["sandle has only 2 in stock."] } }` |
| Cancel already cancelled \[Real\] | 422 | `{ "success": false, "message": "This order is already cancelled." }` |
| Cancel blocked (confirmed/shipped) \[Expected\] | 422 | `{ "success": false, "message": "This order can no longer be cancelled online. Please contact us." }` |
| Invalid OTP \[Expected\] | 422 | `{ "success": false, "message": "Invalid OTP. 4 attempt(s) left." }` |
| Orders list missing auth/phone \[Expected\] | 401 | `{ "success": false, "message": "Please log in to view orders." }` |
| Missing Bearer token (`/auth/me`, `/orders`) \[Expected\] | 401 | `{ "message": "Unauthenticated." }` |
| OTP resend within 60s \[Expected\] | 429 | `{ "success": false, "message": "Please wait 42 seconds before requesting a new OTP." }` |
| Rate limit exceeded \[Expected\] | 429 | `{ "message": "Too Many Attempts." }` |

### Confirmed Real `422` Empty-Body Responses (Postman)

* `POST /orders`: required `customer_name`, `customer_phone`, `delivery_area`, `delivery_address`, `items` (`"The customer name field is required. (and 4 more errors)"`).
* `POST /orders/{orderId}/cancel`: required `phone`.
* `POST /auth/otp/request`: required `phone`.
* `POST /builders/pc/compatibility`: required `components`.
* `POST /contact`: required `name`, `message` (`"The name field is required. (and 1 more error)"`).