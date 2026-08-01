# Toko Bangunan Sumber Rejeki (E-Commerce & POS Kasir)

Aplikasi manajemen Toko Bangunan Terintegrasi yang memiliki fitur kasir (POS), e-commerce pesanan online, manajemen inventory & variasi produk, retur penjualan, serta kalkulator kustomisasi cat oplosan dan asisten RAB bertenaga AI.

---

## 👥 Informasi Kelompok

- **Nama Kelompok**: GLI
- **Anggota Kelompok**:
  1. Fikri Bintang
  2. Rival Hermawan
  3. Nabiil Nuryassar
  4. Zacky Zalfa

---

## 🚀 Fitur Utama Aplikasi

1. **POS Kasir (Point of Sales)**:
   - Pencarian cerdas bertenaga AI untuk mencocokkan input percakapan awam pembeli dengan kode SKU/material asli.
   - Pilihan variasi produk (warna cat, ukuran, tipe) dengan sistem checkbox & input manual yang intuitif.
   - Pilihan kalkulator custom cat oplosan dengan resep warna berbasis formula bahan.
   - Pembayaran fleksibel (Lunas / Kredit Bon) dengan auto-deduct stock pada database `inventory_balances`.
2. **Katalog Produk & Variasi**:
   - Manajemen produk lengkap beserta variasi stok (stok warna cat, dll.).
   - Upload gambar produk & AI Studio HD Image Enhancer (memperjelas kualitas gambar produk secara otomatis menggunakan AI).
   - Perhitungan harga satuan otomatis berdasarkan rumus: `Harga / Stok Utama`.
3. **AI RAB Estimator Proyek**:
   - Membantu pembeli/kontraktor menghitung perkiraan kebutuhan material konstruksi berdasarkan deskripsi pekerjaan proyek mereka.
   - Rekomendasi material dapat langsung dimasukkan ke keranjang belanja POS dalam 1 kali klik.
4. **Manajemen Pesanan E-Commerce**:
   - Konfirmasi pesanan online masuk, update pengiriman, hapus pesanan selesai, dan kelola pembatalan transaksi secara real-time.
5. **Retur Penjualan & Riwayat**:
   - Fitur retur barang real terhubung ke database.

---

## 🛠️ Cara Setup & Instalasi Project

Ikuti langkah-langkah di bawah ini untuk menjalankan project ini di komputer lokal Anda:

### 1. Prasyarat

Pastikan komputer Anda sudah terinstal:

- [Node.js](https://nodejs.org/) (Versi 18 ke atas direkomendasikan)
- [NPM](https://www.npmjs.com/) atau Yarn package manager

### 2. Kloning Repository

```bash
git clone https://github.com/GLIWebDeveloper2026/SC_Toko_Bangunan.git
cd SC_Toko_Bangunan
```

### 3. Konfigurasi Environment File

Buat berkas `.env` di root folder project dan isi dengan konfigurasi database PostgreSQL & API Key berikut:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
OPENAI_API_KEY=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

# PostgreSQL Database Configuration
DB_CONNECTION=pgsql
DB_HOST=139.180.146.89
DB_PORT=5432
DB_DATABASE=gli_webdev
DB_USERNAME=gli_user
DB_PASSWORD=gli_webdev_2026
DATABASE_URL=postgresql://gli_user:gli_webdev_2026@139.180.146.89:5432/gli_webdev?sslmode=disable
```

### 4. Instalasi Dependency

Jalankan perintah ini di root folder untuk menginstal seluruh package frontend Next.js:

```bash
npm install --prefix frontend
```

### 5. Setup Database & Prisma ORM

Untuk memetakan skema database PostgreSQL ke Prisma client di lokal, jalankan:

```bash
npx --prefix frontend prisma generate
```

### 6. Menjalankan Server Pengembangan (Local Dev)

Jalankan perintah berikut di root folder untuk menyalakan Next.js dev server:

```bash
npm run dev
```

Aplikasi akan otomatis berjalan di alamat: **[http://localhost:3000](http://localhost:3000)**.
