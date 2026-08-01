import { NextResponse } from 'next/server';

let settingsData = {
  nama_toko: 'Sumber Rejeki',
  sub_nama: 'Toko Bangunan & Material',
  pemilik: 'Pak Darto',
  telepon: '0812-3456-7890',
  alamat: 'Jl. Raya Industri Bangunan No. 88, Surabaya',
  catatan_struk: 'Terima kasih telah berbelanja di Toko Bangunan Sumber Rejeki. Barang yang sudah dibeli tidak dapat ditukar tanpa nota asli.',
  jam_buka: 'Senin - Sabtu: 07:00 - 17:00 WIB (Minggu Libur)',
  qris_image_url: '/images/products/payment.svg',
  qris_merchant_id: 'ID102026889701',
  logo_url: '/assets/logo/logo.png',
  ukuran_kertas: '58mm',
  cetak_otomatis: true,
  tampilkan_logo: true,
};

export async function GET() {
  return NextResponse.json(settingsData);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    settingsData = { ...settingsData, ...body };
    return NextResponse.json({ success: true, settings: settingsData });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
