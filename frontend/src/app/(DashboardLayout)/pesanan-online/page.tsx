'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { PesananOnline } from '@/types';
import { formatRupiah } from '@/lib/utils';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { IconCheck, IconX, IconTruck, IconPackage, IconShoppingBag, IconEye, IconTrash, IconBan, IconRefresh } from '@tabler/icons-react';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';
import Pagination from '@/components/ui/pagination';

// Seed data dummy lengkap yang mencakup semua status
const INITIAL_DUMMY_ORDERS: (PesananOnline & { alasan_batal?: string })[] = [
  {
    id: 'ord-001',
    nomor: 'ORD-20260801-001',
    nama_pembeli: 'Budi Santoso',
    telepon: '081234567890',
    alamat: 'Jl. Merdeka No. 12, Surabaya',
    metode_pengiriman: 'diantar',
    status: 'menunggu_konfirmasi',
    total: '450000',
    catatan: 'Tolong dikirim sebelum jam 3 sore ya Pak',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    items: [
      { id: 'item-1', pesanan_id: 'ord-001', produk_id: 'p1', nama_produk: 'Cat Tembok Dulux White 5kg', qty: '2', satuan_display: 'Galon', harga_satuan: '175000', subtotal: '350000' },
      { id: 'item-2', pesanan_id: 'ord-001', produk_id: 'p2', nama_produk: 'Kuas Cat 3 Inch', qty: '2', satuan_display: 'Pcs', harga_satuan: '50000', subtotal: '100000' },
    ],
  },
  {
    id: 'ord-002',
    nomor: 'ORD-20260801-002',
    nama_pembeli: 'Siti Rahma',
    telepon: '085711223344',
    alamat: 'Jl. Pemuda No. 45, Surabaya',
    metode_pengiriman: 'ambil_sendiri',
    status: 'dikonfirmasi',
    total: '680000',
    catatan: 'Nanti dijemput suami saya jam 5 sore',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    items: [
      { id: 'item-3', pesanan_id: 'ord-002', produk_id: 'p3', nama_produk: 'Semen Tiga Roda 50kg', qty: '10', satuan_display: 'Sak', harga_satuan: '68000', subtotal: '680000' },
    ],
  },
  {
    id: 'ord-003',
    nomor: 'ORD-20260801-003',
    nama_pembeli: 'Ahmad Fauzi',
    telepon: '081987654321',
    alamat: 'Jl. Diponegoro No. 88, Surabaya',
    metode_pengiriman: 'diantar',
    status: 'siap_diambil',
    total: '320000',
    catatan: 'Mohon dibungkus rapi',
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    items: [
      { id: 'item-4', pesanan_id: 'ord-003', produk_id: 'p4', nama_produk: 'Pipa PVC Wavin 1/2"', qty: '10', satuan_display: 'Batang', harga_satuan: '32000', subtotal: '320000' },
    ],
  },
  {
    id: 'ord-004',
    nomor: 'ORD-20260801-004',
    nama_pembeli: 'PT Bangun Sejahtera (Pak Eko)',
    telepon: '082133445566',
    alamat: 'Kawasan Industri Rungkut Blok B4, Surabaya',
    metode_pengiriman: 'diantar',
    status: 'selesai',
    total: '1360000',
    catatan: 'Sudah lunas via Transfer BCA',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
    items: [
      { id: 'item-5', pesanan_id: 'ord-004', produk_id: 'p3', nama_produk: 'Semen Tiga Roda 50kg', qty: '20', satuan_display: 'Sak', harga_satuan: '68000', subtotal: '1360000' },
    ],
  },
  {
    id: 'ord-005',
    nomor: 'ORD-20260801-005',
    nama_pembeli: 'Dewi Lestari',
    telepon: '081399887766',
    alamat: 'Jl. Raya Darmo No. 102, Surabaya',
    metode_pengiriman: 'ambil_sendiri',
    status: 'dibatalkan',
    alasan_batal: 'Stok cat warna khusus sedang kosong dari distributor',
    total: '250000',
    catatan: 'Pembeli membatalkan karena stok warna habis',
    created_at: new Date(Date.now() - 3600000 * 30).toISOString(),
    items: [
      { id: 'item-6', pesanan_id: 'ord-005', produk_id: 'p5', nama_produk: 'Cat Tinting Nippon Weatherbond 2.5L', qty: '1', satuan_display: 'Galon', harga_satuan: '250000', subtotal: '250000' },
    ],
  },
];

export default function PesananOnlinePage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<(PesananOnline & { alasan_batal?: string }) | null>(null);
  const [showModal, setShowModal] = useState(false);

  // State untuk Modal Pembatalan dengan Alasan
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [orderToCancel, setOrderToCancel] = useState<string | null>(null);

  // Local storage state untuk pesanan dummy agar aksi hapus & update status persisten di browser
  const [ordersState, setOrdersState] = useState<(PesananOnline & { alasan_batal?: string })[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('pesanan_online_db');
    if (saved) {
      try {
        setOrdersState(JSON.parse(saved));
      } catch (e) {
        setOrdersState(INITIAL_DUMMY_ORDERS);
        localStorage.setItem('pesanan_online_db', JSON.stringify(INITIAL_DUMMY_ORDERS));
      }
    } else {
      setOrdersState(INITIAL_DUMMY_ORDERS);
      localStorage.setItem('pesanan_online_db', JSON.stringify(INITIAL_DUMMY_ORDERS));
    }
  }, []);

  const saveOrders = (newOrders: (PesananOnline & { alasan_batal?: string })[]) => {
    setOrdersState(newOrders);
    localStorage.setItem('pesanan_online_db', JSON.stringify(newOrders));
    queryClient.invalidateQueries({ queryKey: ['pesanan'] });
  };

  const resetSeedData = () => {
    setOrdersState(INITIAL_DUMMY_ORDERS);
    localStorage.setItem('pesanan_online_db', JSON.stringify(INITIAL_DUMMY_ORDERS));
    toast.success('Data dummy pesanan berhasil di-reset ke status lengkap!');
  };

  const { data: pesananListRaw = [], isLoading } = useQuery({
    queryKey: ['pesanan', ordersState],
    queryFn: async () => {
      try {
        const res = await api.get('/orders');
        const apiData = res.data?.data || res.data;
        if (Array.isArray(apiData) && apiData.length > 0 && apiData[0].nomor) {
          return apiData;
        }
      } catch (e) {
        // Fallback to local storage state
      }
      return ordersState;
    },
    initialData: ordersState,
  });

  const displayList = pesananListRaw.length > 0 ? pesananListRaw : ordersState;

  const pesananList = (displayList || []).filter((p: any) =>
    !statusFilter || p.status === statusFilter
  );

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(pesananList.length / ITEMS_PER_PAGE);
  const paginatedPesananList = pesananList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const orderDetail = selectedOrder;

  // Update Status Handler
  const handleUpdateStatus = (id: string, status: string, alasan?: string) => {
    const updated = ordersState.map((ord) => {
      if (ord.id === id) {
        return {
          ...ord,
          status: status as any,
          ...(alasan ? { alasan_batal: alasan } : {}),
        };
      }
      return ord;
    });
    saveOrders(updated);
    toast.success(`Status pesanan berhasil diperbarui menjadi ${status.replace(/_/g, ' ')}`);
    setShowModal(false);
    setShowCancelModal(false);
    setCancelReason('');
    setOrderToCancel(null);
  };

  // Delete Completed Order Handler
  const handleDeleteCompletedOrder = (id: string, nomor: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus pesanan ${nomor} yang sudah Selesai?`)) {
      const updated = ordersState.filter((ord) => ord.id !== id);
      saveOrders(updated);
      toast.success(`Pesanan ${nomor} berhasil dihapus.`);
      if (selectedOrder?.id === id) {
        setShowModal(false);
        setSelectedOrder(null);
      }
    }
  };

  // Open Cancel Modal
  const openCancelDialog = (id: string) => {
    setOrderToCancel(id);
    setCancelReason('');
    setShowCancelModal(true);
  };

  const handleConfirmCancel = () => {
    if (!orderToCancel) return;
    if (!cancelReason.trim()) {
      toast.error('Harap masukkan alasan pembatalan!');
      return;
    }
    handleUpdateStatus(orderToCancel, 'dibatalkan', cancelReason);
  };

  return (
    <div className="space-y-6">
      <BreadcrumbComp title="Pesanan Online E-Commerce" image="/images/icon/order.png" items={[{ to: '/', title: 'Home' }, { title: 'Pesanan Online' }]} />

      {/* Header & Reset Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Pesanan Online E-Commerce</h1>
          <p className="text-xs text-gray-500">Konfirmasi pesanan masuk, update pengiriman, hapus pesanan selesai, dan kelola pembatalan</p>
        </div>
        <button
          onClick={resetSeedData}
          className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-xl text-xs font-bold transition self-start sm:self-auto"
        >
          <IconRefresh className="w-4 h-4" />
          Reset Seed Data Dummy
        </button>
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
                    Belum ada pesanan online untuk status ini.
                  </td>
                </tr>
              ) : (
                paginatedPesananList.map((order: any) => (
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
                            : order.status === 'siap_diambil' || order.status === 'dikirim'
                            ? 'bg-purple-100 text-purple-800'
                            : order.status === 'selesai'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {(order.status || '').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedOrder(order);
                            setShowModal(true);
                          }}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 font-bold rounded-lg text-xs"
                        >
                          Detail & Aksi
                        </button>
                        {order.status === 'selesai' && (
                          <button
                            onClick={() => handleDeleteCompletedOrder(order.id, order.nomor)}
                            title="Hapus Pesanan Selesai"
                            className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 rounded-lg transition"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={pesananList.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={(page) => setCurrentPage(page)}
        />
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
              {selectedOrder.status === 'dibatalkan' && selectedOrder.alasan_batal && (
                <div className="pt-2 border-t mt-2 text-rose-600 dark:text-rose-400">
                  <strong>Alasan Pembatalan:</strong> {selectedOrder.alasan_batal}
                </div>
              )}
            </div>

            {/* Items List */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-gray-500 uppercase">Daftar Barang</h4>
              {orderDetail?.items?.map((item: any) => (
                <div key={item.id} className="flex justify-between items-center text-xs p-2 bg-gray-50 dark:bg-gray-700/40 rounded-lg">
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
                    onClick={() => openCancelDialog(selectedOrder.id)}
                    className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition"
                  >
                    Batalkan / Tolak
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'dikonfirmasi')}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                  >
                    Konfirmasi Pesanan
                  </button>
                </div>
              )}

              {selectedOrder.status === 'dikonfirmasi' && (
                <div className="space-y-2">
                  <button
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'siap_diambil')}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition"
                  >
                    Tandai Siap / Dikirim
                  </button>
                  <button
                    onClick={() => openCancelDialog(selectedOrder.id)}
                    className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition"
                  >
                    Batalkan Pesanan
                  </button>
                </div>
              )}

              {(selectedOrder.status === 'siap_diambil' || selectedOrder.status === 'dikirim') && (
                <div className="space-y-2">
                  <button
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'selesai')}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition"
                  >
                    Tandai Pesanan Selesai
                  </button>
                  <button
                    onClick={() => openCancelDialog(selectedOrder.id)}
                    className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition"
                  >
                    Batalkan Pesanan
                  </button>
                </div>
              )}

              {selectedOrder.status === 'selesai' && (
                <button
                  onClick={() => handleDeleteCompletedOrder(selectedOrder.id, selectedOrder.nomor)}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center justify-center gap-1.5"
                >
                  <IconTrash className="w-4 h-4" />
                  Hapus Pesanan Selesai Ini
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Input Alasan Pembatalan */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-md p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <IconBan className="w-5 h-5" />
                Pembatalan Pesanan
              </h3>
              <button onClick={() => setShowCancelModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Alasan Pembatalan <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Contoh: Stok barang kosong / Pembeli meminta refund / Alamat di luar jangkauan..."
                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-xl text-xs bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-500 min-h-[90px]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow"
              >
                Simpan Pembatalan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

