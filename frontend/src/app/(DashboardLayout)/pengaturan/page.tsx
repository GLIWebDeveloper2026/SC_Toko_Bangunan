'use client';

import { useState, useEffect } from 'react';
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
    jam_buka: 'Senin - Sabtu: 07:00 - 17:00 WIB (Minggu Libur)',
    qris_image_url: '/images/products/payment.svg',
    qris_merchant_id: 'ID102026889701',
    logo_url: '/assets/logo/logo.png',
  });

  const [printerSettings, setPrinterSettings] = useState({
    ukuran_kertas: '58mm',
    cetak_otomatis: true,
    tampilkan_logo: true,
  });

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.nama_toko) {
          setTokoInfo((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...tokoInfo, ...printerSettings }),
      });
      toast.success('Pengaturan Toko, QRIS, & Jam Operasional berhasil disimpan!');
    } catch {
      toast.error('Gagal menyimpan pengaturan.');
    }
  };

  const handleImageUpload = (field: 'qris_image_url' | 'logo_url', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTokoInfo((prev) => ({ ...prev, [field]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <BreadcrumbComp title="Pengaturan Toko & Payment" image="/images/icon/setting.png" items={[{ to: '/', title: 'Home' }, { title: 'Pengaturan' }]} />
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Pengaturan Toko, QRIS, & Payment Gateway</h1>
        <p className="text-sm text-slate-500">Kelola QRIS toko, Logo resmi, jam operasional, dan format cetak kasir</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Identitas Toko & Jam Buka */}
        <Card className="p-6 border-slate-100 shadow-xs space-y-4">
          <div className="flex items-center gap-3 border-b pb-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <Icon icon="solar:shop-2-linear" width={22} height={22} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Profil & Jam Operasional Toko</h3>
              <p className="text-xs text-slate-400">Informasi utama toko yang ditampilkan di storefront & nota</p>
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
              <label className="font-bold text-slate-700 block mb-1">⏰ Jam Buka / Operasional Toko</label>
              <input
                type="text"
                value={tokoInfo.jam_buka}
                onChange={(e) => setTokoInfo({ ...tokoInfo, jam_buka: e.target.value })}
                placeholder="Senin - Sabtu: 07.00 - 17.00 WIB"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500 font-medium"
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

        {/* LOGO & QRIS PAYMENT GATEWAY */}
        <Card className="p-6 border-slate-100 shadow-xs space-y-4">
          <div className="flex items-center gap-3 border-b pb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Icon icon="solar:qr-code-bold" width={22} height={22} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Pengaturan QRIS & Logo Resmi Toko</h3>
              <p className="text-xs text-slate-400">Update Gambar QRIS Payment dan Logo Branding Toko</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Logo Toko */}
            <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <label className="font-bold text-slate-800 block">🖼️ Logo Resmi Toko</label>
              <div className="flex items-center gap-4">
                <img src={tokoInfo.logo_url} alt="Logo Preview" className="w-16 h-16 object-contain rounded-xl border bg-white p-1" />
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload('logo_url', e)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Format PNG, JPG, SVG maks 2MB</p>
                </div>
              </div>
            </div>

            {/* QRIS Merchant */}
            <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <label className="font-bold text-slate-800 block">📱 Gambar QRIS Payment Gateway</label>
              <div className="flex items-center gap-4">
                <img src={tokoInfo.qris_image_url} alt="QRIS Preview" className="w-16 h-16 object-contain rounded-xl border bg-white p-1" />
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload('qris_image_url', e)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Upload QRIS barcode resmi toko</p>
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">Merchant ID / Kode QRIS Nasional</label>
              <input
                type="text"
                value={tokoInfo.qris_merchant_id}
                onChange={(e) => setTokoInfo({ ...tokoInfo, qris_merchant_id: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500 font-mono text-xs"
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

