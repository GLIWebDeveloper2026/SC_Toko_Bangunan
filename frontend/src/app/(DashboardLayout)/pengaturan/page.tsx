'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Icon } from '@iconify/react';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';

export default function PengaturanPage() {
  const [tokoInfo, setTokoInfo] = useState({
    nama_toko: 'Sumber Rejeki',
    sub_nama: 'Toko Bangunan & Material',
    pemilik: 'Pak Darto',
    telepon: '0812-3456-7890',
    alamat: 'Jl. Raya Industri Bangunan No. 88, Surabaya',
    catatan_struk: 'Terima kasih telah berbelanja di Toko Bangunan Sumber Rejeki. Barang yang sudah dibeli tidak dapat ditukar tanpa nota asli.',
  });

  const [printerSettings, setPrinterSettings] = useState({
    ukuran_kertas: '58mm',
    cetak_otomatis: true,
    tampilkan_logo: true,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success('Pengaturan toko berhasil disimpan!');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <BreadcrumbComp title="Pengaturan Toko & Kasir" image="/images/icon/setting.png" items={[{ to: '/', title: 'Home' }, { title: 'Pengaturan' }]} />
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Pengaturan Toko & Kasir</h1>
        <p className="text-sm text-slate-500">Konfigurasi identitas toko bangunan, alamat, dan format cetak struk POS</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identitas Toko */}
        <Card className="p-6 border-slate-100 shadow-xs space-y-4">
          <div className="flex items-center gap-3 border-b pb-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Icon icon="solar:shop-2-linear" width={22} height={22} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Profil & Identitas Toko</h3>
              <p className="text-xs text-slate-400">Informasi yang akan tertera pada struk dan nota penjualan</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Nama Toko Utama</label>
              <input
                type="text"
                value={tokoInfo.nama_toko}
                onChange={(e) => setTokoInfo({ ...tokoInfo, nama_toko: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Nama Pemilik / Penanggung Jawab</label>
              <input
                type="text"
                value={tokoInfo.pemilik}
                onChange={(e) => setTokoInfo({ ...tokoInfo, pemilik: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Nomor Telepon / WhatsApp Toko</label>
              <input
                type="text"
                value={tokoInfo.telepon}
                onChange={(e) => setTokoInfo({ ...tokoInfo, telepon: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Sub-judul / Tagline Toko</label>
              <input
                type="text"
                value={tokoInfo.sub_nama}
                onChange={(e) => setTokoInfo({ ...tokoInfo, sub_nama: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">Alamat Toko Lengkap</label>
              <textarea
                value={tokoInfo.alamat}
                onChange={(e) => setTokoInfo({ ...tokoInfo, alamat: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none h-16 focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </Card>

        {/* Pengaturan Struk & Printer */}
        <Card className="p-6 border-slate-100 shadow-xs space-y-4">
          <div className="flex items-center gap-3 border-b pb-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Icon icon="solar:printer-linear" width={22} height={22} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Cetak Struk POS Kasir</h3>
              <p className="text-xs text-slate-400">Pengaturan printer thermal dan footer pesan nota</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Ukuran Kertas Thermal Printer</label>
              <select
                value={printerSettings.ukuran_kertas}
                onChange={(e) => setPrinterSettings({ ...printerSettings, ukuran_kertas: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none"
              >
                <option value="58mm">58 mm (Printer Kasir Mini)</option>
                <option value="80mm">80 mm (Printer Kasir Standar)</option>
                <option value="A4">Kertas A4 / Nota Inkjet</option>
              </select>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <input
                type="checkbox"
                id="cetak_otomatis"
                checked={printerSettings.cetak_otomatis}
                onChange={(e) => setPrinterSettings({ ...printerSettings, cetak_otomatis: e.target.checked })}
                className="w-4 h-4 text-sky-600 rounded"
              />
              <label htmlFor="cetak_otomatis" className="font-bold text-slate-700 cursor-pointer">
                Otomatis Cetak Struk setelah Transaksi Lunas
              </label>
            </div>

            <div className="md:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">Pesan / Catatan Kaki pada Struk (Footer)</label>
              <textarea
                value={tokoInfo.catatan_struk}
                onChange={(e) => setTokoInfo({ ...tokoInfo, catatan_struk: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none h-20 focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </Card>

        {/* Tombol Simpan */}
        <div className="flex justify-end">
          <Button type="submit" className="bg-sky-500 hover:bg-sky-600 text-white font-bold px-6 py-2.5 rounded-xl shadow-md shadow-sky-500/20">
            <Icon icon="solar:diskette-bold" width={18} height={18} className="mr-2" /> Simpan Perubahan Pengaturan
          </Button>
        </div>
      </form>
    </div>
  );
}
