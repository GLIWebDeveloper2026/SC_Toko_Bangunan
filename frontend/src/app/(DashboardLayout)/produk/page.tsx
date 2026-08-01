'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { mockService } from '@/lib/mockService';
import { Produk } from '@/types';
import { formatRupiah, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { IconPlus, IconSearch, IconEdit, IconTrash, IconX, IconBox, IconFilter } from '@tabler/icons-react';

export default function ProdukPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduk, setEditingProduk] = useState<Produk | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    nama: '',
    kategori: 'semen',
    satuan_beli: 'sak',
    satuan_jual: 'sak, kg',
    stok: '0',
    harga_eceran: '0',
    harga_grosir: '0',
    min_qty_grosir: '',
    is_custom_mix: false,
  });

  const { data: produkListRaw = [], isLoading } = useQuery({
    queryKey: ['produk'],
    queryFn: async () => mockService.getProduk(),
  });

  const produkList = (produkListRaw || []).filter((p: any) => {
    const matchesSearch = !search || p.nama.toLowerCase().includes(search.toLowerCase());
    const matchesKategori = !kategoriFilter || p.kategori.toLowerCase() === kategoriFilter.toLowerCase();
    return matchesSearch && matchesKategori;
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: any) => {
      if (editingProduk) {
        return await api.put(`/api/produk/${editingProduk.id}`, payload);
      }
      return await api.post('/api/produk', payload);
    },
    onSuccess: () => {
      toast.success(editingProduk ? 'Produk diperbarui' : 'Produk berhasil ditambahkan');
      queryClient.invalidateQueries({ queryKey: ['produk'] });
      setShowModal(false);
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal menyimpan produk');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/api/produk/${id}`);
    },
    onSuccess: () => {
      toast.success('Produk berhasil dihapus');
      queryClient.invalidateQueries({ queryKey: ['produk'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal menghapus produk');
    },
  });

  const resetForm = () => {
    setEditingProduk(null);
    setFormData({
      nama: '',
      kategori: 'semen',
      satuan_beli: 'sak',
      satuan_jual: 'sak, kg',
      stok: '0',
      harga_eceran: '0',
      harga_grosir: '0',
      min_qty_grosir: '',
      is_custom_mix: false,
    });
  };

  const handleEditClick = (prod: Produk) => {
    setEditingProduk(prod);
    setFormData({
      nama: prod.nama,
      kategori: prod.kategori,
      satuan_beli: prod.satuan_beli,
      satuan_jual: prod.satuan_jual ? prod.satuan_jual.join(', ') : 'unit',
      stok: prod.stok,
      harga_eceran: prod.harga_eceran,
      harga_grosir: prod.harga_grosir,
      min_qty_grosir: prod.min_qty_grosir ? prod.min_qty_grosir.toString() : '',
      is_custom_mix: prod.is_custom_mix,
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const satuanJualArray = formData.satuan_jual.split(',').map((s) => s.trim()).filter(Boolean);

    const payload = {
      nama: formData.nama,
      kategori: formData.kategori,
      satuan_beli: formData.satuan_beli,
      satuan_jual: satuanJualArray,
      konversi: { [satuanJualArray[0] || 'unit']: 1 },
      stok: parseFloat(formData.stok),
      harga_eceran: parseFloat(formData.harga_eceran),
      harga_grosir: parseFloat(formData.harga_grosir),
      min_qty_grosir: formData.min_qty_grosir ? parseInt(formData.min_qty_grosir, 10) : null,
      is_custom_mix: formData.is_custom_mix,
    };

    saveMutation.mutate(payload);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Manajemen Data Produk & Stok</h1>
          <p className="text-xs text-gray-500">Kelola katalog barang, konversi satuan, dan harga eceran/grosir</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow"
        >
          <IconPlus className="w-4 h-4" />
          Tambah Produk Baru
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <IconSearch className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari produk berdasarkan nama..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-700 rounded-xl text-xs border-none outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={kategoriFilter}
          onChange={(e) => setKategoriFilter(e.target.value)}
          className="p-2 bg-gray-50 dark:bg-gray-700 rounded-xl text-xs border-none outline-none font-medium text-gray-700 dark:text-gray-200"
        >
          <option value="">Semua Kategori</option>
          <option value="semen">Semen</option>
          <option value="cat">Cat</option>
          <option value="paku">Paku</option>
          <option value="pasir">Pasir</option>
          <option value="kabel">Kabel</option>
        </select>
      </div>

      {/* Produk Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 uppercase text-[11px]">
              <tr>
                <th className="p-4">Nama Produk</th>
                <th className="p-4">Kategori</th>
                <th className="p-4">Satuan Beli / Jual</th>
                <th className="p-4">Stok Tersedia</th>
                <th className="p-4">Harga Eceran</th>
                <th className="p-4">Harga Grosir</th>
                <th className="p-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="p-4"><Skeleton className="h-4 w-36 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-28 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4 text-center"><Skeleton className="h-6 w-14 mx-auto bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                  </tr>
                ))
              ) : produkList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-400">
                    Belum ada produk. Klik 'Tambah Produk Baru' untuk menginput.
                  </td>
                </tr>
              ) : (
                produkList.map((prod: Produk) => {
                  const stokNum = parseFloat(prod.stok);
                  return (
                    <tr key={prod.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="p-4 font-bold text-gray-900 dark:text-white">
                        {prod.nama}
                        {prod.is_custom_mix && (
                          <span className="ml-2 text-[10px] bg-purple-100 text-purple-800 font-extrabold px-1.5 py-0.5 rounded">
                            Cat Custom Mix
                          </span>
                        )}
                      </td>
                      <td className="p-4 uppercase">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-bold">
                          {prod.kategori}
                        </span>
                      </td>
                      <td className="p-4 text-gray-500">
                        Beli: {prod.satuan_beli} | Jual: {prod.satuan_jual?.join(', ')}
                      </td>
                      <td className="p-4">
                        <span
                          className={`font-bold ${
                            stokNum <= 50 && !prod.is_custom_mix ? 'text-rose-600' : 'text-gray-900 dark:text-white'
                          }`}
                        >
                          {prod.is_custom_mix ? 'Ditentukan Bahan' : `${formatNumber(stokNum)} ${prod.satuan_jual?.[0] || ''}`}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-gray-900 dark:text-white">{formatRupiah(prod.harga_eceran)}</td>
                      <td className="p-4 font-bold text-emerald-600">{formatRupiah(prod.harga_grosir)}</td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleEditClick(prod)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                          >
                            <IconEdit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Hapus produk '${prod.nama}'?`)) {
                                deleteMutation.mutate(prod.id);
                              }
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit Produk */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-lg p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold">{editingProduk ? 'Edit Produk' : 'Tambah Produk Baru'}</h3>
              <button onClick={() => setShowModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Nama Produk</label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  placeholder="Misal: Semen Gresik 40kg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Kategori</label>
                  <input
                    type="text"
                    required
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                    placeholder="semen, cat, paku..."
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Satuan Beli</label>
                  <input
                    type="text"
                    required
                    value={formData.satuan_beli}
                    onChange={(e) => setFormData({ ...formData, satuan_beli: e.target.value })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                    placeholder="dus, sak, kaleng"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Satuan Jual (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  required
                  value={formData.satuan_jual}
                  onChange={(e) => setFormData({ ...formData, satuan_jual: e.target.value })}
                  className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  placeholder="sak, kg, gram"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Stok Awal</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.stok}
                    onChange={(e) => setFormData({ ...formData, stok: e.target.value })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Harga Eceran</label>
                  <input
                    type="number"
                    value={formData.harga_eceran}
                    onChange={(e) => setFormData({ ...formData, harga_eceran: e.target.value })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Harga Grosir</label>
                  <input
                    type="number"
                    value={formData.harga_grosir}
                    onChange={(e) => setFormData({ ...formData, harga_grosir: e.target.value })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Min Qty Tier Grosir (Opsional)
                </label>
                <input
                  type="number"
                  value={formData.min_qty_grosir}
                  onChange={(e) => setFormData({ ...formData, min_qty_grosir: e.target.value })}
                  className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  placeholder="Misal: 10"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_custom_mix"
                  checked={formData.is_custom_mix}
                  onChange={(e) => setFormData({ ...formData, is_custom_mix: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <label htmlFor="is_custom_mix" className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  Produk ini adalah Cat Oplosan (Custom Mix)
                </label>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2 border rounded-xl text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
