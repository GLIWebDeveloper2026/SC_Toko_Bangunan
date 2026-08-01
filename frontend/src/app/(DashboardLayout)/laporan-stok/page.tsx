'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Icon } from '@iconify/react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';
import Pagination from '@/components/ui/pagination';

export default function LaporanStokPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const { data: produkList = [], isLoading } = useQuery({
    queryKey: ['produk'],
    queryFn: async () => {
      const res = await api.get('/products');
      return res.data?.data || res.data || [];
    },
  });

  const lowStock = produkList.filter((p: any) => p.stok <= p.min_stok);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(produkList.length / ITEMS_PER_PAGE);
  const paginatedProdukList = produkList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-6">
      <BreadcrumbComp title="Laporan Stok Barang" image="/images/icon/laporanstok.png" items={[{ to: '/', title: 'Home' }, { title: 'Laporan Stok' }]} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Laporan Stok Barang</h1>
          <p className="text-sm text-slate-500">Ringkasan ketersediaan barang dan peringatan stok menipis</p>
        </div>
        <Button asChild className="bg-sky-500 hover:bg-sky-600">
          <Link href="/produk">
            <Icon icon="solar:box-minimalistic-linear" className="mr-2" /> Kelola Produk
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="p-5 border-slate-100 shadow-xs">
          <span className="text-sm text-slate-500">Total Jenis Barang</span>
          <p className="text-2xl font-extrabold text-slate-800 mt-1">{produkList.length} Item</p>
        </Card>
        <Card className="p-5 border-slate-100 shadow-xs">
          <span className="text-sm text-amber-600 font-medium">Stok Perlu Restock</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{lowStock.length} Item</p>
        </Card>
        <Card className="p-5 border-slate-100 shadow-xs">
          <span className="text-sm text-emerald-600 font-medium">Stok Aman</span>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{produkList.length - lowStock.length} Item</p>
        </Card>
      </div>

      <Card className="p-6 border-slate-100 shadow-xs">
        <h3 className="font-bold text-slate-800 mb-4">Daftar Inventaris Produk</h3>
        {isLoading ? (
          <p className="text-slate-400 py-4 text-center">Memuat data stok...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-semibold border-b">
                <tr>
                  <th className="py-3 px-4">Nama Produk</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4 text-right">Stok Saat Ini</th>
                  <th className="py-3 px-4 text-right">Min. Stok</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {paginatedProdukList.map((p: any) => {
                  const isLow = p.stok <= p.min_stok;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-medium text-slate-800">{p.nama}</td>
                      <td className="py-3 px-4">{p.kategori}</td>
                      <td className="py-3 px-4 text-right font-bold">{p.stok} {p.satuan_terkecil}</td>
                      <td className="py-3 px-4 text-right">{p.min_stok} {p.satuan_terkecil}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          isLow ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {isLow ? 'Restock' : 'Aman'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={produkList.length}
          itemsPerPage={10}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </Card>
    </div>
  );
}
