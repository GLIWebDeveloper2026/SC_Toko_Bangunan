# Rencana Rekonsiliasi — Astro Storefront + Laravel Contract

**Status:** pending approval  
**Dibuat:** 2026-08-01  
**Target:** `frontend/e-commerce/`, `backend/`, dan dokumentasi sumber kebenaran `docs/`  
**Menggantikan untuk eksekusi:** `astro-ecommerce-superpower.md` tetap dipertahankan sebagai riwayat audit; rencana ini adalah baseline implementasi.

## 1. Ringkasan keputusan yang dibekukan

1. **Checkout wajib login sebagai customer.** Pengunjung masih dapat menjelajah katalog, tetapi `POST` checkout, alamat, profil, dan histori order memerlukan Sanctum user dengan role `customer`. Keputusan ini dipilih pengguna pada 2026-08-01.
2. **Pembatalan setelah transfer dikonfirmasi memakai refund manual.** Cancel order `reserved` melepas reservasi stok atomik lalu memindahkan payment ke `refund_pending`; admin menandai `refunded` setelah transfer keluar. Order `fulfilled` tidak dibatalkan melalui endpoint ini; gunakan return/reversal sesuai `docs/FLOWS.md:188-197`.
3. **Delivery MVP tanpa ongkir di sistem.** `grand_total` hanya total barang; UI menyatakan ongkir/koordinasi delivery dikonfirmasi toko di luar sistem. Tidak ada courier rate, GPS, maupun payment gateway (`docs/PRD.md:90-101`, `docs/PRD.md:127-133`).
4. **Storefront memakai Astro SSR, tanpa framework client.** Gunakan Astro `>=5.7`, `output: 'server'`, `@astrojs/node` mode `standalone`, Actions, dan Sessions. Katalog/cart/account/checkout tidak diprerender; static marketing/legal route saja memakai `prerender = true`.
5. **Semua browser-to-Laravel call melewati Astro page/Action server-side.** Sanctum token hanya berada dalam Astro Session server-side; `API_BASE_URL` adalah *server-only configuration*, bukan `PUBLIC_*`.
6. **Dokumentasi `docs/` menjadi kontrak sebelum UI checkout dikerjakan.** `docs/README.md:1-4` menetapkan dokumen sebagai source of truth; perubahan customer-account, tracking token, payment refund, dan endpoint harus ditulis ke sana terlebih dahulu.

## 2. Fakta implementasi dan selisih kontrak

| Area | Fakta terverifikasi | Keputusan/rencana koreksi |
|---|---|---|
| Customer auth | Register sudah menolak `role`/`customer_id` (`backend/app/Http/Requests/Auth/RegisterRequest.php:24-30`) dan membuat `Customer` + `User(Customer)` dalam transaksi (`backend/app/Http/Controllers/Api/AuthController.php:25-47`). | Jangan mengulang migration/role ini. Lengkapi test negatif dan sinkronkan docs yang masih hanya mengenal staff (`docs/DATA_DICTIONARY.md:4-14`, `docs/API_IMPLEMENTATION_PLAN.md:10-35`). |
| Customer API | Ada working-tree endpoint customer `/customer/me`, address CRUD, dan order ownership (`backend/routes/api.php:47-59`; controller ownership `backend/app/Http/Controllers/Api/CustomerOrderController.php:17-35`). | Anggap sebagai perubahan **belum tervalidasi**, bukan contract selesai: review/deduplikasi dengan pekerjaan lokal terlebih dahulu, lalu tambah test ownership dan update docs. |
| Catalog publik | Route legacy product ada (`backend/routes/api.php:67-76`), tetapi resource umum memuat barcode, aliases, internal inventory bila diload (`backend/app/Http/Resources/ProductResource.php:12-27`); `show` memuat inventory dan seluruh harga (`backend/app/Http/Controllers/Api/ProductController.php:76-81`). | Pakai resource/controller namespace `Storefront` yang sudah mulai ada di working tree, dan jadikan endpoint storefront satu-satunya kontrak Astro. Tidak kirim `on_hand`, `reserved`, barcode, aliases, customer tier, atau master price row. |
| Media | Kolom `products.image_url` telah ditambahkan (`backend/database/migrations/2026_08_01_045906_add_image_url_to_products_table.php:8-13`), tetapi resource umum belum mengeluarkannya (`backend/app/Http/Resources/ProductResource.php:12-28`). | DTO storefront mengirim `image_url`; frontend menampilkan fallback netral untuk null, tanpa membuat foto produk. |
| Pricing | Service lama menerima arbitrary `customer_id` dan `manual_discount` (`backend/app/Http/Controllers/Api/PricingController.php:17-30`), memprioritaskan retail dan tidak memfilter masa berlaku (`backend/app/Services/PricingService.php:35-84`). Ini melanggar harga umum 9/10 dan tier customer (`docs/BUSINESS_RULES.md:60-77`, `docs/ACCEPTANCE_TESTS.md:20-34`). | Pisahkan quote staff dari quote storefront. Customer diambil dari token; discount manual tidak diterima endpoint storefront. Harga harus current, fail-closed `422`, dan anonymous hanya memakai tier publik `retail`/`wholesale`. |
| Online checkout | Endpoint legacy masih publik (`backend/routes/api.php:202-209`); `store()` membuat order/items tanpa satu transaksi, payment, idempotency, customer, atau snapshot alamat (`backend/app/Http/Controllers/Api/OnlineOrderController.php:28-71`). | Ganti kontrak menjadi checkout role customer, atomic order+items+payment, dan idempotensi server-side. Route publik lama dihapus/ditutup setelah endpoint customer tersedia. |
| Payment/reservation | `confirmPayment()` hanya reserve dan status order (`backend/app/Services/OnlineCheckoutService.php:18-32`); payment table mendukung banyak payment per order (`backend/database/migrations/2026_08_01_030858_create_payments_table.php:10-21`). | Buat satu pending transfer saat checkout; confirmation mengunci order/payment/inventory dan mengubah payment+reservation dalam satu transaksi. Refund manual jadi state eksplisit. |
| Tracking | Working tree telah memiliki `tracking_token` (`backend/database/migrations/2026_08_01_045905_add_storefront_columns_to_orders_table.php:10-19`) dan resource redacted (`backend/app/Http/Resources/Storefront/OrderTrackingResource.php:21-49`). Controller sekarang masih memberi `Order not found` dan perlu diverifikasi throttle/route final (`backend/app/Http/Controllers/Api/OrderTrackingController.php:14-24`). | Gunakan token opaque bervalidasi tinggi, `throttle:tracking`, respons 404 generik/envelope, dan hanya DTO tracking redacted. Tidak ada fallback lookup order number. |
| Rate limits | Limiter `auth`, `search`, `checkout`, dan `tracking` sudah didefinisikan (`backend/app/Providers/AppServiceProvider.php:26-42`); route tracking harus dipastikan memakai limiter. | Reuse limiter, dokumentasikan angka dan `Retry-After`, lalu feature-test 429 pada tiap surface. |
| Frontend | `frontend/e-commerce/` belum memiliki source/package, hanya plan. | Bootstrap minimal dari nol; jangan mengasumsikan scaffold atau menghapus file frontend. |
| Tests/runtime | Legacy API flow test lulus **17 test / 56 assertion** pada working tree 2026-08-01 (`backend/tests/Feature/Api/FullFlowTest.php:42-297`), tetapi belum mencakup contract storefront. CLI `php artisan db:table` gagal karena PHP `intl` tidak tersedia; test suite tetap berjalan. | Tambah feature tests contract, gunakan Laravel Boost `database-schema` untuk read-only schema inspection pada eksekusi; jangan bergantung pada command table tersebut. |

## 3. Kontrak API yang harus dibekukan

Semua respons memakai envelope yang sudah ada: `success`, `message`, `data`, dan pagination `meta` (`backend/app/Http/Traits/ApiResponse.php:15-70`). Validation failure harus selalu `422` dengan `errors`; not-found publik harus envelope `404` tanpa membedakan token/order; throttling harus `429` dan membawa header `Retry-After`.

### 3.1 Catalog storefront (public)

| Endpoint | Contract final |
|---|---|
| `GET /storefront/categories` | Kategori aktif untuk chip/filter. |
| `GET /storefront/products?q=&category_id=&page=&per_page=` | Satu endpoint paginated yang mendukung kombinasi query dan kategori. `q` mencari name/SKU/barcode/alias di backend, tetapi response tidak mengekspos barcode/aliases. `per_page` dibatasi server-side. |
| `GET /storefront/products/{product}` | Detail aman: ID, nama, slug metadata, deskripsi, `image_url`, kategori, sellable unit/precision, availability boolean, dan display price anonim yang berlaku. Tidak mengirim `on_hand`/`reserved`, semua price master, atau internal inventory. |
| `GET /storefront/products/popular` | Produk populer dalam DTO publik yang sama. |
| `POST /storefront/quote` | Input `product_unit_id`, `quantity`. Quote anonymous hanya memakai tier public `retail` dan `wholesale`; tidak menerima `customer_id` atau `manual_discount`. `422` jika unit tidak sellable, precision salah, quantity invalid, atau harga current tidak tersedia. |
| `POST /customer/quote` | Role customer. Input sama; customer/tier berasal dari `request->user()->customer`, tidak dari body. |

**Pricing policy:** storefront uses the **same PricingService/master prices as POS**, so there is no channel-specific online price. Current berarti `is_active = true`, `valid_from <= now`, dan `valid_until IS NULL OR valid_until > now`. Untuk customer bertier, pilih threshold terbesar pada tier mereka yang `<= quantity`; jika tidak ada harga tier customer, fallback hanya ke policy public. Untuk anonymous/public fallback, cari `retail`/`wholesale` current dengan `minimum_qty <= quantity`, pilih `minimum_qty` terbesar, dan jika threshold sama pilih `retail`. Tidak ada fallback harga nol, future, expired, atau tier khusus lain. Ini mempertahankan BR-09/BR-10 tanpa mengekspos tier pelanggan.

### 3.2 Customer/checkout (Sanctum + `role:customer`)

| Endpoint | Contract final |
|---|---|
| `GET/PUT /customer/me` | Profile customer milik principal. Email update mengubah `users` dan `customers` atomik serta menegakkan uniqueness. |
| `GET/POST/GET/PUT/DELETE /customer/addresses[/{address}]` | CRUD alamat milik principal. Default address dipertahankan atomik; ID lintas akun selalu `404`. |
| `GET /customer/orders`, `GET /customer/orders/{order}` | Hanya order online milik customer; detail authenticated dapat memuat contact/address/payment miliknya. |
| `POST /customer/orders` | Checkout transfer. Header `Idempotency-Key` UUID; customer diturunkan dari token. Body berisi lines, fulfillment, recipient/phone, address ID atau alamat baru delivery, delivery notes, optional reference number. Tidak menerima totals, price, customer ID, manual discount, tracking token, atau fingerprint. |
| `PATCH /customer/orders/{order}/payment-reference` | Opsional, sebelum confirmation; customer hanya dapat menyimpan `reference_number` pada pending transfer miliknya. Tidak ada upload bukti. |

**Checkout policy:**
- Pickup memerlukan recipient + phone dan menolak address payload.
- Delivery memerlukan address owned by customer atau address baru valid. Backend menyimpan recipient, phone, label, address line, city, postal code, dan delivery note sebagai snapshot immutable pada order.
- `delivery_fee = 0`/tidak dipungut di aplikasi; `grand_total` selalu merchandise total dan UI menjelaskan delivery coordination berada di luar total.
- Action canonicalize lines (aggregate/sort by `product_unit_id`, normalize decimal), include customer and fulfillment snapshot in a SHA-256 **server-calculated** fingerprint, lalu menjalankan create/replay dalam satu database transaction. Key+fingerprint sama mereplay order/pending payment pertama; key sama+fingerprint berbeda memberi `409`; failure rollback tidak meninggalkan order/item/payment.
- Transaction mengunci/memvalidasi unit sellable, precision, current quote, and availability. Pending transfer **tidak** membuat reservation (`docs/BUSINESS_RULES.md:39-42`).

### 3.3 Admin payment, fulfillment, cancellation, refund

| Transition | Atomic behavior |
|---|---|
| `pending_payment` + `pending` transfer → `reserved` + `confirmed` payment | Lock fresh order, exactly-one transfer payment, dan inventory rows; set `confirmed_by`/`paid_at`, `paid_total = grand_total`, `due_total = 0`, reserve, lalu update order. Repeated confirm adalah successful replay hanya jika sudah confirmed/reserved; semua state lain `422`/`409` by contract. |
| Confirm tetapi availability tidak cukup | Tidak ada reservation atau auto-cancel. Payment tetap `confirmed`, monetary aggregates tetap paid, dan order menjadi `payment_review` dengan reason/audit. Online admin menyelesaikan di luar sistem lewat substitusi/backorder coordination atau menjalankan cancellation/refund manual; customer melihat status review, bukan “unpaid”. |
| `reserved` → `fulfilled` | Lock active reservations, subtract `on_hand` dan `reserved`, create exactly one `sale_out` movement, mark reservations fulfilled, update order. (`docs/BUSINESS_RULES.md:43-50`). |
| Customer cancellation while `pending_payment` | Customer may cancel only their own pending order. Void the single pending payment (if it exists), mark order cancelled; no reservation or refund. |
| Admin cancellation while `pending_payment` | Online admin may cancel with an audit reason; same void/no-reservation behavior. |
| `reserved` cancellation | Online admin only: lock/release reservations (`docs/BUSINESS_RULES.md:52-55`), mark payment `refund_pending`, mark order cancelled in one transaction. There is no pickup auto-expiry in MVP. |
| `payment_review` → `cancelled` + `refund_pending` | `POST /online/orders/{order}/start-refund`, role `owner/admin/online_admin`, accepts a required reason. It locks the confirmed payment and fresh order. For `payment_review`, it creates no release because no reservation exists; for `reserved`, it releases exactly once. In both paths it marks the order cancelled and payment `refund_pending`; same-state identical replay returns `200`, conflicting retry returns `409`. |
| Late transfer after a voided/cancelled pending order | `POST /online/orders/{order}/record-late-transfer`, role `owner/admin/online_admin`, accepts required decimal-string `received_amount` equal to `grand_total`, required receipt reference (max 100), and reason. It locks the cancelled order and its sole void transfer payment, records the receipt as `refund_pending`, sets `paid_total = received_amount`, `due_total = 0`, `refund_amount = received_amount`, and keeps the order cancelled. Same finalized input replays `200`; a different retry returns `409`; mismatched amount remains an explicit manual-review error and never reopens the order. |
| `refund_pending` → `refunded` | `POST /online/orders/{order}/record-refund`, role `owner/admin/online_admin`, accepts required decimal-string `refund_amount` equal to the captured payment amount, required `refund_reference` (max 100), and required reason. It records `refunded_by`/`refunded_at`; a retry with the same finalized values replays `200`, while a different retry returns `409`. The original payment is never deleted; `paid_total` remains the captured amount, `due_total` remains zero, and `refunded_amount` is recorded separately. This is manual bank execution; it cannot be DB-atomic with the bank transfer. |
| `fulfilled` cancellation request | Reject; use documented return/void/reversal flow (`docs/FLOWS.md:188-197`). |

`PaymentStatus`/schema/docs need explicit `refund_pending` and `refunded` states; `payments` needs `refund_amount`, `refund_reference`, `refunded_by`, `refunded_at`, `refund_reason`, and late-transfer audit fields. The service must not silently convert paid money into generic cancellation. A database constraint/index plus locked order row must enforce one checkout transfer payment without restricting legitimate POS/receivable payments.

### 3.4 Public tracking

`GET /storefront/orders/{tracking_token}` is the only public tracking lookup. It is throttled by the already-wired `tracking` limiter on the current route (`backend/routes/api.php:217`); renaming it into the final `/storefront` group is a contract migration, not new hardening. The response exposes a current-state stepper only—**not** invented historical timestamps—plus generic payment state, totals, item snapshots, fulfillment type, and ordered-at timestamp. It excludes customer identity, address, phone, payment reference, admin/actor IDs, inventory, and internal notes. Unknown/malformed/revoked token has one generic 404 response.

### 3.5 Residual policy details to freeze in the contract

The following are intentionally defined before coding—not left as implicit implementation behavior:

- **Existing customer linkage:** MVP self-registration always creates a new Customer. Linking a legacy Customer/tier/history to a storefront user is explicitly out of scope; do not add recovery/invite/linking flow. `users.customer_id` remains unique.
- **Transfer reference:** it is optional, plaintext, maximum 100 characters, and mutable only by the order owner while payment/order remain `pending`. A reference change is auditable by timestamp; it never changes total, pricing, or reservation.
- **Pending-payment expiry/cancellation:** no automatic expiry in MVP, and pickup reservation has no separate TTL because reservation begins only after payment confirmation. The customer may cancel only their own `pending_payment` order; an online admin may cancel it with an audit reason. Both paths void the sole pending payment, never reserve stock, and do not refund because no payment was confirmed. A late transfer received after void/cancel moves that immutable payment to `refund_pending` under §3.3; it never reopens the order.
- **Registration session:** successful registration immediately establishes the Astro server session from Laravel’s register token, regenerates the Astro session ID, preserves the same-origin intended checkout URL and cart, then redirects there. No token reaches browser JavaScript or storage.
- **Customer cancellation authority:** customer UI/API may cancel only the owned `pending_payment` order. `reserved`, payment-review, refund, and fulfilled cases are administered by staff; customer may only view their state.
- **Payment invariant:** an online order has exactly one transfer payment. Enforce this with an order-level unique constraint (or partial unique index when the selected database supports it) and service-level lock; payment retries replay the existing record.
- **Decimals and price conflicts:** client wire quantities/prices are decimal strings, never JavaScript floats. The backend accepts only unit precision, performs arithmetic with the existing decimal/BCMath convention, treats `valid_from` as inclusive and `valid_until` as exclusive, and rejects overlapping active price windows for the same product-unit/tier/minimum-quantity rather than selecting arbitrarily.
- **Timeline:** MVP tracking is a current-state stepper derived from the order/payment/reservation state. It must not show per-transition timestamps or invent audit history; add a dedicated state-transition ledger only if actor-level history is later required.

## 4. Documentation reconciliation (hard gate)

Before the frontend checkout is implemented, update these documents in one consistent change set:

1. `docs/README.md`: replace the stale recommended Inertia/React stack (`:21-29`) with Laravel API monolith + Astro SSR storefront while retaining one unified POS/inventory source of truth.
2. `docs/PRD.md`: retain online catalog/order P0 (`:103-116`), explicitly add login-required customer checkout/account/address/history as confirmed storefront scope; state delivery fee excluded from total and manual refund handling.
3. `docs/BUSINESS_RULES.md`: add customer identity/ownership, public versus customer pricing, current-price semantics, delivery snapshot/zero fee, idempotent online checkout, payment-review/refund lifecycle, token tracking, and rate-limit behavior while preserving stock rules BR-01 through BR-07 (`:4-55`).
4. `docs/DATA_DICTIONARY.md`: add `users.customer_id`/`customer` role, `customer_addresses`, immutable order contact/address/tracking/fingerprint fields, payment-review/refund fields/statuses, their foreign keys/indexes, and idempotency uniqueness semantics. Existing orders/payments definition is at `:151-214`.
5. `docs/ERD.md`: render User–Customer (one customer user; staff has null customer), Customer–Address, Order tracking/snapshot, and payment/refund relationships. Preserve the unified stock relation (`:25-48`).
6. `docs/FLOWS.md`: replace public order-number tracking with opaque token, add logged-in checkout, quote refresh, payment-review on insufficient availability, all cancellation/refund transitions, and no-fee delivery disclosure. Preserve reserve/fulfill/release flow (`:26-75`, `:188-197`).
7. `docs/API_IMPLEMENTATION_PLAN.md`: replace HTTP base URL (`:4-7`) with HTTPS deployment placeholder, revise online endpoints (`:157-181`) to the above contract, document endpoint auth/status/error envelopes, and clarify Astro SSR client is server-to-server (CORS does not secure this path).
8. `docs/IMPLEMENTATION_PLAN.md`: update legacy Laravel public-store/Next framing (`:4-20`) to Laravel API + Astro SSR storefront, with no separate stock database.
9. `docs/ACCEPTANCE_TESTS.md`: preserve AC-01–AC-17 (mark POS/backend-owned cases rather than dropping them), then add AC-18+ storefront contract scenarios listed in §7.
10. `docs/ASSUMPTIONS_AND_RISKS.md`: replace resolved delivery-fee/pickup-expiry questions (`:64-75`) with zero-fee/no-auto-expiry decisions and record payment-review/manual-refund operational risks.

## 5. Execution phases

### Phase 0 — Protect in-flight work and freeze documentation

1. **Preserve a recoverable baseline before any edit.** Record backend HEAD SHA, `git status --short --branch`, changed-file inventory, and untracked-file inventory. Then have the user choose and verify one recovery artifact: checkpoint commit, `git stash --include-untracked`, or exported patch outside the repository. No code, migration, or docs edit begins before that artifact can be restored.
2. Start Laravel Boost from `backend/.mcp.json` and use Boost tools before Laravel edits: `search-docs` for Sanctum, validation, transactions/locks, rate limiting, API Resources; `database-schema` for affected tables; `route:list`/Boost equivalent for final routes; `database-query` only read-only. If the MCP bridge is unavailable, record that limitation and use documented Laravel tooling—not `tinker` scripts.
3. Rotate the exposed test-database credential, remove it from versioned PHPUnit configuration, provision an isolated disposable PostgreSQL database, and add a test bootstrap guard that rejects a non-test database/host. Document exact fixture, connection, parallel/concurrency command, and cleanup process. Do not copy credentials into docs, plans, frontend env examples, logs, or commits.
4. Apply the ten documentation changes in §4 as one contract gate. Add an endpoint/status/payload table and an `AC ID | owner | layer | fixture | test/command | expected assertion | status` traceability matrix. Preserve AC-01–AC-17 (mark POS/backend-owned ones); new storefront cases begin AC-18.
5. Define release configuration values (not secrets): HTTPS Laravel and Astro origins, bank transfer display instructions, rate-limit values, and site URL. Do not retain the current HTTP host as a production example (`backend/.env.example:1-64`; legacy docs `docs/API_IMPLEMENTATION_PLAN.md:4-7`).

**Gate:** recovery artifact is proven, isolated test database is proven, and reviewers can trace each endpoint, transition, database field, and acceptance test to a `docs/` contract; the user decisions in §1 appear there verbatim.

### Phase 1 — Complete and prove Laravel storefront contract

1. Finish/review customer role, registration, staff provisioning, `customer_id`, address model/controllers/requests/resources that exist in the working tree. Enforce role separation: customer receives 403 from staff/POS/admin routes, staff receives 403 from `/customer/**`.
2. Implement/finish dedicated `Storefront` controllers/resources and route group. Refactor legacy `ProductController` only when staff endpoints can remain backward-compatible; do not reuse `ProductResource` for public data.
3. Centralize current public/customer quote selection in existing `PricingService`; keep manual discount confined to the staff/POS authorization flow. Add one small domain exception/render mapping so invalid/no-price returns envelope `422`, never `0.00`.
4. Replace legacy public online create with authenticated customer checkout and move all persistence to `OnlineCheckoutService` transaction. Add request classes to validate delivery/pickup variants and unit precision; recalculate every amount on the server.
5. Implement payment creation, locked confirmation, `payment_review`, fulfilled movement, guarded cancellation, and the three authorized manual-money actions—`start-refund`, `record-late-transfer`, `record-refund`—using existing `ReservationService`/`InventoryService` rather than a second inventory path. Review nested transaction/lock ordering so all flows lock order, payment, and products in deterministic ID order.
6. Finish tracking token generation and redacted DTO. Remove the legacy order-number public route rather than supporting two public identifiers. Wire `tracking` throttle; reuse existing auth/search/checkout limiters (`backend/app/Providers/AppServiceProvider.php:31-42`).
7. Configure trusted proxy/HTTPS at deployment; CORS allowlists are only needed for deliberately browser-direct Laravel calls, not the planned Astro server-to-server path. Validate neither Laravel URL nor bearer token is sent over HTTP in staging/production.

**Gate:** a fresh database migrates; all docs contract endpoints work; existing POS/reservation/return behavior remains intact. At planning time the legacy flow suite regressed during in-flight pricing changes (4 of 17 tests failed with `422`, including POS and online creation); resolve this before claiming the backend gate passes.

### Phase 2 — Bootstrap Astro shell and public catalog

1. Create `frontend/e-commerce/package.json`, `astro.config.mjs`, `tsconfig.json`, `.env.example`, `src/`, and only the Astro Node adapter dependency. Pin Astro `>=5.7` and compatible official Node adapter; do not add React/Vue/Svelte, Axios, state/query library, or component library.
2. Configure `output: 'server'`, Node `standalone`, server env schema via `astro:env/server`, and `API_BASE_URL` as server-only configuration. Keep dynamic pages/actions on demand; static marketing/legal route uses `prerender = true` only where it has no session/API freshness requirement.
3. Implement server-only `src/lib/api.ts`: timeout, JSON accept header, optional bearer token, envelope parsing, and small typed failure mapping. The `server-only` filename is convention, so no client component/script may import it.
4. Build global CSS and `BaseLayout`, header/footer/skip-link/error pages. Translate only relevant POS design tokens: Blue 500 primary (`frontend/nextJslomba/frontend/design.md:34-51`), white/slate surfaces (`:55-89`), 8px spacing (`:161-177`), 20px cards (`:334-359`), 48px controls (`:528-560`, `:580-602`), and responsive thresholds (`:656-678`). No sidebar, charts, admin dark-mode control, or POS dashboard copy.
5. Implement home, `/produk`, `/produk/[id]` via final storefront DTO. URL `q`, `category`, `page` must be shareable. Support HTML search/form baseline, empty/error state, image dimension/ratio, and loading skeleton.

**Gate:** `astro check` passes; catalog data comes from final Laravel storefront endpoint; no internal availability/counts or Sanctum tokens appear in HTML/client bundle.

### Phase 3 — Session cart and customer account

1. Store cart lines only as `{ product_unit_id, quantity }` inside Astro Session. On every cart mutation, call quote endpoint; never make session price authoritative.
2. Use Astro Actions with native POST forms (`accept: 'form'`) for cart/auth/profile/address. Successful registration and login both regenerate the Astro Session, persist token/user only server-side, preserve cart plus same-origin intended checkout URL, and redirect without a second login request; logout destroys the session. `Astro.locals.user` is request scoped.
3. Protect `/akun/**` and `/checkout` from Astro middleware running on the regular Node runtime; do not use edge middleware because Astro Sessions are not supported there.
4. Preserve a pre-login cart through session regeneration and route customer account actions to ownership-enforced Laravel endpoints.
5. Implement address selection/new address at checkout, profile update, address CRUD, and order history/detail. No credit, receivable, returns, customer-member management, or staff administration UI belongs to this storefront scope.

**Gate:** token is absent from localStorage, HTML, view source, client props, and logs; account A cannot read/edit account B; cart survives refresh and login.

### Phase 4 — Checkout, payment state, and public tracking

1. Astro checkout Action generates/reuses an idempotency UUID in a **hidden form input**, then sends it server-to-server as `Idempotency-Key` to Laravel. Native browser form cannot set arbitrary headers.
2. Use POST/redirect/GET plus session flash for feedback. Do not treat Action result as durable state across reload; read persisted customer order/tracking data instead.
3. Render pickup/delivery conditional fields, no-fee disclosure, pending transfer instruction, optional reference update, order number, and opaque public tracking link.
4. Render tracking status, generic payment state, safe item/totals/fulfillment data, retry guidance after 429, recoverable 422 errors, and manual refresh. Optional polling only while document visible.
5. On cancel/refund state, customer sees clear “refund diproses manual” state but no sensitive bank/admin information.

**Gate:** two submits with same key create/replay exactly one order and one pending payment; different payload with same key returns 409 and leaves cart unchanged; payment confirmation/reservation/refund state is visible correctly.

### Phase 5 — Accessibility, visual finish, deployment proof

1. Test 390px, 768px, and 1440px: no overflow; usable header drawer/search/cart; 44px touch targets; keyboard navigation; focus visible; labels/errors linked to fields; status not color-only; `prefers-reduced-motion`; skeleton for local waits and spinner only for global submit (`frontend/nextJslomba/frontend/design.md:625-678`).
2. Add title/description/canonical, 404/500 safe pages, and product structured data only when API facts support it.
3. Run the **Impeccable detector once after UI is functionally complete**, then a separate visual/a11y review. Do not invoke it as a substitute for implementation or before changed UI exists.
4. Build against dummy non-secret environment values; inspect output for token/config leakage. Deploy Astro and Laravel over HTTPS. Node Session filesystem storage is only for one instance with a persistent volume; choose storage by actual deployment target before replica/edge scaling: Netlify Blobs, Vercel external driver, Cloudflare KV with eventual-propagation caveat—not generic “Redis/KV”.

**Gate:** production build/type check pass; browser smoke flow works against HTTPS backend; visual review approves; no TODO/mock/test-only path in changed storefront code.

## 6. RALPLAN-DR decision summary

### Principles

1. Unified Laravel inventory remains authoritative across POS and storefront (`docs/BUSINESS_RULES.md:25-41`).
2. Price, stock, payment, and customer identity are validated server-side at every final transition.
3. Public endpoints expose only data needed to buy/track; private data is ownership-scoped.
4. Ship the minimal Astro storefront that fulfills confirmed customer checkout, without copying POS admin chrome or adding a client framework.
5. Documentation, backend contract, and acceptance proof change together.

### Decision drivers

1. Prevent overselling and financial inconsistency during payment confirmation/cancellation.
2. Prevent account/order/price leakage while keeping a simple customer purchase flow.
3. Keep scope deliverable from an empty Astro directory while reusing the existing Laravel monolith and services.

### Options considered

| Option | Pros | Cons | Outcome |
|---|---|---|---|
| **A. Astro SSR + Actions + server Session** | Keeps Sanctum token off browser; forms work without JS; uses minimal client code. | Requires Node runtime/session storage planning. | **Chosen.** |
| B. Browser calls Laravel directly with token/localStorage | Less Astro server code. | Token exposure, CORS surface, duplicate client API/error state. | Rejected for security and inconsistent UX. |
| C. Guest checkout with opaque tracking only | Smaller account scope; aligns with legacy public create route. | Conflicts with confirmed login-required customer checkout; cannot provide authoritative profile/address/history ownership. | Rejected by explicit user decision. |
| D. Add React SPA inside Astro | Reuses prior Next mental model. | More dependency/hydration/state complexity with no user need. | Rejected. |

## 7. Test and verification matrix

### Laravel PHPUnit feature tests

Create targeted PHPUnit feature tests (for example `tests/Feature/Api/StorefrontContractTest.php` plus existing `FullFlowTest.php`), covering:

1. Public registration always creates `role=customer`/owned Customer and rejects `role`/`customer_id`; only owner can provision staff.
2. Customer/staff route cross-denial; profile/address/order ownership isolation; default-address transaction behavior.
3. Storefront product redaction (no on_hand/reserved, barcode, aliases, price master); safe image and availability boolean.
4. Combined catalog `q + category_id + page`; public search matches name/SKU/barcode/aliases internally but returns redacted DTO.
5. Current price boundaries; public quantity 9 retail/10 wholesale; customer tier precedence; special tier non-leak; no valid price => `422`; precision/non-sellable unit rejection.
6. Checkout needs role customer; pickup/delivery validation; immutable order snapshots; delivery price disclosure/zero computed fee.
7. Same idempotency key+same canonical request gives one order/one payment; JSON key-order differences replay the same order; a corrected payload after a `422` uses a new key; same key+different fingerprint is `409`; rollback produces none or consumes no key.
8. Concurrent checkout and confirmation paths lock inventory; pending transfer does not reserve; confirmation makes one confirmed payment/active reservation and correctly sets aggregates. Insufficient stock yields `payment_review`, no reservation, no auto-cancel, and no false unpaid state.
9. Exactly-one checkout transfer payment is proven under concurrent requests; `record-refund` replay with identical finalized data is idempotent, a changed retry is `409`, and original payment/audit data remains immutable.
10. Cancel/fulfill/confirm/refund transition guards under retry and concurrent requests: release once, refund audit once, one `sale_out` movement per fulfilled reservation, loser gets `409`, and fulfilled cancellation is rejected under BR-06/BR-07.
11. Lines using multiple sellable units aggregate in base quantity before availability checks; conversion/price/address/product snapshots remain unchanged after master changes; stale-cart requotes give actionable `422` without discarding cart input.
12. Payment-reference update races admin confirmation on the same locked order/payment; it is rejected after confirmation. A late transfer after a voided pending order becomes `refund_pending` without reopening the order.
13. Tracking token length/uniqueness, generic unknown response, no exact availability count, and redaction; limiter 429. Assert current rate policy: auth 5/min keyed by lower-cased email+IP; search 60/min/IP; checkout 10/min/customer-or-IP; tracking 30/min/IP (`backend/app/Providers/AppServiceProvider.php:31-42`), each including `Retry-After`.
14. Validation error envelopes contain `success=false`, `message`, and `errors`; existing POS pricing/reservation/return/receivable flow suite remains green.

### Astro checks and browser smoke

1. `astro check`, production build, and bundle/HTML inspection verify no token or `API_BASE_URL` leakage.
2. Home → search "semen" → category filter → product; quote 9 then 10; add/update/remove cart; refresh.
3. Register → automatically authenticated, regenerated Astro server session → preserved cart + same-origin intended checkout URL → profile/address → checkout pickup and delivery → duplicate submit retry → pending-transfer order + opaque tracking. Assert no separate login request or browser token storage.
4. Admin confirms payment via authorized Laravel API → tracking reserved → fulfill → fulfilled; test insufficient stock and cancel/refund-pending.
5. Keyboard-only test, slow network/error recovery, rate-limit retry guidance, 390/768/1440 screenshots, reduced motion, and no horizontal overflow.

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Existing uncommitted backend work conflicts with execution | Phase 0 audits/retains it deliberately; no reset/overwrite. |
| Docs and code drift again | Contract changes update PRD, rules, DD, ERD, flow, API plan, acceptance tests in one reviewed set. |
| Online payment arrives after stock is gone | Locked confirmation creates no reservation or auto-cancel: payment stays confirmed and order enters `payment_review`. `refund_pending` follows only an explicit authorized `start-refund` transition, which remains auditable. |
| Customer/private price leaks through public catalog | Dedicated storefront resources and public pricing policy; resource-redaction tests. |
| Duplicate checkout/payment | Server fingerprint + unique idempotency key + one atomic create transaction. |
| Browser token leak | Astro server session/API client; build inspection; no browser-direct Laravel auth. |
| Node filesystem session lost at scale/restart | Single Node instance only with persistent volume; choose deployment-specific shared driver before scaling. |
| UI copies inappropriate POS admin layout | Reuse tokens and component quality only; storefront has customer navigation and no admin sidebar/charts. |

## 9. ADR

- **Decision:** Build an Astro SSR storefront with login-required customer checkout against a reconciled Laravel API contract.
- **Drivers:** unified inventory correctness, payment/refund traceability, token containment, and an empty frontend directory requiring a minimal architecture.
- **Alternatives considered:** guest checkout, browser-direct Laravel SPA, and React-in-Astro; see §6.
- **Why chosen:** It meets the confirmed customer-account scope while preserving server-side authority for price, stock, and identity with minimal dependencies.
- **Consequences:** Laravel docs/schema/API/tests must be updated before checkout UI; Astro must run on Node with intentional Session storage; browser interactions are intentionally limited to small enhancements.
- **Follow-ups:** choose a production host/session driver before multi-instance deployment; only then reassess scale-out, external courier, gateway, and guest checkout.

## 10. Plan changelog

- Reconciled stale assumptions from the original plan with current backend working tree: customer role/address/image/tracking groundwork exists but is incomplete/unverified.
- Recorded explicit user decisions: **login-required checkout** and **manual refund**.
- Corrected Astro specifics: SSR output, minimum Sessions version, hidden-field idempotency bridge, durable PRG feedback, Node session storage, deployment-specific drivers, and HTTPS scope.
- Removed incorrect requirements that a server-only Astro/Laravel path needs browser CORS or has browser mixed-content solely because Laravel is server-fetched.

**Execution remains pending approval. No source code, migration, or documentation content has been changed by this planning step.**
