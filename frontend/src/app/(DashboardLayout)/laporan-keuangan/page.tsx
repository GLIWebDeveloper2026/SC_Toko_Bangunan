'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { formatRupiah } from '@/lib/utils';
import { toast } from 'sonner';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';
import Pagination from '@/components/ui/pagination';

export default function LaporanKeuanganPage() {
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const { data: transaksiList = [], isLoading } = useQuery({
    queryKey: ['transaksi'],
    queryFn: async () => {
      const res = await api.get('/orders');
      return res.data?.data || res.data || [];
    },
  });

  const totalOmset = transaksiList.reduce((acc: number, item: any) => acc + (item.total || 0), 0);
  const totalLunas = transaksiList
    .filter((t: any) => (t.status || t.status_pembayaran) === 'lunas')
    .reduce((acc: number, item: any) => acc + (item.total || 0), 0);
  const totalPiutang = transaksiList
    .filter((t: any) => (t.status || t.status_pembayaran) === 'kredit')
    .reduce((acc: number, item: any) => acc + (item.sisa_bayar || item.total || 0), 0);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(transaksiList.length / ITEMS_PER_PAGE);
  const paginatedTransaksiList = transaksiList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleGenerateAISummary = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_summary',
          reportData: { totalOmset, totalLunas, totalPiutang, totalTransaksi: transaksiList.length },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAiSummary(data.summary);
        toast.success('Ringkasan Eksekutif AI berhasil disintesis!');
      }
    } catch (err) {
      toast.error('Gagal membuat ringkasan AI');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <BreadcrumbComp title="Laporan Keuangan Toko" image="/images/icon/laporan.png" items={[{ to: '/', title: 'Home' }, { title: 'Laporan Keuangan' }]} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Laporan Keuangan Toko</h1>
          <p className="text-sm text-slate-500">Ringkasan arus kas, omset penjualan, dan piutang pelanggan</p>
        </div>

        <button
          onClick={handleGenerateAISummary}
          disabled={aiLoading}
          className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition flex items-center gap-2"
        >
          {aiLoading ? '🤖 Menganalisis Laporan Keuangan...' : '✨ Generate AI Executive Summary'}
        </button>
      </div>

      {aiSummary && (
        <Card className="p-6 bg-slate-900 text-white rounded-2xl shadow-xl border-none space-y-3">
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <h3 className="font-bold text-base text-blue-400 flex items-center gap-2">
              🤖 Ringkasan Eksekutif & Insight Operasional AI (Owner Report)
            </h3>
            <button
              onClick={() => setAiSummary('')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Tutup
            </button>
          </div>
          <div className="text-xs leading-relaxed text-slate-200 whitespace-pre-line space-y-2">
            {aiSummary}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="p-5 border-slate-100 shadow-xs">
          <span className="text-sm text-slate-500">Total Omset Penjualan</span>
          <p className="text-2xl font-extrabold text-sky-600 mt-1">{formatRupiah(totalOmset)}</p>
        </Card>
        <Card className="p-5 border-slate-100 shadow-xs">
          <span className="text-sm text-emerald-600 font-medium">Kas Masuk (Lunas)</span>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{formatRupiah(totalLunas)}</p>
        </Card>
        <Card className="p-5 border-slate-100 shadow-xs">
          <span className="text-sm text-amber-600 font-medium">Total Piutang Belum Lunas</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{formatRupiah(totalPiutang)}</p>
        </Card>
      </div>

      <Card className="p-6 border-slate-100 shadow-xs">
        <h3 className="font-bold text-slate-800 mb-4">Riwayat Kas & Transaksi</h3>
        {isLoading ? (
          <p className="text-slate-400 py-4 text-center">Memuat data keuangan...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b">
                <tr>
                  <th className="py-3 px-4">No. Faktur</th>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTransaksiList.map((t: any) => (
                  <tr key={t.id} className="border-b hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-800">{t.kode_transaksi || t.nomor}</td>
                    <td className="py-3 px-4 text-slate-500">{t.created_at || t.tanggal || 'Hari Ini'}</td>
                    <td className="py-3 px-4">{t.pelanggan_nama || t.nama_pembeli || 'Umum'}</td>
                    <td className="py-3 px-4 text-right font-bold">{formatRupiah(t.total)}</td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          (t.status || t.status_pembayaran) === 'lunas'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {(t.status || t.status_pembayaran) === 'lunas' ? 'Lunas' : 'Kredit'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={transaksiList.length}
          itemsPerPage={10}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </Card>
    </div>
  );
}
