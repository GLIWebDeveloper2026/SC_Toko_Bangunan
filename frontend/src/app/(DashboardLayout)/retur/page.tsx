'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Retur, Produk, Pelanggan } from '@/types';
import { formatRupiah, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import { IconPlus, IconX, IconCheck, IconTrash, IconEye, IconRefresh } from '@tabler/icons-react';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';
import Pagination from '@/components/ui/pagination';

export default function ReturPage() {
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProsesModal, setShowProsesModal] = useState(false);
  const [selectedRetur, setSelectedRetur] = useState<Retur | null>(null);

  // New Return Form State
  const [pelangganId, setPelangganId] = useState('');
  const [alasan, setAlasan] = useState('');
  const [returnItems, setReturnItems] = useState<
    Array<{ produk_id: string; nama_produk: string; qty: number; satuan_display: string; kondisi: 'baik' | 'rusak' }>
  >([]);

  // Selected product to add to return draft
  const [selectedProdukId, setSelectedProdukId] = useState('');
  const [inputQty, setInputQty] = useState(1);
  const [inputKondisi, setInputKondisi] = useState<'baik' | 'rusak'>('baik');

  // Process Return State (Admin inspection per item)
  const [processItems, setProcessItems] = useState<
    Array<{ id: string; produk_id: string; nama_produk: string; qty_diterima: number; kondisi: 'baik' | 'rusak' }>
  >([]);

  // Fetch Returns via API / PostgreSQL
  const { data: returList = [], isLoading } = useQuery({
    queryKey: ['retur'],
    queryFn: async () => {
      const res = await api.get('/returns');
      return res.data?.data || res.data || [];
    },
  });

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(returList.length / ITEMS_PER_PAGE);
  const paginatedReturList = returList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Fetch Products & Customers for dropdowns via API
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

  // Detail Retur Query
  const { data: returDetail } = useQuery({
    queryKey: ['returDetail', selectedRetur?.id],
    queryFn: async () => {
      if (!selectedRetur) return null;
      const res = await api.get(`/api/retur/${selectedRetur.id}`);
      return res.data;
    },
    enabled: !!selectedRetur && showProsesModal,
  });

  // Create Return Mutation
  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post('/returns', payload);
      return res.data || res;
    },
    onSuccess: (data: any) => {
      toast.success(`Pengajuan Retur ${data?.nomor_retur || data?.kode_retur || 'RTR-SUCCESS'} berhasil dibuat`);
      queryClient.invalidateQueries({ queryKey: ['retur'] });
      setShowCreateModal(false);
      resetCreateForm();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal membuat retur');
    },
  });

  // Process Return Mutation
  const prosesMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post('/returns', payload);
      return res.data || res;
    },
    onSuccess: () => {
      toast.success('Retur berhasil diproses! Stok & Saldo tagihan telah diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['retur'] });
      queryClient.invalidateQueries({ queryKey: ['produk'] });
      queryClient.invalidateQueries({ queryKey: ['pelanggan'] });
      setShowProsesModal(false);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal memproses retur');
    },
  });

  const resetCreateForm = () => {
    setPelangganId('');
    setAlasan('');
    setReturnItems([]);
    setSelectedProdukId('');
    setInputQty(1);
    setInputKondisi('baik');
  };

  const handleAddItemToReturn = () => {
    if (!selectedProdukId) return;
    const prod = produkList.find((p: any) => p.id === selectedProdukId);
    if (!prod) return;

    setReturnItems([
      ...returnItems,
      {
        produk_id: prod.id,
        nama_produk: prod.nama,
        qty: inputQty,
        satuan_display: prod.satuan_jual?.[0] || 'unit',
        kondisi: inputKondisi,
      },
    ]);

    setSelectedProdukId('');
    setInputQty(1);
  };

  const handleOpenProsesModal = (ret: Retur) => {
    setSelectedRetur(ret);
    setShowProsesModal(true);
  };

  return (
    <div className="space-y-6">
      <BreadcrumbComp title="Retur Barang & Penyesuaian" image="/images/icon/retur.png" items={[{ to: '/', title: 'Home' }, { title: 'Retur Barang' }]} />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Retur Barang & Penyesuaian Stok</h1>
          <p className="text-xs text-gray-500">
            Pengajuan pengembalian barang dari pelanggan, verifikasi kondisi parsial, dan update otomatis saldo tagihan
          </p>
        </div>
        <button
          onClick={() => {
            resetCreateForm();
            setShowCreateModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow"
        >
          <IconPlus className="w-4 h-4" />
          Buat Pengajuan Retur
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 uppercase text-[11px]">
              <tr>
                <th className="p-4">No. Retur</th>
                <th className="p-4">Pelanggan</th>
                <th className="p-4">Alasan Retur</th>
                <th className="p-4">Status</th>
                <th className="p-4">Tanggal</th>
                <th className="p-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-400">
                    Memuat data...
                  </td>
                </tr>
              ) : returList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-400">
                    Belum ada pengajuan retur barang.
                  </td>
                </tr>
              ) : (
                paginatedReturList.map((ret: any) => (
                  <tr key={ret.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="p-4 font-bold text-blue-600">{ret.nomor}</td>
                    <td className="p-4 font-medium text-gray-900 dark:text-white">
                      {ret.pelanggan_nama || 'Pelanggan Umum'}
                    </td>
                    <td className="p-4 text-gray-600 italic">"{ret.alasan}"</td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                          ret.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : ret.status === 'diterima'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {ret.status}
                      </span>
                    </td>
                    <td className="p-4 text-gray-400">
                      {new Date(ret.created_at).toLocaleDateString('id-ID')}
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleOpenProsesModal(ret)}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 font-bold rounded-lg text-xs"
                      >
                        {ret.status === 'pending' ? 'Proses Retur' : 'Detail'}
                      </button>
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
          totalItems={returList.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </div>

      {/* Modal 1: Create Return */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-lg p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold">Form Pengajuan Retur</h3>
              <button onClick={() => setShowCreateModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Pilih Pelanggan</label>
                <select
                  value={pelangganId}
                  onChange={(e) => setPelangganId(e.target.value)}
                  className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                >
                  <option value="">-- Pelanggan Umum --</option>
                  {pelangganList.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.nama} ({c.telepon || 'No Telp'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Alasan Retur</label>
                <input
                  type="text"
                  required
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  placeholder="Misal: Kemasan sak robek / Salah kirim produk"
                />
              </div>

              {/* Add Item Box */}
              <div className="p-3 bg-gray-50 dark:bg-gray-700/40 rounded-xl border space-y-2">
                <span className="text-xs font-bold block text-gray-700 dark:text-gray-200">Tambah Barang Di-Retur</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={selectedProdukId}
                    onChange={(e) => setSelectedProdukId(e.target.value)}
                    className="sm:col-span-2 p-2 bg-white dark:bg-gray-800 border rounded-lg text-xs outline-none"
                  >
                    <option value="">-- Pilih Produk --</option>
                    {produkList.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.nama}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={inputQty}
                    onChange={(e) => setInputQty(parseFloat(e.target.value) || 1)}
                    className="p-2 bg-white dark:bg-gray-800 border rounded-lg text-xs outline-none"
                    placeholder="Qty"
                  />
                </div>
                <div className="flex justify-between items-center pt-1">
                  <div className="flex gap-2">
                    <label className="text-xs flex items-center gap-1 cursor-pointer">
                      <input
                        type="radio"
                        name="kondisi"
                        checked={inputKondisi === 'baik'}
                        onChange={() => setInputKondisi('baik')}
                      />
                      Kondisi Baik
                    </label>
                    <label className="text-xs flex items-center gap-1 cursor-pointer">
                      <input
                        type="radio"
                        name="kondisi"
                        checked={inputKondisi === 'rusak'}
                        onChange={() => setInputKondisi('rusak')}
                      />
                      Kondisi Rusak
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddItemToReturn}
                    className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold"
                  >
                    + Tambah
                  </button>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-1 max-h-36 overflow-y-auto">
                {returnItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded-lg border">
                    <div>
                      <span className="font-bold block">{item.nama_produk}</span>
                      <span className="text-[10px] text-gray-400">
                        {item.qty} {item.satuan_display} | Kondisi: {item.kondisi}
                      </span>
                    </div>
                    <button
                      onClick={() => setReturnItems(returnItems.filter((_, i) => i !== idx))}
                      className="text-rose-600 p-1"
                    >
                      <IconTrash className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-3 border-t">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-2 border rounded-xl text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  if (returnItems.length === 0 || !alasan) {
                    toast.error('Isi alasan dan minimal 1 barang retur');
                    return;
                  }
                  createMutation.mutate({
                    pelanggan_id: pelangganId || null,
                    alasan,
                    items: returnItems,
                  });
                }}
                disabled={createMutation.isPending}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow"
              >
                Simpan Retur
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Process Return (Admin Partial Acceptance) */}
      {showProsesModal && selectedRetur && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-lg p-6 rounded-2xl shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold">Proses Retur {selectedRetur.nomor}</h3>
                <span className="text-xs text-gray-400">Verifikasi aktual fisik barang diterima</span>
              </div>
              <button onClick={() => setShowProsesModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl text-xs space-y-1">
              <p>
                <strong>Pelanggan:</strong> {selectedRetur.pelanggan_nama || 'Pelanggan Umum'}
              </p>
              <p>
                <strong>Alasan Retur:</strong> {selectedRetur.alasan}
              </p>
            </div>

            {/* Items List Inspection */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-gray-500 uppercase">Verifikasi Fisik & Qty Diterima</h4>
              {returDetail?.items?.map((item: any) => (
                <div
                  key={item.id}
                  className="p-3 bg-gray-50 dark:bg-gray-700/40 rounded-xl border space-y-2 text-xs"
                >
                  <div className="flex justify-between font-bold">
                    <span>{item.nama_produk}</span>
                    <span className="text-gray-400">Klaim: {item.qty} {item.satuan_display}</span>
                  </div>

                  {selectedRetur.status === 'pending' ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="text-[10px] text-gray-500 font-bold block">Qty Diterima Aktual</label>
                        <input
                          type="number"
                          defaultValue={item.qty_diterima || item.qty}
                          id={`qty_acc_${item.id}`}
                          className="w-full p-1.5 border rounded-lg bg-white dark:bg-gray-800 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 font-bold block">Kondisi</label>
                        <select
                          defaultValue={item.kondisi}
                          id={`kondisi_acc_${item.id}`}
                          className="w-full p-1.5 border rounded-lg bg-white dark:bg-gray-800 text-xs"
                        >
                          <option value="baik">Baik (Tambah Stok)</option>
                          <option value="rusak">Rusak (Tidak Tambah Stok)</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-emerald-600 font-bold">
                      Diterima: {item.qty_diterima} {item.satuan_display} | Kondisi: {item.kondisi}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {selectedRetur.status === 'pending' && (
              <div className="flex gap-2 pt-3 border-t">
                <button
                  onClick={() => prosesMutation.mutate({ status: 'ditolak' })}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold"
                >
                  Tolak Retur
                </button>
                <button
                  onClick={() => {
                    // Extract values from DOM inputs
                    const itemsPayload = returDetail?.items?.map((item: any) => {
                      const qtyEl = document.getElementById(`qty_acc_${item.id}`) as HTMLInputElement;
                      const kondEl = document.getElementById(`kondisi_acc_${item.id}`) as HTMLSelectElement;
                      return {
                        id: item.id,
                        produk_id: item.produk_id,
                        qty_diterima: qtyEl ? parseFloat(qtyEl.value) : parseFloat(item.qty),
                        kondisi: kondEl ? kondEl.value : item.kondisi,
                      };
                    });

                    prosesMutation.mutate({ status: 'diterima', items: itemsPayload });
                  }}
                  disabled={prosesMutation.isPending}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Terima & Update Stok
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
