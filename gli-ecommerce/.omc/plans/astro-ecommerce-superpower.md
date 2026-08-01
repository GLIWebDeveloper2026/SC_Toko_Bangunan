# Rencana Superpower — Sumber Rejeki Astro E-commerce

**Status:** pending approval  
**Target implementasi:** `frontend/e-commerce/`  
**Cakupan terkonfirmasi:** storefront end-to-end — katalog, pencarian/filter, detail produk, keranjang, autentikasi pelanggan, checkout, pembayaran transfer manual, pelacakan pesanan, profil, alamat, dan histori pesanan.  
**Batas:** rencana ini belum mengubah source code.

## 1. Ringkasan kebutuhan dan sumber kebenaran

- Produk adalah kanal e-commerce toko bangunan dengan inventori yang sama dengan POS; `available = on_hand - reserved`, stok tidak boleh negatif, dan reservasi online dibuat setelah pembayaran dikonfirmasi (`docs/PRD.md:5-17`, `docs/BUSINESS_RULES.md:26-55`).
- Produk memiliki banyak satuan transaksi dan seluruh stok dinormalisasi ke satuan dasar (`docs/BUSINESS_RULES.md:5-24`, `docs/DATA_DICTIONARY.md:33-73`).
- Harga ditentukan oleh satuan, tier pelanggan, minimum kuantitas, dan tanggal berlaku; snapshot transaksi tidak boleh berubah (`docs/BUSINESS_RULES.md:61-78`).
- MVP tidak memakai payment gateway atau kurir eksternal. Pembayaran online adalah transfer yang dikonfirmasi manual, fulfillment berupa pickup atau delivery (`docs/PRD.md:91-102`, `docs/ASSUMPTIONS_AND_RISKS.md:3-16`).
- Kontrak aktual backend mengalahkan dokumen scaffold historis: route aktif tersedia di `backend/routes/api.php:30-189` dan envelope API berada di `backend/app/Http/Traits/ApiResponse.php:16-71`.
- Aplikasi baru mewarisi bahasa visual biru/putih yang bersih, profesional, cepat, dan tidak melelahkan mata (`frontend/nextJslomba/frontend/design.md:10-30`). Untuk konsistensi, token terdokumentasi menjadi authority: primary `#3B82F6`, background `#F7FAFC`, border `#E5E7EB`, text `#111827/#6B7280`, status success/warning/danger, spacing 8px, dan radius 14–24px (`frontend/nextJslomba/frontend/design.md:34-177`). Runtime referensi memakai cyan `#00A1FF` (`frontend/nextJslomba/frontend/src/app/css/theme/default-colors.css:1-49`); nilai ini tidak dicampur agar tidak menciptakan dua primary.

## 2. Temuan kesiapan backend

### Sudah siap dipakai

| Fitur | Endpoint aktual | Auth | Bukti |
|---|---|---:|---|
| Kategori dan unit | `GET /categories`, `GET /units` | publik | `backend/routes/api.php:46-50` |
| Katalog, pencarian, populer, detail, harga | `GET /products`, `/products/search`, `/products/popular`, `/products/{id}`, `/products/{id}/prices` | publik | `backend/routes/api.php:51-55` |
| Pesanan online | `POST /online/orders` | publik | `backend/routes/api.php:182-189` |
| Pelacakan pesanan | `GET /online/orders/{order_number}` | publik | `backend/routes/api.php:188-189` |
| Siklus admin order | confirm payment, fulfill, cancel | `owner/admin/online_admin` | `backend/routes/api.php:131-140` |
| Staff auth | login/logout/me dengan Sanctum token | campuran | `backend/routes/api.php:30-37`, `backend/app/Http/Controllers/Api/AuthController.php:41-76` |

### Blocker storefront end-to-end yang wajib dibereskan dahulu

1. **Privilege escalation registrasi.** Register publik menerima `role`, dan controller menggunakan nilai itu; pengguna dapat meminta role staff (`backend/app/Http/Requests/Auth/RegisterRequest.php:24-31`, `backend/app/Http/Controllers/Api/AuthController.php:21-35`).
2. **Belum ada akun pelanggan.** Auth saat ini hanya mengenal user staff. Keputusan implementasi: gunakan tabel `users` dan guard Sanctum yang sama, tambah role `customer` serta relasi wajib `users.customer_id → customers.id` untuk role tersebut; registrasi membuat pasangan User+Customer dalam satu transaction. Middleware role staff yang ada tetap menolak customer, sedangkan route `/customer/**` mewajibkan role customer. Tidak membuat guard/token system kedua.
3. **Identitas checkout hilang.** `customer_name` dan `customer_phone` divalidasi tetapi tidak disimpan; hanya fulfillment dan notes yang masuk order (`backend/app/Http/Controllers/Api/OnlineOrderController.php:28-46`).
4. **Belum ada alamat/ongkir snapshot.** Delivery belum memiliki alamat penerima, kontak, atau delivery note yang immutable.
5. **Pembayaran online belum tercatat.** Confirm-payment tidak menerima bukti/reference dan tidak membuat/mengonfirmasi record `payments`; ia langsung mengubah `pending_payment → reserved` (`backend/app/Services/OnlineCheckoutService.php:18-32`).
6. **Tracking dapat ditebak dan payload terlalu luas.** Detail order publik memakai `order_number` dan `OrderResource` umum; perlu opaque tracking token serta DTO publik teredaksi yang tidak memuat customer, alamat lengkap, payment reference, atau data internal (`backend/routes/api.php:188-189`, `backend/app/Http/Resources/OrderResource.php:12-29`).
7. **Belum ada idempotensi checkout.** Order mempunyai kolom idempotency (`docs/DATA_DICTIONARY.md:152-170`), tetapi create online membuat order baru setiap request (`backend/app/Http/Controllers/Api/OnlineOrderController.php:40-71`).
8. **Katalog publik belum punya payload kartu yang cukup.** List tidak memuat inventory balance/harga aktif (`backend/app/Http/Controllers/Api/ProductController.php:17-29`); resource detail dapat menampilkan inventory internal lengkap jika relationship dimuat (`backend/app/Http/Resources/ProductResource.php:12-29`). Storefront hanya boleh menerima availability yang aman, bukan `on_hand/reserved` internal.
9. **Belum ada media produk resmi.** Model/resource tidak menyediakan gambar produk (`backend/app/Http/Resources/ProductResource.php:12-29`).
10. **API base terdokumentasi masih HTTP.** Browser HTTPS tidak boleh bergantung pada mixed-content API (`backend/docs/api_implementation_plan.md:3-8`).

## 3. Keputusan arsitektur

### Keputusan utama

Gunakan **Astro SSR dengan adapter Node**, Astro components untuk HTML/CSS, Astro Actions untuk mutasi, dan Astro Sessions untuk cart serta token Sanctum server-side. Laravel memakai satu Sanctum guard dengan role `customer` untuk storefront dan role yang sudah ada untuk staff. Tidak menambahkan React/Vue/Svelte, global state library, query library, axios, atau component framework.

```mermaid
flowchart LR
    B[Browser] -->|HTML/forms + minimal JS| A[Astro Node]
    A -->|Astro Actions| C[Server-only API client]
    C -->|HTTPS + Sanctum bearer| L[Laravel API]
    A -->|HttpOnly session cookie| S[Astro Session]
    S -->|cart + token + customer summary| A
```

### Alasan

- Mayoritas halaman bergantung pada katalog, cart, session, akun, atau status order yang berubah; SSR menghindari data basi dan menjaga token di server.
- Astro pages memberi file-based routing dan data loading; runtime `fetch()` berjalan per request pada SSR ([Astro Pages](https://docs.astro.build/en/basics/astro-pages/), [Data Fetching](https://docs.astro.build/en/guides/data-fetching/)).
- Astro Actions memberi validasi Zod, form handling, type-safe server functions, dan error standar tanpa API proxy boilerplate ([Astro Actions](https://docs.astro.build/en/guides/actions/)).
- Astro Sessions memang ditujukan untuk shopping cart/form state dan menyimpan data di server ([Astro Sessions](https://docs.astro.build/en/guides/sessions/)).
- Client JavaScript hanya dipakai untuk interaksi yang harus instan: quantity stepper, drawer mobile, cart count refresh, dan live quote. Komponen statis tetap HTML/CSS sesuai islands architecture ([Astro Islands](https://docs.astro.build/en/concepts/islands/)).
- `API_BASE_URL` adalah secret server environment; tidak memakai prefix `PUBLIC_`, sesuai batas env Astro ([Environment Variables](https://docs.astro.build/en/guides/environment-variables/)).

### Alternatif yang ditolak

- **SPA React di dalam Astro:** menyalin arsitektur Next lama, mengirim JS berlebih, dan menghilangkan manfaat Astro tanpa kebutuhan.
- **Browser langsung ke Laravel + token di localStorage:** lebih sedikit server code, tetapi meningkatkan paparan token, CORS, mixed-content, dan inkonsistensi error.
- **Static-only Astro:** katalog bisa dibangun statis, tetapi cart server-side, auth, harga, availability, checkout, dan order tracking memerlukan runtime.

### Batas deployment

- Default: `@astrojs/node` standalone, satu instance untuk MVP. Session driver bawaan cukup untuk demo/single instance.
- Bila target final Netlify/Vercel/Cloudflare, ganti hanya adapter dan session driver. Untuk multi-instance, session harus pindah ke Redis/KV; jangan menyimpan token pada in-memory store lintas replica.
- Laravel API wajib tersedia melalui HTTPS sebelum staging storefront.

## 4. UX/UI brief dengan Impeccable

### Job dan audience

Pelanggan umum maupun langganan datang melalui mobile saat membeli bahan untuk proyek. Mode utama adalah **Operate**: menemukan barang, memahami satuan/harga/stok, checkout, lalu memantau status tanpa kebingungan.

### Thesis visual

Storefront menerjemahkan dashboard Sumber Rejeki menjadi “rak toko digital yang tenang”: putih/slate dengan blue-500 sebagai aksi dan status, informasi satuan serta stok lebih menonjol daripada dekorasi. Tidak menyalin sidebar admin atau chart dashboard.

### Struktur utama

- **Header storefront:** logo/nama, search, kategori, link lacak pesanan, akun, cart; mobile menjadi drawer.
- **Home:** pesan “stok toko dan online tetap satu”, search utama, kategori, produk populer, cara pesan pickup/delivery, CTA lacak pesanan. Klaim hanya berasal dari PRD, tanpa testimoni/angka rekaan.
- **Catalog:** search, category chips, grid produk, pagination, empty/error/loading state. Filter MVP hanya query + kategori karena itu kontrak backend aktual.
- **Product detail:** gambar, nama/SKU, unit selector, quantity, retail/wholesale explanation, availability, quote total, add-to-cart.
- **Cart/checkout:** dua kolom desktop, satu kolom mobile; item/unit/qty di kiri, ringkasan sticky di kanan; pickup/delivery membuka field yang relevan saja.
- **Order tracking:** nomor order, status timeline, item, total, fulfillment, payment state, dan next action.
- **Account:** profil, alamat, histori order; tab desktop dan stacked navigation mobile.

### Design tokens dan interaction rules

- CSS custom properties dari `design.md`; spacing 8px; max content width konsisten; card radius 20px/padding 24px; button 48px; input 48px (`frontend/nextJslomba/frontend/design.md:334-360`, `frontend/nextJslomba/frontend/design.md:528-603`).
- Breakpoints: desktop `>=1280`, tablet `768–1279`, mobile `<768` (`frontend/nextJslomba/frontend/design.md:656-679`).
- Motion 200ms, transform hanya untuk feedback, dan wajib menghormati `prefers-reduced-motion` (`frontend/nextJslomba/frontend/design.md:209-241`).
- Skeleton untuk loading lokal; spinner hanya untuk submit global. Empty state menjelaskan tindakan pemulihan (`frontend/nextJslomba/frontend/design.md:625-653`).
- Target WCAG 2.2 AA: semantic landmarks/headings, keyboard penuh, focus visible, label nyata, error terhubung dengan field, target sentuh minimal 44px, live region untuk perubahan cart, contrast AA, dan bukan warna saja sebagai status.

## 5. Struktur file minimal yang direncanakan

```text
frontend/e-commerce/
├── astro.config.mjs
├── package.json
├── tsconfig.json
├── .env.example
├── PRODUCT.md
├── DESIGN.md
├── public/
│   └── images/products/        # aset produk seed yang benar-benar dipakai
└── src/
    ├── actions/index.ts        # auth, cart, quote, checkout, profile/address
    ├── middleware.ts           # typed customer auth + protected route redirects
    ├── components/
    │   ├── Header.astro
    │   ├── Footer.astro
    │   ├── ProductCard.astro
    │   ├── CartItems.astro
    │   ├── OrderTimeline.astro
    │   └── FormField.astro
    ├── layouts/BaseLayout.astro
    ├── lib/
    │   ├── api.ts              # server-only fetch + envelope/error normalization
    │   ├── schemas.ts          # DTO dan input schemas
    │   └── money.ts            # Intl.NumberFormat IDR
    ├── pages/
    │   ├── index.astro
    │   ├── produk/index.astro
    │   ├── keranjang.astro
    │   ├── checkout.astro
    │   ├── produk/[id].astro
    │   ├── masuk.astro
    │   ├── daftar.astro
    │   ├── akun/index.astro
    │   ├── akun/alamat.astro
    │   ├── akun/pesanan.astro
    │   ├── pesanan/[token].astro
    │   ├── 404.astro
    │   └── 500.astro
    └── styles/global.css
```

Tidak membuat generic repository layer, design-system package, client store, atau komponen atom untuk satu pemakaian. Tambah file hanya ketika dua halaman benar-benar berbagi perilaku.

## 6. Tahapan implementasi

### Fase 0 — Bekukan kontrak dan keamanan backend

1. Tambah feature tests yang terlebih dahulu membuktikan gap dan kontrak baru.
2. Bekukan auth model: tambah role `customer` dan nullable `users.customer_id`; role customer wajib memiliki customer, role staff tidak boleh mengirim customer ID. Registrasi publik mengabaikan/menolak `role`, lalu membuat User+Customer dalam satu transaction. Pembuatan staff pindah ke route owner/admin; seluruh staff/customer route diuji negatif silang.
3. Tambah address book minimal milik customer: label, recipient, phone, address line, city/area, postal code, notes, default flag.
4. Tambah endpoint `/customer/me`, update profile, CRUD alamat, serta list/detail order miliknya. Semua lookup berasal dari authenticated principal, bukan ID client.
5. Tambah payload storefront product terpisah yang hanya mengekspos availability, unit jual, harga aktif pada `now` (`valid_from <= now` dan `valid_until` null/`> now`), dan `image_url`; jangan mengekspos on-hand/reserved internal.
6. Bekukan pricing fail-closed menggantikan fallback `0.00`: (a) customer tier mencari harga valid dengan `minimum_qty` terbesar yang `<= quantity`; (b) bila customer tidak punya harga tier valid, gunakan kebijakan anonymous; (c) anonymous memilih harga valid lintas tier dengan `minimum_qty` terbesar yang `<= quantity`, dan tie pada minimum yang sama memilih retail; (d) tanpa harga valid, product unit tidak dapat dipesan dan quote mengembalikan `422`, bukan harga nol/fallback kedaluwarsa. Public retail quote dan authenticated quote memakai fungsi yang sama; tier customer berasal dari token, bukan `customer_id` bebas dari browser. Manual discount tidak masuk endpoint storefront.
7. Simpan customer/contact serta address snapshot pada order. Delivery wajib address; pickup tidak meminta alamat.
8. Jadikan create order + items + totals + satu pending payment sebagai **satu DB transaction**. `Idempotency-Key` memiliki unique constraint dan request fingerprint; concurrent duplicate mengembalikan order pertama bila fingerprint sama, atau `409` bila key dipakai untuk payload berbeda. Tidak ada partial order/payment setelah rollback.
9. Transfer MVP hanya menyimpan `reference_number` teks opsional; tidak ada upload bukti. Confirm-payment admin mengunci order/payment, mengubah pending payment menjadi confirmed, lalu reserve stock dalam transaction yang sama; retry pada state confirmed harus idempotent.
10. Ganti public tracking dengan random opaque `tracking_token` berentropi tinggi dan dedicated `PublicOrderTrackingResource` teredaksi. Authenticated customer membuka detail penuh hanya melalui ownership.
11. Batasi cancellation pada transition yang sah; fulfilled harus melalui return/reversal sesuai `docs/FLOWS.md:189-198`.
12. Normalisasi validation error ke envelope `success/message/errors`; aktifkan HTTPS dan CORS hanya untuk origin Astro.
13. Terapkan Laravel rate limiter berbeda untuk register/login, create checkout, public tracking, dan search. Tracking failure selalu generik agar token/order existence tidak bocor; catat 429 dan retry feedback pada UI.

**Gate:** semua PHPUnit feature test baru lolos dan Postman contract diperbarui sebelum UI checkout dianggap implementable.

### Fase 1 — Bootstrap Astro dan durable design context

1. Inisialisasi Astro TypeScript strict + Node adapter; dependency runtime hanya Astro dan adapter resmi.
2. Buat `PRODUCT.md` dari fakta PRD serta scope terkonfirmasi. Buat `DESIGN.md` dari visual authority `frontend/nextJslomba/frontend/design.md`; catat primary `#3B82F6` sebagai keputusan tunggal.
3. Definisikan env schema server-only `API_BASE_URL`, site URL, dan session configuration.
4. Implement `global.css`, `BaseLayout`, Header, Footer, skip link, metadata default, 404/500, focus/reduced-motion rules.
5. Salin hanya aset produk/logo yang benar-benar terkait seed backend dan simpan mapping resmi melalui `image_url`; jangan membawa seluruh folder template.

**Gate:** home shell render desktop/mobile tanpa client framework, keyboard navigation bekerja, dan detector Impeccable belum dijalankan sampai UI selesai.

### Fase 2 — API client dan public catalog

1. Implement satu `api.ts` server-only: timeout, `Accept: application/json`, bearer token opsional, parse envelope `success/message/data/meta`, map 401/403/404/422/5xx ke error domain kecil.
2. Definisikan DTO untuk category, storefront product, unit, quote, order, payment, address, dan pagination. Jangan duplikasi model Laravel yang tidak dikonsumsi UI.
3. Bangun home dari categories + popular products.
4. Bangun `/produk` dengan URL query `q`, `category`, `page`; server-render hasil agar URL shareable dan back/forward stabil.
5. Bangun `/produk/[id]` sesuai route model binding aktual: unit, quantity, retail/customer quote, availability, image, add-to-cart. Slug tetap metadata sampai backend menyediakan binding slug tanpa mematahkan caller ID.
6. Tambah loading/empty/error states dan pagination. Search form tetap berfungsi tanpa JavaScript; optional debounce hanya enhancement.

**Gate:** data berasal dari Laravel nyata, search menemukan name/SKU/barcode/alias, category filter dan pagination mempertahankan URL, dan unavailable product tidak dapat ditambahkan.

### Fase 3 — Cart berbasis Astro Session

1. Simpan hanya `product_unit_id` dan quantity pada session; jangan percaya atau menyimpan harga sebagai authority.
2. Astro Actions: add, update quantity, remove, clear. Setiap response me-refresh quote/availability dari backend.
3. Render `/keranjang` dengan native forms sebagai baseline; tambahkan script kecil untuk optimistic visual feedback dan live cart count.
4. Tangani stale product, unit nonaktif, price change, stock reduction, quantity decimal sesuai unit precision, empty cart, dan API failure.

**Gate:** cart bertahan setelah refresh, dapat dioperasikan keyboard, harga selalu server quote, dan perubahan stok/harga dijelaskan sebelum checkout.

### Fase 4 — Customer auth, profile, dan address

1. Register/login Actions memanggil Laravel; token disimpan dalam Astro server session, session ID diregenerasi setelah login, tidak pernah masuk localStorage/client props/log.
2. Middleware mengisi typed `Astro.locals.user`, melindungi `/akun/**`, dan mengembalikan pengguna ke URL asal setelah login.
3. Implement logout dengan revocation Laravel dan destroy session.
4. Bangun profile dan address CRUD dengan native forms, server validation, field errors, success feedback, default address, dan ownership enforcement.
5. Account order history menggunakan endpoint milik customer; tidak menerima customer ID dari query.

**Gate:** anonymous dialihkan ke login, user A tidak dapat membaca/mengubah data user B, cookie `HttpOnly; Secure; SameSite=Lax`, dan token tidak terlihat di browser storage/source.

### Fase 5 — Checkout, transfer manual, dan tracking

1. Checkout mewajibkan login; server kembali menghitung seluruh line, harga yang masih valid, stock, total, dan tier.
2. Pickup meminta recipient + phone; delivery meminta alamat tersimpan/baru + delivery note. Tidak menghitung ongkir otomatis karena non-goal.
3. Kirim UUID idempotency + request fingerprint per attempt; double click/retry paralel harus mengembalikan order yang sama, sedangkan UUID sama dengan payload berbeda harus `409`.
4. Buat order + satu pending transfer payment secara atomik. Tampilkan instruksi transfer yang dikonfigurasi dan field `reference_number` opsional; tidak ada upload bukti. Tampilkan order number serta opaque tracking URL.
5. Clear cart hanya setelah transaction create order sukses.
6. Tracking memakai DTO publik teredaksi dan render status `pending_payment/reserved/fulfilled/cancelled`, payment state umum, timeline, totals, item snapshot, fulfillment, dan next action. Polling opsional hanya saat tab terlihat; manual refresh tetap tersedia.
7. Setelah admin mengonfirmasi pembayaran, payment confirmation + reservation harus atomik; bila stok sudah tidak cukup, payment/order tidak boleh terlihat confirmed/reserved dan UI memberi pesan actionable.

**Gate:** skenario `pending_payment → reserved → fulfilled` terlihat end-to-end; order unpaid tidak reserve; cancel reserved melepas reservation; duplicate submit tidak membuat dua order/payment.

### Fase 6 — Hardening, visual finish, dan delivery

1. Uji setiap halaman pada mobile `390px`, tablet `768px`, desktop `1440px`; periksa overflow, sticky summary, mobile drawer, touch target, keyboard, focus, reduced motion, empty/loading/error.
2. Audit metadata title/description/canonical, product structured data hanya dari fakta API, robots/sitemap sesuai environment, dan 404/500 tidak membocorkan detail server.
3. Optimalkan gambar dengan dimensi/ratio stabil dan lazy loading di bawah fold; batasi JS pada interaction islands/scripts yang terukur.
4. Jalankan detector Impeccable sekali setelah UI final, lalu lakukan review terpisah terhadap PRODUCT/DESIGN dan render desktop/mobile.
5. Update `.env.example` serta command deployment; jangan menulis secret atau endpoint HTTP production.

**Gate:** build/type check lolos, smoke flow nyata lolos, review visual terpisah menyetujui, dan tidak ada mock/TODO/placeholder/test-only path.

## 7. Acceptance criteria end-to-end

1. Pengunjung dapat membuka home, mencari/filter katalog, membuka produk, memilih unit dan quantity, serta melihat quote dan availability aktual.
2. Harga anonymous 9 unit memakai retail, 10 unit memakai wholesale; customer tier memakai harga tier yang valid. Harga expired/future/tidak tersedia tidak pernah menjadi quote, dan tanpa harga valid item berstatus tidak dapat dipesan dengan `422`; browser tidak menentukan harga final.
3. Cart bertahan setelah refresh dan menolak quantity yang melebihi availability atau precision unit.
4. Customer dapat register tanpa memilih role, login/logout, memperbarui profil, dan mengelola alamat miliknya.
5. Delivery tidak dapat dikirim tanpa address snapshot; pickup tidak memaksa alamat.
6. Submit checkout dua kali dengan UUID sama menghasilkan tepat satu order dan satu pending payment.
7. Order transfer unpaid tetap `pending_payment` dan belum reserve; konfirmasi admin membuat reservation atomik.
8. Fulfillment menurunkan `on_hand` dan `reserved`; cancellation sebelum fulfillment melepas `reserved` tanpa menurunkan `on_hand` (`docs/BUSINESS_RULES.md:44-55`).
9. Tracking URL opaque menampilkan hanya order yang dituju; histori akun dibatasi ownership.
10. Token Sanctum tidak pernah tersedia ke JavaScript/browser storage; semua protected backend calls terjadi server-side.
11. Register/login, checkout, tracking, dan search mengembalikan `429` setelah rate limit yang dikonfigurasi; UI menampilkan retry guidance tanpa membocorkan account/order existence.
12. Semua form dapat dipakai keyboard dan screen reader; error menyebut field dan tindakan pemulihan; status tidak bergantung pada warna saja.
13. Visual memakai satu primary blue, hierarchy/card/form/motion/breakpoint yang konsisten dengan design system referensi.
14. Tidak ada React/Vue/Svelte, axios, Zustand, React Query, atau dependency UI tambahan tanpa bukti kebutuhan.
15. Tidak ada payment gateway, upload bukti transfer, live courier rate, GPS, multi-branch, full offline sync, admin dashboard baru, atau analytics dalam scope ini.

## 8. Verifikasi

### Backend contract

- PHPUnit feature tests: customer registration cannot escalate role; customer/staff route separation; profile/address/order ownership; auth/checkout/tracking/search rate limit; public product redaction; anonymous quantity pricing 9 retail/10 wholesale; customer-tier precedence; expired/future price rejection; no-valid-price=`422`; checkout validation; delivery address snapshot; concurrent idempotency with same/different fingerprint; atomic rollback; payment-confirmation/reservation transition; redacted tracking DTO; cancellation guard; insufficient-stock reservation.
- Jalankan suite backend yang sudah ada untuk memastikan POS, reservation, pricing, return, receivable, dan mix tidak regress.

### Frontend static correctness

- `astro check` untuk TypeScript, Astro templates, Actions, env, dan route contracts.
- Production build menggunakan adapter target dan env non-secret dummy.
- Inspect output agar tidak ada Sanctum token/API secret dalam HTML atau client bundle.

### Browser smoke test terhadap backend nyata

1. Home → search “semen” → category filter → product detail.
2. Pilih unit/qty 9 lalu 10; lihat tier retail berubah wholesale sesuai backend.
3. Add/update/remove cart; refresh dan pastikan state tetap.
4. Register customer; buat alamat; logout/login; pastikan data tetap dan cross-account ditolak.
5. Checkout pickup dan delivery; kirim dua submit konkuren dengan UUID sama lalu UUID sama/payload berbeda; lihat confirmation/tracking teredaksi.
6. Admin confirm payment melalui backend existing → payment dan tracking atomik berubah reserved → fulfill → fulfilled.
7. Simulasikan insufficient stock dan backend 422/500; UI menjaga cart dan memberi recovery path.
8. Keyboard-only + mobile viewport + reduced motion + slow network.

### Target kualitas

- Tidak ada console error, hydration error, horizontal overflow, broken image, atau unhandled API envelope.
- Lighthouse mobile target: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 90, SEO ≥ 90 pada home/catalog/product; checkout dinilai tanpa third-party gateway.
- Respon UI add/update cart terasa instan; network failure tidak menghapus cart/input pengguna.

## 9. Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Backend gap dikerjakan belakangan | UI terpaksa mock/placeholder | Fase 0 adalah hard gate; contract tests dahulu |
| Register publik memberi role staff | takeover sistem | customer-only register dan owner-only staff provisioning |
| Token bocor dari client | account compromise | server session + HttpOnly cookie + server-only API client |
| API masih HTTP | mixed content dan token bocor | HTTPS wajib sebelum staging |
| Stok/harga berubah di cart | checkout salah | quote ulang setiap mutasi dan final server validation |
| Duplicate checkout | order/payment ganda | UUID idempotency + unique constraint + replay response |
| Brute force auth/tracking/checkout | abuse dan data enumeration | rate limit per surface + generic not-found + 429 UI |
| Harga kedaluwarsa tetap tampil | salah harga transaksi | filter validity pada list/detail/quote dan test boundary waktu |
| Public tracking enumeration | kebocoran order | opaque random token + authenticated ownership |
| In-memory session di multi-instance | logout/cart hilang | single instance MVP; Redis/KV saat scale-out |
| Design spec dan runtime token berbeda | visual drift | `design.md` menjadi authority; primary tunggal dicatat di `DESIGN.md` |
| Scope melebar ke admin/POS | storefront tidak selesai | admin dashboard dan POS tetap di aplikasi referensi, di luar target Astro |

## 10. Keputusan yang dibekukan

- Bahasa UI: Indonesia; mata uang: IDR via `Intl.NumberFormat`.
- Payment: transfer manual dengan `reference_number` teks opsional; bukan gateway dan bukan upload bukti.
- Fulfillment: pickup/delivery; ongkir manual/tidak dihitung sampai aturan bisnis dikonfirmasi (`docs/ASSUMPTIONS_AND_RISKS.md:65-76`).
- Catalog filter MVP: query + kategori + pagination; price/sort filter ditambahkan hanya setelah backend mendukung.
- Product image: hanya aset nyata yang terkait seed/backend; fallback grafis netral boleh untuk produk tanpa foto, tanpa mengarang foto produk.
- Static marketing/legal route boleh `prerender=true`; route katalog/account/cart/checkout/order tetap on-demand.
- Rencana ini **pending approval**. Implementasi baru dimulai setelah approval eksplisit.

## 11. Catatan riset Astro

Context7 sudah dipanggil sesuai permintaan, tetapi server mengembalikan `Invalid API key` sebelum library ID dapat di-resolve. Untuk menjaga rencana tetap terverifikasi, sumber primer resmi Astro di bawah dipakai sebagai fallback:

- [Pages dan file-based routing](https://docs.astro.build/en/basics/astro-pages/)
- [Data fetching](https://docs.astro.build/en/guides/data-fetching/)
- [On-demand rendering dan adapters](https://docs.astro.build/en/guides/on-demand-rendering/)
- [Islands architecture](https://docs.astro.build/en/concepts/islands/)
- [Astro Actions](https://docs.astro.build/en/guides/actions/)
- [Sessions](https://docs.astro.build/en/guides/sessions/)
- [Middleware](https://docs.astro.build/en/guides/middleware/)
- [Environment variables](https://docs.astro.build/en/guides/environment-variables/)
