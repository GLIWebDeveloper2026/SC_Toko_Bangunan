'use client';

import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { mockService } from '@/lib/mockService';
import { formatRupiah } from '@/lib/utils';

export default function LaporanKeuanganPage() {
  const { data: transaksiList = [], isLoading } = useQuery({
    queryKey: ['transaksi'],
    queryFn: async () => mockService.getTransaksi(),
  });

  const totalOmset = transaksiList.reduce((acc: number, item: any) => acc + (item.total || 0), 0);
  const totalLunas = transaksiList
    .filter((t: any) => (t.status || t.status_pembayaran) === 'lunas')
    .reduce((acc: number, item: any) => acc + (item.total || 0), 0);
  const totalPiutang = transaksiList
    .filter((t: any) => (t.status || t.status_pembayaran) === 'kredit')
    .reduce((acc: number, item: any) => acc + (item.sisa_bayar || item.total || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Laporan Keuangan Toko</h1>
          <p className="text-sm text-slate-500">Ringkasan arus kas, omset penjualan, dan piutang pelanggan</p>
        </div>
      </div>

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
              <tbody className="divide-y">
                {transaksiList.map((t: any) => {
                  const statusStr = (t.status || t.status_pembayaran || 'LUNAS').toString();
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-mono font-medium text-slate-800">{t.nomor || t.kode_transaksi || t.id}</td>
                      <td className="py-3 px-4">{new Date(t.created_at || Date.now()).toLocaleDateString('id-ID')}</td>
                      <td className="py-3 px-4">{t.pelanggan_nama || t.nama_pelanggan || 'Pelanggan Cash'}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-800">{formatRupiah(t.total || 0)}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          statusStr.toLowerCase() === 'lunas' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {statusStr.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
