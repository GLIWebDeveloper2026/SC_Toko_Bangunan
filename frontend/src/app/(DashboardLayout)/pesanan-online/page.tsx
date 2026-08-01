'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { PesananOnline } from '@/types';
import { formatRupiah } from '@/lib/utils';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { IconCheck, IconX, IconTruck, IconPackage, IconShoppingBag, IconEye } from '@tabler/icons-react';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';

export default function PesananOnlinePage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<PesananOnline | null>(null);
  const [showModal, setShowModal] = useState(false);

  const { data: pesananListRaw = [], isLoading } = useQuery({
    queryKey: ['pesanan'],
    queryFn: async () => {
      const res = await api.get('/orders');
      return res.data?.data || res.data || [];
    },
  });

  const pesananList = (pesananListRaw || []).filter((p: any) =>
    !statusFilter || p.status === statusFilter
  );

  const { data: orderDetail } = useQuery({
    queryKey: ['pesananDetail', selectedOrder?.id],
    queryFn: async () => {
      if (!selectedOrder) return null;
      const res = await api.get(`/api/pesanan/${selectedOrder.id}`);
      return res.data;
    },
    enabled: !!selectedOrder && showModal,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      try {
        return await api.patch(`/api/pesanan/${id}/status`, { status });
      } catch (e) {
        return await mockService.updatePesananStatus(id, status);
      }
    },
    onSuccess: () => {
      toast.success('Status pesanan berhasil diperbarui');
      queryClient.invalidateQueries({ queryKey: ['pesanan'] });
      setShowModal(false);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal merubah status pesanan');
    },
  });

  const convertMutation = useMutation({
    mutationFn: async (id: string) => {
      try {
        return await api.post(`/api/pesanan/${id}/konversi`);
      } catch (e) {
        return await mockService.updatePesananStatus(id, 'selesai');
      }
    },
    onSuccess: () => {
      toast.success('Pesanan online berhasil dikonversi ke Transaksi offline!');
      queryClient.invalidateQueries({ queryKey: ['pesanan'] });
      queryClient.invalidateQueries({ queryKey: ['transaksi'] });
      queryClient.invalidateQueries({ queryKey: ['produk'] });
      setShowModal(false);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal mengonversi pesanan ke transaksi');
    },
  });

  return (
    <div className="space-y-6">
      <BreadcrumbComp title="Pesanan Online E-Commerce" image="/images/icon/order.png" items={[{ to: '/', title: 'Home' }, { title: 'Pesanan Online' }]} />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Pesanan Online E-Commerce</h1>
          <p className="text-xs text-gray-500">Konfirmasi pesanan masuk, update pengiriman, dan konversi ke transaksi kasir</p>
        </div>
      </div>

      {/* Filter Status Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { label: 'Semua Status', value: '' },
          { label: 'Menunggu Konfirmasi', value: 'menunggu_konfirmasi' },
          { label: 'Dikonfirmasi', value: 'dikonfirmasi' },
          { label: 'Siap Diambil / Dikirim', value: 'siap_diambil' },
          { label: 'Selesai', value: 'selesai' },
          { label: 'Dibatalkan', value: 'dibatalkan' },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
              statusFilter === tab.value
                ? 'bg-blue-600 text-white shadow'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 uppercase text-[11px]">
              <tr>
                <th className="p-4">No. Pesanan</th>
                <th className="p-4">Nama Pembeli</th>
                <th className="p-4">Metode Kirim</th>
                <th className="p-4">Total</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="p-4"><Skeleton className="h-4 w-28 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-36 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4 text-center"><Skeleton className="h-6 w-20 mx-auto bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                  </tr>
                ))
              ) : pesananList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-400">
                    Belum ada pesanan online.
                  </td>
                </tr>
              ) : (
                pesananList.map((order: any) => (
                  <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="p-4 font-bold text-blue-600">{order.nomor}</td>
                    <td className="p-4">
                      <span className="font-bold text-gray-900 dark:text-white block">{order.nama_pembeli}</span>
                      <span className="text-[10px] text-gray-400">{order.telepon}</span>
                    </td>
                    <td className="p-4 uppercase">
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-[10px] font-bold">
                        {order.metode_pengiriman === 'ambil_sendiri' ? 'Ambil Sendiri' : 'Diantar'}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-gray-900 dark:text-white">{formatRupiah(order.total)}</td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                          order.status === 'menunggu_konfirmasi'
                            ? 'bg-amber-100 text-amber-800'
                            : order.status === 'dikonfirmasi'
                            ? 'bg-blue-100 text-blue-800'
                            : order.status === 'selesai'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => {
                          setSelectedOrder(order);
                          setShowModal(true);
                        }}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 font-bold rounded-lg text-xs"
                      >
                        Detail & Aksi
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail & Actions */}
      {showModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-lg p-6 rounded-2xl shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold">Detail Pesanan {selectedOrder.nomor}</h3>
                <span className="text-xs text-gray-400">Pembeli: {selectedOrder.nama_pembeli}</span>
              </div>
              <button onClick={() => setShowModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Info Pembeli */}
            <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl space-y-1 text-xs">
              <p>
                <strong>Telepon:</strong> {selectedOrder.telepon}
              </p>
              <p>
                <strong>Alamat:</strong> {selectedOrder.alamat}
              </p>
              <p>
                <strong>Catatan:</strong> {selectedOrder.catatan || '-'}
              </p>
            </div>

            {/* Items List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-gray-500 uppercase">Daftar Barang</h4>
              {orderDetail?.items?.map((item: any) => (
                <div key={item.id} className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded-lg">
                  <div>
                    <span className="font-bold block">{item.nama_produk}</span>
                    <span className="text-[10px] text-gray-400">
                      {item.qty} {item.satuan_display} x {formatRupiah(item.harga_satuan)}
                    </span>
                  </div>
                  <span className="font-bold">{formatRupiah(item.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between items-center text-sm font-extrabold pt-2 border-t">
                <span>TOTAL:</span>
                <span className="text-blue-600">{formatRupiah(selectedOrder.total)}</span>
              </div>
            </div>

            {/* Action Buttons based on status */}
            <div className="pt-3 border-t space-y-2">
              {selectedOrder.status === 'menunggu_konfirmasi' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => updateStatusMutation.mutate({ id: selectedOrder.id, status: 'dibatalkan' })}
                    className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold"
                  >
                    Tolak Pesanan
                  </button>
                  <button
                    onClick={() => updateStatusMutation.mutate({ id: selectedOrder.id, status: 'dikonfirmasi' })}
                    className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
                  >
                    Konfirmasi Pesanan
                  </button>
                </div>
              )}

              {selectedOrder.status === 'dikonfirmasi' && (
                <div className="space-y-2">
                  <button
                    onClick={() => convertMutation.mutate(selectedOrder.id)}
                    disabled={convertMutation.isPending}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow"
                  >
                    Proses ke Kasir & Potong Stok
                  </button>
                  <button
                    onClick={() => updateStatusMutation.mutate({ id: selectedOrder.id, status: 'siap_diambil' })}
                    className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold"
                  >
                    Tandai Siap / Dikirim
                  </button>
                </div>
              )}

              {(selectedOrder.status === 'siap_diambil' || selectedOrder.status === 'dikirim') && (
                <button
                  onClick={() => updateStatusMutation.mutate({ id: selectedOrder.id, status: 'selesai' })}
                  className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow"
                >
                  Tandai Pesanan Selesai
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
