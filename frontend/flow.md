# Business Flows

## 1. As-Is Flow

```mermaid
flowchart TD
    A[Pelanggan datang] --> B[Kasir mencari/mengingat barang]
    B --> C{Antrean padat?}
    C -- Tidak --> D[Input transaksi langsung]
    C -- Ya --> E[Catat di kertas]
    E --> F[Barang dibawa pelanggan]
    F --> G[Siang hari input ulang]
    G --> H{Catatan lengkap dan terbaca?}
    H -- Ya --> I[Stok diperbarui terlambat]
    H -- Tidak --> J[Transaksi hilang atau salah]
```

### Masalah As-Is

- stok tidak real-time;
- transaksi dapat hilang;
- tidak ada reservasi online;
- harga khusus mengandalkan ingatan;
- piutang dan retur rawan tidak konsisten;
- barang non-barcode memperlambat kasir.

## 2. To-Be Flow Utama

```mermaid
flowchart TD
    A[Pilih kanal POS/Online] --> B[Pilih pelanggan opsional]
    B --> C[Tambah produk dan satuan]
    C --> D[Konversi ke kuantitas dasar]
    D --> E[Pricing engine menentukan harga]
    E --> F[Validasi available stock]
    F --> G{Stok cukup?}
    G -- Tidak --> H[Tolak atau tawarkan kuantitas maksimal]
    G -- Ya --> I{Kanal dan metode}
    I -- POS langsung --> J[Konfirmasi pembayaran/kredit]
    I -- Online transfer --> K[Menunggu konfirmasi pembayaran]
    K --> L[Pembayaran dikonfirmasi]
    L --> M[Buat reservasi atomik]
    J --> N[Kurangi stok fisik / buat piutang]
    M --> O[Pickup atau delivery]
    O --> P[Lepas reservasi dan kurangi stok fisik]
    N --> Q[Simpan ledger dan struk]
    P --> Q
```

## 3. Kejadian A — Bentrok Stok Online dan POS

```mermaid
flowchart TD
    A[Stok semen on_hand 30] --> B[08:15 order online 20 sak dibayar]
    B --> C[Lock inventory row]
    C --> D{Available >= 20?}
    D -- Tidak --> E[Tolak konfirmasi dan eskalasi]
    D -- Ya --> F[Buat reservation 20]
    F --> G[reserved 20, available 10]
    G --> H[08:17 POS meminta 15 sak]
    H --> I[Lock inventory row]
    I --> J{Available >= 15?}
    J -- Ya --> K[Proses 15]
    J -- Tidak --> L[Tolak 15]
    L --> M[Tawarkan maksimal 10 / backorder]
```

### Hasil Wajib

```text
on_hand   = 30
reserved  = 20
available = 10
```

Tidak ada stok minus dan pesanan online berbayar tetap aman.

## 4. Penjualan POS Cepat

```mermaid
flowchart LR
    A[Scan barcode / klik produk favorit / cari alias] --> B[Masukkan qty]
    B --> C[Harga otomatis]
    C --> D[Pilih pelanggan]
    D --> E{Pembayaran}
    E -- Tunai/transfer --> F[Bayar]
    E -- Kredit --> G[Validasi akun kredit]
    F --> H[Finalisasi]
    G --> H
    H --> I[Stock movement + struk]
```

### UX Target

- fokus input tetap di kolom pencarian;
- Enter menambahkan produk;
- angka langsung mengubah kuantitas;
- pelanggan populer dapat dipilih cepat;
- keranjang autosave;
- tidak ada form panjang untuk barang umum.

## 5. Satuan Berbeda

```mermaid
flowchart TD
    A[Pilih produk Paku] --> B[Pilih satuan Dus atau Kg]
    B --> C[Ambil conversion_to_base]
    C --> D[Hitung base_quantity]
    D --> E[Validasi stok dalam Kg]
    E --> F[Simpan quantity, unit, conversion snapshot, base_quantity]
```

### Contoh

- pembelian 1 dus: `+25 kg`;
- dus dibuka: tidak ada perubahan total stok;
- penjualan 0,5 kg: `-0,5 kg`;
- sisa: `24,5 kg`.

## 6. Harga Semen dan Pak Wowo

```mermaid
flowchart TD
    A[Order item semen] --> B{Pelanggan punya pricing tier?}
    B -- Wholesale/Pak Wowo --> C[Gunakan harga wholesale]
    B -- Tidak --> D{Qty >= 10 sak?}
    D -- Ya --> C
    D -- Tidak --> E[Gunakan harga retail]
    C --> F{Ada diskon manual berizin?}
    E --> F
    F -- Ya --> G[Terapkan dan audit]
    F -- Tidak --> H[Simpan snapshot harga]
    G --> H
```

## 7. Cat Oplosan

```mermaid
flowchart TD
    A[Pesanan cat hijau tosca 3 kg] --> B[Catat formula pesanan]
    B --> C[Validasi stok cat dasar dan 3 pewarna]
    C --> D{Bahan cukup?}
    D -- Tidak --> E[Tunda / ubah formula]
    D -- Ya --> F[Operator membuat campuran]
    F --> G[Konfirmasi hasil]
    G --> H[Kurangi bahan melalui mix_consume movement]
    H --> I[Tandai item siap diserahkan]
```

## 8. Kejadian B — Retur Pak Wowo

```mermaid
flowchart TD
    A[Ajukan retur 5 sak] --> B[Temukan order asal]
    B --> C[Inspeksi fisik]
    C --> D[3 sak masih layak]
    C --> E[2 sak mengeras]
    D --> F[Terima sebagai resellable]
    F --> G[Tambah on_hand 3]
    G --> H[Kurangi piutang senilai 3 sak]
    E --> I[Tolak retur]
    I --> J[Stok tidak berubah]
    J --> K[Nilai 2 sak tetap dalam tagihan]
    H --> L[Selesaikan retur dan simpan audit]
    K --> L
```

## 9. Kondisi Gagal — Listrik/Jaringan

```mermaid
flowchart TD
    A[POS kehilangan listrik/jaringan] --> B{Perangkat cadangan tersedia?}
    B -- Ya, ponsel/PWA online --> C[Lanjut memakai server yang sama]
    B -- Tidak ada koneksi --> D[Simpan draft lokal dengan UUID]
    D --> E[Berikan nomor draft darurat]
    E --> F[Koneksi pulih]
    F --> G[Kirim draft ke server]
    G --> H[Lock dan validasi stok]
    H --> I{Stok masih cukup?}
    I -- Ya --> J[Finalisasi satu kali]
    I -- Tidak --> K[Tandai konflik]
    K --> L[Kasir memilih kurangi qty, backorder, atau batal]
```

### Konsekuensi

Mode offline tidak menjanjikan stok real-time. Karena itu transaksi offline belum dianggap final sampai tervalidasi server.

## 10. Cancellation dan Reversal

```mermaid
flowchart TD
    A[Pesanan dibatalkan] --> B{Sudah fulfilled?}
    B -- Belum, ada reservation --> C[Release reservation]
    B -- Sudah --> D[Gunakan proses retur/void]
    C --> E[Status cancelled]
    D --> F[Buat reversal movement]
```