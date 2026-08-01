# 🎨 Sumber Rejeki — Design System

> Version: 1.0
> Design Style: Modern SaaS Dashboard
> Framework: Next.js 16 + MaterialM + ShadCN UI
> Theme: Light Blue Minimal

---

# Design Philosophy

Sistem harus memberikan kesan:

- Modern
- Professional
- Clean
- Fast
- Enterprise
- Mudah digunakan kasir
- Tidak melelahkan mata walaupun dipakai seharian

Inspirasi:

- Linear
- Stripe Dashboard
- Framer
- Notion
- Vercel
- ClickUp
- MaterialM

---

# Color Palette

## Primary

```

Blue 50 : #EFF6FF
Blue 100: #DBEAFE
Blue 200: #BFDBFE
Blue 300: #93C5FD
Blue 400: #60A5FA
Blue 500: #3B82F6
Blue 600: #2563EB
Blue 700: #1D4ED8

```

Gunakan Blue 500 sebagai warna utama.

---

## Background

```

Main Background : #F7FAFC
Sidebar : #FFFFFF
Card : #FFFFFF

```

---

## Border

```

#E5E7EB

```

Semua border tipis 1px.

---

## Text

```

Primary : #111827

Secondary : #6B7280

Muted : #9CA3AF

```

---

## Success

```

#22C55E

```

---

## Warning

```

#F59E0B

```

---

## Danger

```

#EF4444

```

---

# Radius

```

Card
20px

Button
14px

Input
16px

Modal
24px

```

---

# Shadow

Semua shadow harus soft.

```

shadow-sm

atau

0 8px 30px rgba(59,130,246,.08)

```

Jangan memakai shadow hitam yang terlalu kuat.

---

# Spacing

Gunakan sistem 8px.

```

4
8
12
16
20
24
32
40
48

```

---

# Typography

Heading

```

font-bold

```

Body

```

font-medium

```

Caption

```

font-normal

```

---

# Animation

Gunakan animation ringan.

Durasi

```

200ms

```

Hover

```

scale(1.02)

```

Active

```

scale(.98)

```

Sidebar

```

300ms ease

```

---

# Sidebar

## Expanded

Lebar

```

280px

```

Isi:

Logo

Menu

Section

Logout

Menu aktif menggunakan:

- background biru muda
- icon biru
- text biru
- radius besar

Hover

Background biru sangat muda.

---

## Collapsed

Lebar

```

80px

```

Yang ditampilkan hanya:

- Logo singkat (SR)
- Icon menu
- Logout icon

Semua icon berada di tengah.

Tooltip wajib muncul ketika hover.

Transisi collapse harus smooth.

---

# Header

Tinggi

```

80px

```

Berisi:

- Toggle sidebar
- Search
- Dark mode
- Notification
- User profile

Search mempunyai:

Radius besar

Background putih

Border tipis

---

# Card

Semua card memiliki:

Radius

```

20px

```

Padding

```

24px

```

Background putih.

Border tipis.

Shadow lembut.

---

# Dashboard

Gunakan layout:

```

4 Statistic Cards

↓

Sales Chart

↓

Best Selling + Low Stock

↓

Recent Activity

```

Stat card mempunyai:

- icon di kiri atas
- angka besar
- subtitle
- dekorasi blob biru di kanan bawah

---

# POS

Layout:

```

Sidebar

↓

Product Catalog

↓

Shopping Cart

```

Rasio

```

65%

35%

```

---

## Product Card

Tampilkan:

- gambar
- nama
- badge kategori
- stok
- harga
- tombol tambah

Hover:

Naik sedikit

Shadow bertambah

---

## Search

Radius penuh.

Ada icon search.

Placeholder:

Cari produk semen, paku, cat, kabel...

---

## Category Filter

Gunakan chip.

Contoh:

```

Semua

Semen

Cat

Paku

Kabel

Pipa

Lainnya

```

Active menggunakan biru.

---

## Shopping Cart

Urutan:

Customer

↓

Cart Items

↓

Catatan

↓

Subtotal

↓

Diskon

↓

Total

↓

Action Button

---

Cart item memiliki:

Thumbnail

Nama

Harga

Quantity stepper

Delete

---

# Button

Primary

Blue

Secondary

White

Success

Green

Warning

Orange

Danger

Red

Semua button:

Radius besar

Height

```

48px

```

---

# Table

Header

Background putih.

Body

Hover biru sangat muda.

Pagination

Rounded.

---

# Form

Input

Radius besar.

Height

```

48px

```

Select

Sama seperti input.

Validation

Border merah.

Error text merah.

---

# Modal

Radius

```

24px

```

Background putih.

Close button kanan atas.

Animation

Fade + Scale.

---

# Empty State

Gunakan ilustrasi.

Icon ukuran

```

64px

```

Contoh

Belum ada data.

Belum ada transaksi.

Belum ada produk.

---

# Loading

Gunakan Skeleton.

Jangan memakai spinner kecuali loading global.

---

# Responsive

Desktop

>=1280

Sidebar expand.

---

Tablet

768-1279

Sidebar collapse otomatis.

---

Mobile

<768

Sidebar menjadi Drawer.

---

# Icon

Gunakan:

Tabler Icons

atau

Lucide Icons

Ukuran

```

20px

```

---

# Component Rules

Semua component harus reusable.

Pisahkan menjadi:

```

components/

layout/

shared/

dashboard/

pos/

product/

customer/

report/

```

---

# UI Rules

❌ Jangan memakai warna terlalu banyak.

❌ Jangan memakai gradient mencolok.

❌ Jangan memakai shadow hitam.

❌ Jangan memakai border tebal.

❌ Jangan memakai icon berbeda style.

✅ Gunakan white space yang banyak.

✅ Gunakan biru sebagai identitas utama.

✅ Fokus pada keterbacaan.

✅ Semua halaman harus konsisten.

---

# Overall Look

Target akhir adalah dashboard yang terasa seperti gabungan:

- Linear
- Stripe Dashboard
- Framer
- ClickUp
- Notion
- Vercel

Dengan identitas warna biru yang lembut, minimalis, modern, profesional, dan nyaman digunakan dalam jangka waktu lama.