'use client';

import Link from 'next/link';
import { Icon } from '@iconify/react';
import { useQuery } from '@tanstack/react-query';
import { mockService } from '@/lib/mockService';

export default function DashboardPage() {
  const { data: produkList = [] } = useQuery({
    queryKey: ['produk'],
    queryFn: mockService.getProduk,
  });

  const { data: pelangganList = [] } = useQuery({
    queryKey: ['pelanggan'],
    queryFn: mockService.getPelanggan,
  });

  const { data: transaksiList = [] } = useQuery({
    queryKey: ['transaksi'],
    queryFn: mockService.getTransaksi,
  });

  const { data: pesananOnlineList = [] } = useQuery({
    queryKey: ['pesanan-online'],
    queryFn: mockService.getPesananOnline,
  });

  // Calculations
  const totalOmset = transaksiList.reduce((acc, t) => acc + (t.total || 0), 0);
  const pesananPendingCount = pesananOnlineList.filter((p) => p.status === 'menunggu_konfirmasi').length;
  const stokMenipisList = produkList.filter((p) => p.stok <= p.min_stok);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Selamat datang di sistem Toko Bangunan Sumber Rejeki
        </p>
      </div>

      {/* 4 Stat Cards dengan Wave Watermark */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Transaksi Hari Ini */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between h-44">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Icon icon="solar:document-text-linear" width={22} />
            </div>
            <Icon icon="solar:graph-up-linear" width={18} className="text-blue-500" />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500">Transaksi Hari Ini</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-1">{transaksiList.length}</h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-2">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Rp {totalOmset.toLocaleString('id-ID')}
              </span>
              <span>• Total Penjualan</span>
            </div>
          </div>

          {/* Wave Accent */}
          <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full bg-blue-500/10 pointer-events-none blur-xl" />
          <svg className="absolute bottom-0 right-0 w-32 text-blue-100/70 dark:text-blue-900/20 pointer-events-none" viewBox="0 0 100 50">
            <path fill="currentColor" d="M0,30 Q25,10 50,30 T100,10 L100,50 L0,50 Z" />
          </svg>
        </div>

        {/* Card 2: Pesanan Online Pending */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between h-44">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Icon icon="solar:box-minimalistic-linear" width={22} />
            </div>
            <Icon icon="solar:cart-large-minimalistic-linear" width={18} className="text-blue-500" />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500">Pesanan Online Pending</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-1">{pesananPendingCount}</h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-2">
              <span className="font-semibold text-slate-600 dark:text-slate-300">{pesananPendingCount} Baru</span>
              <span>• Menunggu Diproses</span>
            </div>
          </div>

          {/* Wave Accent */}
          <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full bg-blue-500/10 pointer-events-none blur-xl" />
          <svg className="absolute bottom-0 right-0 w-32 text-blue-100/70 dark:text-blue-900/20 pointer-events-none" viewBox="0 0 100 50">
            <path fill="currentColor" d="M0,35 Q30,15 60,35 T100,20 L100,50 L0,50 Z" />
          </svg>
        </div>

        {/* Card 3: Produk Stok Menipis */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between h-44">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Icon icon="solar:danger-triangle-linear" width={22} />
            </div>
            <Icon icon="solar:danger-triangle-linear" width={18} className="text-blue-500" />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500">Produk Stok Menipis</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-1">{stokMenipisList.length}</h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-2">
              <span className="font-semibold text-slate-600 dark:text-slate-300">{stokMenipisList.length} Item</span>
              <span>• Perlu Restock</span>
            </div>
          </div>

          {/* Wave Accent */}
          <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full bg-blue-500/10 pointer-events-none blur-xl" />
          <svg className="absolute bottom-0 right-0 w-32 text-blue-100/70 dark:text-blue-900/20 pointer-events-none" viewBox="0 0 100 50">
            <path fill="currentColor" d="M0,25 Q35,40 70,15 T100,30 L100,50 L0,50 Z" />
          </svg>
        </div>

        {/* Card 4: Pelanggan Terdaftar */}
        <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-800 p-5 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between h-44">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Icon icon="solar:users-group-two-rounded-linear" width={22} />
            </div>
            <Icon icon="solar:users-group-two-rounded-linear" width={18} className="text-blue-500" />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500">Pelanggan Terdaftar</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-1">{pelangganList.length}</h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-2">
              <span className="font-semibold text-slate-600 dark:text-slate-300">2 Baru</span>
              <span>• Bulan Ini</span>
            </div>
          </div>

          {/* Wave Accent */}
          <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full bg-blue-500/10 pointer-events-none blur-xl" />
          <svg className="absolute bottom-0 right-0 w-32 text-blue-100/70 dark:text-blue-900/20 pointer-events-none" viewBox="0 0 100 50">
            <path fill="currentColor" d="M0,40 Q40,10 70,35 T100,15 L100,50 L0,50 Z" />
          </svg>
        </div>
      </div>

      {/* Main Grid: Grafik Penjualan & Penjualan Terlaris */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grafik Penjualan */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Icon icon="solar:chart-2-linear" width={18} />
              </div>
              Grafik Penjualan
            </h2>
            <select className="text-xs border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 outline-none">
              <option>7 Hari Terakhir</option>
              <option>30 Hari Terakhir</option>
              <option>Bulan Ini</option>
            </select>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
            <div className="w-20 h-20 mb-3 text-blue-500 flex items-center justify-center rounded-full bg-blue-50">
              <Icon icon="solar:chart-line-duotone" width={48} />
            </div>
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Total Omset Simulasi: Rp {totalOmset.toLocaleString('id-ID')}
            </p>
            <p className="text-xs text-slate-400 mt-1">Data dikonsumsi dari Mock JSON Layer</p>
          </div>
        </div>

        {/* Penjualan Terlaris (Leaderboard) */}
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Icon icon="solar:cup-linear" width={18} />
              </div>
              Penjualan Terlaris
            </h2>

            <div className="space-y-3.5">
              {produkList.slice(0, 5).map((p, rank) => (
                <div key={p.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 font-bold flex items-center justify-center text-[11px] shrink-0">
                      {rank + 1}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium truncate">{p.nama}</span>
                  </div>
                  <span className="text-slate-500 font-semibold shrink-0">
                    {p.stok} {p.satuan_beli || p.satuan_jual?.[0] || ''}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/produk"
            className="mt-6 w-full py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-semibold text-center rounded-xl transition"
          >
            Lihat Semua Produk
          </Link>
        </div>
      </div>

      {/* Grid Bottom: Stok Menipis & Aktivitas Terbaru */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stok Menipis */}
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between min-h-[220px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Icon icon="solar:box-minimalistic-linear" width={18} />
              </div>
              Stok Menipis
            </h2>
            <Link href="/produk" className="text-xs text-blue-600 font-semibold hover:underline">
              Lihat Semua
            </Link>
          </div>

          <div className="space-y-3">
            {stokMenipisList.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-xs">
                <div>
                  <p className="font-semibold text-slate-700 dark:text-slate-200">{p.nama}</p>
                  <p className="text-[11px] text-slate-400 uppercase">{p.kategori}</p>
                </div>
                <span className="font-bold text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-2 py-1 rounded-md shrink-0">
                  Sisa {p.stok} {p.satuan_beli || p.satuan_jual?.[0] || ''}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Aktivitas Terbaru */}
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-xs border border-slate-100 dark:border-slate-700/60 flex flex-col justify-between min-h-[220px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Icon icon="solar:pulse-2-linear" width={18} />
              </div>
              Aktivitas Terbaru
            </h2>
            <Link href="/pos" className="text-xs text-blue-600 font-semibold hover:underline">
              Lihat Semua
            </Link>
          </div>

          <div className="space-y-3">
            {transaksiList.slice(0, 3).map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-xs">
                <div>
                  <p className="font-semibold text-slate-700 dark:text-slate-200">{t.nomor}</p>
                  <p className="text-[11px] text-slate-400">{t.pelanggan_nama}</p>
                </div>
                <span className="font-extrabold text-blue-600">
                  Rp {t.total.toLocaleString('id-ID')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
