export interface Produk {
  id: string;
  nama: string;
  kategori: string;
  satuan_beli: string;
  satuan_jual: string[];
  konversi: Record<string, number>;
  stok: string;
  harga_eceran: string;
  harga_grosir: string;
  min_qty_grosir?: number | null;
  is_custom_mix: boolean;
  created_at?: string;
  updated_at?: string;
  variasi?: Array<{
    id: string;
    nama_warna: string;
    kode_hex: string;
    harga_tambahan: number;
    stok_warna: number;
  }>;
  harga_eceran_per_unit?: number;
  harga_grosir_per_unit?: number;
}

export interface Pelanggan {
  id: string;
  nama: string;
  telepon?: string;
  alamat?: string;
  tipe: 'umum' | 'langganan';
  harga_khusus?: 'grosir' | 'eceran' | null;
  kredit_limit?: string | null;
  saldo_hutang: string;
  created_at?: string;
}

export interface CartItem {
  produk_id: string;
  nama_produk: string;
  qty: number;
  satuan_display: string;
  harga_eceran: number;
  harga_grosir: number;
  min_qty_grosir?: number | null;
  harga_satuan: number; // Current calculated active unit price
  is_grosir: boolean;
  is_custom_mix: boolean;
  mix_detail?: {
    resep_id?: string;
    nama_warna?: string;
    variation_id?: string;
    qty?: number;
    resep?: Array<{ produk_id: string; nama?: string; qty: number; satuan?: string }>;
  } | null;
}

export interface Transaksi {
  id: string;
  nomor: string;
  pelanggan_id?: string | null;
  pelanggan_nama?: string;
  tipe: 'offline' | 'online';
  status: 'lunas' | 'kredit' | 'pending' | 'dibatalkan';
  total: string;
  diskon: string;
  bayar: string;
  kembali: string;
  catatan?: string | null;
  kasir_nama: string;
  created_at: string;
  items?: TransaksiItem[];
}

export interface TransaksiItem {
  id: string;
  transaksi_id: string;
  produk_id: string;
  nama_produk: string;
  qty: string;
  satuan_display: string;
  harga_satuan: string;
  subtotal: string;
  is_custom_mix: boolean;
  mix_detail?: any;
}

export interface PesananOnline {
  id: string;
  nomor: string;
  nama_pembeli: string;
  telepon: string;
  alamat: string;
  metode_pengiriman: 'ambil_sendiri' | 'diantar';
  status: 'menunggu_konfirmasi' | 'dikonfirmasi' | 'siap_diambil' | 'dikirim' | 'selesai' | 'dibatalkan';
  bukti_transfer?: string | null;
  total: string;
  catatan?: string | null;
  transaksi_id?: string | null;
  created_at: string;
  items?: PesananOnlineItem[];
}

export interface PesananOnlineItem {
  id: string;
  pesanan_id: string;
  produk_id: string;
  nama_produk: string;
  qty: string;
  satuan_display: string;
  harga_satuan: string;
  subtotal: string;
}

export interface Retur {
  id: string;
  nomor: string;
  transaksi_id?: string | null;
  pelanggan_id?: string | null;
  pelanggan_nama?: string;
  alasan: string;
  status: 'pending' | 'diterima' | 'ditolak';
  created_at: string;
  items?: ReturItem[];
}

export interface ReturItem {
  id: string;
  retur_id: string;
  produk_id: string;
  nama_produk: string;
  qty: string;
  satuan_display: string;
  kondisi: 'baik' | 'rusak';
  qty_diterima: string;
  catatan?: string | null;
}
