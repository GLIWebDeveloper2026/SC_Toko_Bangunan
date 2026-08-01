'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { formatRupiah, formatNumber } from '@/lib/utils';
import dynamic from 'next/dynamic';
import {
  IconChartLine,
  IconBox,
  IconUsers,
  IconPrinter,
  IconFileSpreadsheet,
  IconFileTypePdf,
  IconChevronLeft,
  IconChevronRight,
} from '@tabler/icons-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const Chart = dynamic(() => import('react-apexcharts'), { ssr: false });

export default function LaporanPage() {
  const [activeTab, setActiveTab] = useState<'penjualan' | 'stok' | 'pelanggan'>('penjualan');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Fetch all necessary data via API
  const { data: transaksiList = [] } = useQuery({
    queryKey: ['transaksi'],
    queryFn: async () => {
      const res = await api.get('/orders');
      return res.data?.data || res.data || [];
    },
  });

  const { data: produkList = [] } = useQuery({
    queryKey: ['produk'],
    queryFn: async () => {
      const res = await api.get('/products');
      return res.data?.data || res.data || [];
    },
  });

  const { data: pelangganList = [] } = useQuery({
    queryKey: ['pelanggan'],
    queryFn: async () => {
      const res = await api.get('/customers');
      return res.data?.data || res.data || [];
    },
  });

  // Sales aggregates
  const totalOmset = transaksiList.reduce((sum: number, t: any) => sum + parseFloat(t.total || '0'), 0);
  const totalLunas = transaksiList
    .filter((t: any) => t.status === 'lunas' || t.status === 'completed')
    .reduce((sum: number, t: any) => sum + parseFloat(t.total || '0'), 0);
  const totalPiutang = transaksiList
    .filter((t: any) => t.status === 'kredit' || t.status === 'pending')
    .reduce((sum: number, t: any) => sum + parseFloat(t.total || '0'), 0);

  // Pagination Helper
  const paginatedData = useMemo(() => {
    const currentList = activeTab === 'stok' ? produkList : activeTab === 'pelanggan' ? pelangganList : transaksiList;
    const startIndex = (currentPage - 1) * itemsPerPage;
    return currentList.slice(startIndex, startIndex + itemsPerPage);
  }, [activeTab, produkList, pelangganList, transaksiList, currentPage]);

  const totalPages = useMemo(() => {
    const currentList = activeTab === 'stok' ? produkList : activeTab === 'pelanggan' ? pelangganList : transaksiList;
    return Math.ceil((currentList.length || 1) / itemsPerPage);
  }, [activeTab, produkList, pelangganList, transaksiList]);

  // Export PDF Handler
  const handleExportPDF = () => {
    try {
      const doc = new jsPDF();
      const dateStr = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });

      doc.setFontSize(16);
      doc.text(`Laporan Toko Sumber Rejeki (${activeTab.toUpperCase()})`, 14, 15);
      doc.setFontSize(10);
      doc.text(`Tanggal Cetak: ${dateStr}`, 14, 22);

      if (activeTab === 'stok') {
        const tableBody = produkList.map((p: any) => [
          p.nama,
          (p.kategori || '-').toUpperCase(),
          p.is_custom_mix ? 'Cat Oplosan' : `${formatNumber(parseFloat(p.stok || '0'))} ${p.satuan_jual?.[0] || 'unit'}`,
          formatRupiah(parseFloat(p.harga_eceran || '0')),
          formatRupiah(parseFloat(p.stok || '0') * parseFloat(p.harga_eceran || '0')),
        ]);
        autoTable(doc, {
          startY: 28,
          head: [['Nama Produk', 'Kategori', 'Stok Fisik', 'Harga Eceran', 'Nilai Stok']],
          body: tableBody,
        });
      } else if (activeTab === 'pelanggan') {
        const tableBody = pelangganList.map((c: any) => [
          c.nama,
          (c.tipe || 'umum').toUpperCase(),
          c.kredit_limit ? formatRupiah(c.kredit_limit) : '-',
          formatRupiah(parseFloat(c.saldo_hutang || '0')),
          parseFloat(c.saldo_hutang || '0') > 0 ? 'Ada Tunggakan' : 'Lunas',
        ]);
        autoTable(doc, {
          startY: 28,
          head: [['Nama Pelanggan', 'Tipe', 'Kredit Limit', 'Saldo Hutang', 'Status']],
          body: tableBody,
        });
      } else {
        const tableBody = transaksiList.map((t: any) => [
          t.kode_transaksi || `TRX-${t.id}`,
          t.tanggal || '-',
          t.pelanggan_nama || 'Umum',
          (t.status || 'lunas').toUpperCase(),
          formatRupiah(parseFloat(t.total || '0')),
        ]);
        autoTable(doc, {
          startY: 28,
          head: [['Kode Transaksi', 'Tanggal', 'Pelanggan', 'Status', 'Total Omset']],
          body: tableBody,
        });
      }

      doc.save(`Laporan_${activeTab}_Sumber_Rejeki_${Date.now()}.pdf`);
      toast.success(`Laporan ${activeTab.toUpperCase()} berhasil di-download sebagai PDF!`);
    } catch (e: any) {
      toast.error('Gagal mengeksport PDF: ' + e.message);
    }
  };

  // Export Excel Handler
  const handleExportExcel = () => {
    try {
      let exportData: any[] = [];
      if (activeTab === 'stok') {
        exportData = produkList.map((p: any) => ({
          'Nama Produk': p.nama,
          Kategori: (p.kategori || '').toUpperCase(),
          'Stok Fisik': p.stok,
          'Harga Eceran': p.harga_eceran,
          'Nilai Stok': parseFloat(p.stok || '0') * parseFloat(p.harga_eceran || '0'),
        }));
      } else if (activeTab === 'pelanggan') {
        exportData = pelangganList.map((c: any) => ({
          'Nama Pelanggan': c.nama,
          Tipe: c.tipe,
          'Kredit Limit': c.kredit_limit,
          'Saldo Hutang': c.saldo_hutang || 0,
        }));
      } else {
        exportData = transaksiList.map((t: any) => ({
          'Kode Transaksi': t.kode_transaksi || `TRX-${t.id}`,
          Tanggal: t.tanggal,
          Pelanggan: t.pelanggan_nama || 'Umum',
          Status: t.status,
          Total: t.total,
        }));
      }

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, `Laporan_${activeTab}`);
      XLSX.writeFile(workbook, `Laporan_${activeTab}_Sumber_Rejeki_${Date.now()}.xlsx`);
      toast.success(`Laporan ${activeTab.toUpperCase()} berhasil di-download sebagai Excel!`);
    } catch (e: any) {
      toast.error('Gagal mengeksport Excel: ' + e.message);
    }
  };

  // Sales Chart options
  const salesChartOptions: ApexCharts.ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false } },
    colors: ['#2563eb', '#059669', '#d97706'],
    plotOptions: { bar: { borderRadius: 6, columnWidth: '45%' } },
    xaxis: { categories: ['Total Omset', 'Lunas', 'Kredit / Piutang'] },
    yaxis: { labels: { formatter: (val) => `Rp ${(val / 1000).toFixed(0)}k` } },
    dataLabels: { enabled: false },
  };

  const salesChartSeries = [
    {
      name: 'Nominal',
      data: [totalOmset, totalLunas, totalPiutang],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Export Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Laporan & Analistik Bisnis</h1>
          <p className="text-xs text-gray-500">Ringkasan performa toko bangunan, posisi stok, dan neraca piutang</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm"
          >
            <IconFileSpreadsheet className="w-4 h-4" />
            Excel
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm"
          >
            <IconFileTypePdf className="w-4 h-4" />
            PDF
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm"
          >
            <IconPrinter className="w-4 h-4" />
            Cetak
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 space-x-6">
        {[
          { id: 'penjualan', label: 'Laporan Penjualan', icon: IconChartLine },
          { id: 'stok', label: 'Laporan Stok Barang', icon: IconBox },
          { id: 'pelanggan', label: 'Laporan Piutang Pelanggan', icon: IconUsers },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setCurrentPage(1);
              }}
              className={`flex items-center gap-2 py-3 border-b-2 font-bold text-xs transition ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Penjualan */}
      {activeTab === 'penjualan' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-gray-400 font-medium uppercase">Total Omset Penjualan</span>
              <h3 className="text-2xl font-bold text-blue-600 mt-1">{formatRupiah(totalOmset)}</h3>
            </div>
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-gray-400 font-medium uppercase">Penerimaan Tunai (Lunas)</span>
              <h3 className="text-2xl font-bold text-emerald-600 mt-1">{formatRupiah(totalLunas)}</h3>
            </div>
            <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl border shadow-sm">
              <span className="text-xs text-gray-400 font-medium uppercase">Total Piutang Belum Terbayar</span>
              <h3 className="text-2xl font-bold text-amber-600 mt-1">{formatRupiah(totalPiutang)}</h3>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border shadow-sm">
            <h3 className="text-sm font-bold mb-4">Grafik Komposisi Penjualan</h3>
            <div className="h-64">
              <Chart options={salesChartOptions} series={salesChartSeries} type="bar" height="100%" />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Stok */}
      {activeTab === 'stok' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border shadow-sm overflow-hidden space-y-4 p-4">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-700/50 uppercase text-[11px]">
              <tr>
                <th className="p-4">Nama Produk</th>
                <th className="p-4">Kategori</th>
                <th className="p-4">Stok Fisik</th>
                <th className="p-4">Harga Eceran</th>
                <th className="p-4">Estimasi Nilai Stok</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {paginatedData.map((p: any) => {
                const stokVal = parseFloat(p.stok || '0');
                const nilaiStok = stokVal * parseFloat(p.harga_eceran || '0');

                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-4 font-bold text-gray-900 dark:text-white">{p.nama}</td>
                    <td className="p-4 uppercase">{p.kategori}</td>
                    <td className="p-4 font-bold">
                      <span className={stokVal <= 50 && !p.is_custom_mix ? 'text-rose-600' : ''}>
                        {p.is_custom_mix ? 'Cat Oplosan' : `${formatNumber(stokVal)} ${p.satuan_jual?.[0] || ''}`}
                      </span>
                    </td>
                    <td className="p-4">{formatRupiah(p.harga_eceran)}</td>
                    <td className="p-4 font-bold text-blue-600">{p.is_custom_mix ? '-' : formatRupiah(nilaiStok)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between pt-2 border-t text-xs">
            <span className="text-gray-500">
              Halaman {currentPage} dari {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-40"
              >
                <IconChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-40"
              >
                <IconChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Pelanggan */}
      {activeTab === 'pelanggan' && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border shadow-sm overflow-hidden space-y-4 p-4">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-700/50 uppercase text-[11px]">
              <tr>
                <th className="p-4">Nama Pelanggan</th>
                <th className="p-4">Tipe</th>
                <th className="p-4">Kredit Limit</th>
                <th className="p-4">Saldo Hutang</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {paginatedData.map((c: any) => {
                const hutang = parseFloat(c.saldo_hutang || '0');
                return (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="p-4 font-bold text-gray-900 dark:text-white">{c.nama}</td>
                    <td className="p-4 uppercase">{c.tipe}</td>
                    <td className="p-4">{c.kredit_limit ? formatRupiah(c.kredit_limit) : '-'}</td>
                    <td className="p-4 font-bold text-amber-600">{formatRupiah(hutang)}</td>
                    <td className="p-4">
                      {hutang > 0 ? (
                        <span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded text-[10px]">
                          Ada Tunggakan
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[10px]">
                          Lunas
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between pt-2 border-t text-xs">
            <span className="text-gray-500">
              Halaman {currentPage} dari {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-40"
              >
                <IconChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-40"
              >
                <IconChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
