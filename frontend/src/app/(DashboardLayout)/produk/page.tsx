'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Produk } from '@/types';
import { formatRupiah, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { IconPlus, IconSearch, IconEdit, IconTrash, IconX, IconBox, IconFilter, IconSparkles, IconTag, IconShoppingBag } from '@tabler/icons-react';

import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';
import Pagination from '@/components/ui/pagination';

export default function ProdukPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingProduk, setEditingProduk] = useState<Produk | null>(null);

  const BCrumb = [
    {
      to: '/',
      title: 'Home',
    },
    {
      title: 'Daftar Produk',
    },
  ];

  const [aiGenerating, setAiGenerating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Harap upload file gambar (.jpg, .png, .webp, .jpeg)!');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran gambar maksimal 5MB!');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, image_url: reader.result as string }));
      toast.success(`Foto ${file.name} (WEBP/Gambar) berhasil di-upload!`);
    };
    reader.readAsDataURL(file);
  };

  // Multi-Select State for Bulk Delete
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Form State
  const [formData, setFormData] = useState({
    nama: '',
    kategori: 'semen',
    satuan_beli: 'sak',
    stok: '0',
    harga_eceran: '0',
    harga_grosir: '0',
    harga_eceran_per_unit: '0',
    harga_grosir_per_unit: '0',
    min_qty_grosir: '',
    is_custom_mix: false,
    image_url: '',
    variasi: [] as any[],
  });

  const { data: produkListRaw = [], isLoading } = useQuery({
    queryKey: ['produk'],
    queryFn: async () => {
      const res = await api.get('/products');
      return res.data?.data || res.data || [];
    },
  });

  const produkList = (produkListRaw || []).filter((p: any) => {
    const matchesSearch = !search || p.nama.toLowerCase().includes(search.toLowerCase());
    const matchesKategori = !kategoriFilter || p.kategori.toLowerCase() === kategoriFilter.toLowerCase();
    return matchesSearch && matchesKategori;
  });

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(produkList.length / ITEMS_PER_PAGE);
  const paginatedProdukList = produkList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const saveMutation = useMutation({
    mutationFn: async (payload: any) => {
      if (editingProduk) {
        return await api.put(`/products/${editingProduk.id}`, payload);
      }
      return await api.post('/products', payload);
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
      return await api.delete(`/products/${id}`);
    },
    onSuccess: () => {
      toast.success('Produk berhasil dihapus');
      queryClient.invalidateQueries({ queryKey: ['produk'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal menghapus produk');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      return await api.delete('/products', { data: { ids } });
    },
    onSuccess: (_, ids) => {
      toast.success(`${ids.length} produk berhasil dihapus sekaligus`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['produk'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal menghapus produk terpilih');
    },
  });

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(produkList.map((p: any) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setEditingProduk(null);
    setFormData({
      nama: '',
      kategori: 'Cat Tembok',
      satuan_beli: 'kaleng',
      stok: '0',
      harga_eceran: '0',
      harga_grosir: '0',
      harga_eceran_per_unit: '0',
      harga_grosir_per_unit: '0',
      min_qty_grosir: '',
      is_custom_mix: false,
      image_url: '',
      variasi: [],
    });
  };

  const handleEditClick = (prod: any) => {
    setEditingProduk(prod);
    setFormData({
      nama: prod.nama,
      kategori: prod.kategori,
      satuan_beli: prod.satuan_beli,
      stok: prod.stok ? prod.stok.toString() : '0',
      harga_eceran: prod.harga_eceran ? prod.harga_eceran.toString() : '0',
      harga_grosir: prod.harga_grosir ? prod.harga_grosir.toString() : '0',
      harga_eceran_per_unit: prod.harga_eceran_per_unit ? prod.harga_eceran_per_unit.toString() : '0',
      harga_grosir_per_unit: prod.harga_grosir_per_unit ? prod.harga_grosir_per_unit.toString() : '0',
      min_qty_grosir: prod.min_qty_grosir ? prod.min_qty_grosir.toString() : '',
      is_custom_mix: prod.is_custom_mix || false,
      image_url: prod.image_url || '',
      variasi: prod.variasi || [],
    });
    setShowModal(true);
  };

  const handleEnhanceImageHD = async () => {
    if (!formData.image_url) {
      toast.error('Harap Upload Foto produk terlebih dahulu sebelum dibuat HD!');
      return;
    }
    setAiGenerating(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'enhance_product_image',
          productName: formData.nama,
          image: formData.image_url,
        }),
      });
      const data = await res.json();
      if (data.success && data.image_url) {
        setFormData((prev) => ({ ...prev, image_url: data.image_url }));
        toast.success('✨ Foto berhasil diperjelas ke kualitas 4K HD!');
      } else {
        toast.error(data.error || 'Gagal membuat foto lebih HD');
      }
    } catch (err: any) {
      toast.error('Gagal memproses AI HD Enhancement');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let computedStok = parseFloat(formData.stok);
    if (formData.is_custom_mix && formData.variasi && formData.variasi.length > 0) {
      computedStok = formData.variasi.reduce((sum, v) => sum + (parseFloat(v.stok_warna) || 0), 0);
    }

    const eceranVal = parseFloat(formData.harga_eceran || '0');
    const grosirVal = parseFloat(formData.harga_grosir || '0');
    const eceranPerUnit = computedStok > 0 ? (eceranVal / computedStok) : 0;
    const grosirPerUnit = computedStok > 0 ? (grosirVal / computedStok) : 0;

    const payload = {
      nama: formData.nama,
      kategori: formData.kategori,
      satuan_beli: formData.satuan_beli,
      satuan_jual: [formData.satuan_beli],
      konversi: { [formData.satuan_beli]: 1 },
      stok: computedStok,
      harga_eceran: eceranVal,
      harga_grosir: grosirVal,
      harga_eceran_per_unit: eceranPerUnit,
      harga_grosir_per_unit: grosirPerUnit,
      min_qty_grosir: formData.min_qty_grosir ? parseInt(formData.min_qty_grosir, 10) : null,
      is_custom_mix: formData.is_custom_mix,
      image_url: formData.image_url,
      variasi: formData.is_custom_mix ? formData.variasi : [],
    };

    saveMutation.mutate(payload);
  };

  return (
    <div className="space-y-6">
      <BreadcrumbComp title="Daftar Produk & Stok" image="/images/icon/product.png" items={BCrumb} />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Manajemen Data Produk & Stok</h1>
          <p className="text-xs text-gray-500">Kelola katalog barang, konversi satuan, dan harga eceran/grosir</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              onClick={() => {
                if (confirm(`Yakin ingin menghapus ${selectedIds.length} produk terpilih sekaligus?`)) {
                  bulkDeleteMutation.mutate(selectedIds);
                }
              }}
              disabled={bulkDeleteMutation.isPending}
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow"
            >
              <IconTrash className="w-4 h-4" />
              Hapus ({selectedIds.length}) Terpilih
            </button>
          )}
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

        <div className="relative shrink-0">
          <IconFilter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <select
            value={kategoriFilter}
            onChange={(e) => {
              setKategoriFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="appearance-none pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 cursor-pointer shadow-xs transition"
          >
            <option value="">Semua Kategori</option>
            <option value="Cat Tembok">Cat Tembok</option>
            <option value="Cat Kayu & Besi">Cat Kayu & Besi</option>
            <option value="Thinner & Pelarut">Thinner & Pelarut</option>
            <option value="Alat Cat">Alat Cat</option>
            <option value="Bahan Baku">Bahan Baku</option>
          </select>
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Produk Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 uppercase text-[11px]">
              <tr>
                <th className="p-4 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={produkList.length > 0 && selectedIds.length === produkList.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </th>
                <th className="p-4">Foto</th>
                <th className="p-4">Kode SKU</th>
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
                    <td className="p-4"><Skeleton className="h-4 w-4 bg-slate-200 dark:bg-slate-700 rounded" /></td>
                    <td className="p-4"><Skeleton className="h-10 w-10 bg-slate-200 dark:bg-slate-700 rounded-xl" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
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
                  <td colSpan={10} className="text-center py-8 text-gray-400">
                    Belum ada produk. Klik 'Tambah Produk Baru' untuk menginput.
                  </td>
                </tr>
              ) : (
                paginatedProdukList.map((prod: any) => {
                  const stokNum = parseFloat(prod.stok);
                  const isSelected = selectedIds.includes(prod.id);
                  return (
                    <tr key={prod.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700/30 ${isSelected ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''}`}>
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(prod.id)}
                          className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>
                      <td className="p-4">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-700 border overflow-hidden flex items-center justify-center shrink-0">
                          {prod.image_url ? (
                            <img src={prod.image_url} alt={prod.nama} className="w-full h-full object-cover" />
                          ) : (
                            <IconBox className="w-6 h-6 text-slate-400" />
                          )}
                        </div>
                      </td>
                      <td className="p-4 font-mono text-gray-500 font-bold">
                        {prod.kode_sku}
                      </td>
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
                          className={`font-bold ${stokNum <= 50 && !prod.is_custom_mix ? 'text-rose-600' : 'text-gray-900 dark:text-white'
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
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={produkList.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900/95 dark:bg-slate-800/95 text-white backdrop-blur-md px-6 py-3.5 rounded-2xl shadow-2xl z-40 flex items-center gap-6 border border-slate-700/80 animate-in fade-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] font-bold">
              {selectedIds.length}
            </span>
            <span>Produk Terpilih</span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedIds(produkList.map((p: any) => p.id))}
              className="text-xs text-slate-300 hover:text-white font-medium hover:underline"
            >
              Pilih Semua ({produkList.length})
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="text-xs text-slate-400 hover:text-slate-200 font-medium hover:underline"
            >
              Batal Pilihan
            </button>
            <button
              onClick={() => {
                if (confirm(`Yakin ingin menghapus ${selectedIds.length} produk terpilih sekaligus?`)) {
                  bulkDeleteMutation.mutate(selectedIds);
                }
              }}
              disabled={bulkDeleteMutation.isPending}
              className="ml-2 flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-md disabled:opacity-50"
            >
              <IconTrash className="w-4 h-4" />
              {bulkDeleteMutation.isPending ? 'Menghapus...' : `Hapus ${selectedIds.length} Produk`}
            </button>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Produk */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 my-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-100 dark:border-blue-800/50">
                  <IconEdit className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {editingProduk ? 'Edit Produk' : 'Tambah Produk Baru'}
                  </h3>
                  <p className="text-xs text-slate-400">Perbarui informasi dan detail produk material</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-300 flex items-center justify-center transition"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body - 2 Column Layout */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 max-h-[80vh] overflow-y-auto">
              {/* Left Column - Forms (7 Cols) */}
              <div className="lg:col-span-7 space-y-6">
                {/* 1. Foto Produk */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white tracking-wide flex items-center gap-2">
                    <span className="text-slate-400">1.</span> Foto Produk
                  </h4>
                  <p className="text-[11px] text-slate-400 -mt-1">
                    Upload foto produk atau gunakan AI untuk hasil studio HD
                  </p>

                  <div className="flex items-center gap-3">
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleFileUpload(file);
                      }}
                      className={`flex-1 cursor-pointer p-4 border-2 border-dashed rounded-2xl transition flex flex-col items-center justify-center text-center group ${isDragging
                          ? 'bg-blue-50 dark:bg-blue-900/40 border-blue-500 ring-4 ring-blue-500/20 scale-[1.02]'
                          : 'bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-1 group-hover:scale-110 transition">
                        <IconBox className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {isDragging ? 'Lepaskan Gambar di Sini' : 'Upload / Drag & Drop Foto'}
                      </span>
                      <span className="text-[10px] text-slate-400">JPG, PNG, WEBP • Max 5MB</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(file);
                        }}
                      />
                    </label>

                    <div className="text-[10px] font-bold text-slate-300 dark:text-slate-600 px-1">atau</div>

                    <button
                      type="button"
                      onClick={handleEnhanceImageHD}
                      disabled={aiGenerating}
                      className={`flex-1 p-4 rounded-2xl transition flex flex-col items-center justify-center text-center group ${formData.image_url
                          ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/25 border border-purple-500 hover:scale-[1.02]'
                          : 'bg-purple-50/60 dark:bg-purple-950/20 hover:bg-purple-100/70 border border-purple-200 dark:border-purple-800/40 opacity-70'
                        }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-1 transition group-hover:scale-110 ${formData.image_url
                          ? 'bg-white/20 text-white'
                          : 'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400'
                        }`}>
                        <IconSparkles className="w-5 h-5" />
                      </div>
                      <span className={`text-xs font-bold flex items-center gap-1 ${formData.image_url ? 'text-white' : 'text-purple-700 dark:text-purple-300'
                        }`}>
                        {aiGenerating ? '⏳ Processing HD...' : '✨ AI Studio HD'}
                      </span>
                      <span className={`text-[10px] ${formData.image_url ? 'text-purple-100' : 'text-purple-400'}`}>
                        {formData.image_url ? 'Klik untuk Upscale 4K HD' : 'Upload Foto Terlebih Dahulu'}
                      </span>
                    </button>
                  </div>
                </div>

                <hr className="border-slate-100 dark:border-slate-800" />

                {/* 2. Informasi Produk */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white tracking-wide flex items-center gap-2">
                    <span className="text-slate-400">2.</span> Informasi Produk
                  </h4>

                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Nama Produk
                    </label>
                    <div className="relative">
                      <IconTag className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={formData.nama}
                        onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                        placeholder="Semen Tiga Roda 50kg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Kategori
                      </label>
                      <div className="relative">
                        <IconTag className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <select
                          value={formData.kategori}
                          onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                        >
                          <option value="Cat Tembok">Cat Tembok</option>
                          <option value="Cat Kayu & Besi">Cat Kayu & Besi</option>
                          <option value="Thinner & Pelarut">Thinner & Pelarut</option>
                          <option value="Alat Cat">Alat Cat</option>
                          <option value="Bahan Baku">Bahan Baku</option>
                          <option value="Semen">Semen</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Satuan Beli
                      </label>
                      <div className="relative">
                        <IconShoppingBag className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <select
                          value={formData.satuan_beli}
                          onChange={(e) => setFormData({ ...formData, satuan_beli: e.target.value })}
                          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                        >
                          <option value="kaleng">kaleng</option>
                          <option value="botol">botol</option>
                          <option value="pcs">pcs</option>
                          <option value="sak">sak</option>
                          <option value="kg">kg</option>
                          <option value="liter">liter</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Harga Eceran Per Unit (Rp)
                      </label>
                      <input
                        type="text"
                        disabled
                        value={
                          (() => {
                            const curStok = formData.is_custom_mix && formData.variasi && formData.variasi.length > 0
                              ? formData.variasi.reduce((sum, v) => sum + (parseFloat(v.stok_warna) || 0), 0)
                              : parseFloat(formData.stok || '0');
                            return curStok > 0 ? (parseFloat(formData.harga_eceran || '0') / curStok).toFixed(2) : '0.00';
                          })()
                        }
                        className="w-full px-4 py-2.5 bg-slate-100 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-500 cursor-not-allowed outline-none"
                        placeholder="Auto"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Harga Grosir Per Unit (Rp)
                      </label>
                      <input
                        type="text"
                        disabled
                        value={
                          (() => {
                            const curStok = formData.is_custom_mix && formData.variasi && formData.variasi.length > 0
                              ? formData.variasi.reduce((sum, v) => sum + (parseFloat(v.stok_warna) || 0), 0)
                              : parseFloat(formData.stok || '0');
                            return curStok > 0 ? (parseFloat(formData.harga_grosir || '0') / curStok).toFixed(2) : '0.00';
                          })()
                        }
                        className="w-full px-4 py-2.5 bg-slate-100 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-500 cursor-not-allowed outline-none"
                        placeholder="Auto"
                      />
                    </div>
                  </div>

                  <hr className="border-slate-100 dark:border-slate-800" />

                  {/* 3. Stok & Harga */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white tracking-wide flex items-center gap-2">
                      <span className="text-slate-400">3.</span> Stok & Harga
                    </h4>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                          Stok Utama
                        </label>
                        <div className="relative">
                          <IconBox className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                          <input
                            type="number"
                            step="0.01"
                            disabled={formData.is_custom_mix}
                            value={
                              formData.is_custom_mix
                                ? formData.variasi.reduce((sum, v) => sum + (parseFloat(v.stok_warna) || 0), 0)
                                : formData.stok
                            }
                            onChange={(e) => setFormData({ ...formData, stok: e.target.value })}
                            className={`w-full pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold outline-none ${formData.is_custom_mix ? 'bg-slate-100 dark:bg-slate-900 text-slate-500 cursor-not-allowed' : 'bg-slate-50 dark:bg-slate-800'
                              }`}
                          />
                        </div>
                        {formData.is_custom_mix && (
                          <span className="text-[9px] text-blue-600 font-semibold mt-1 block">
                            Terkunci: Hasil jumlah variasi
                          </span>
                        )}
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                          Harga Eceran (Rp)
                        </label>
                        <div className="relative">
                          <IconShoppingBag className="w-4 h-4 text-blue-500 absolute left-3 top-3" />
                          <input
                            type="number"
                            value={formData.harga_eceran}
                            onChange={(e) => setFormData({ ...formData, harga_eceran: e.target.value })}
                            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                          Harga Grosir (Rp)
                        </label>
                        <div className="relative">
                          <IconShoppingBag className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />
                          <input
                            type="number"
                            value={formData.harga_grosir}
                            onChange={(e) => setFormData({ ...formData, harga_grosir: e.target.value })}
                            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-emerald-600 outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        Min Qty Tier Grosir (Opsional)
                      </label>
                      <div className="relative">
                        <IconBox className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                        <input
                          type="number"
                          value={formData.min_qty_grosir}
                          onChange={(e) => setFormData({ ...formData, min_qty_grosir: e.target.value })}
                          className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none"
                          placeholder="10"
                        />
                      </div>
                    </div>
                  </div>

                  <hr className="border-slate-100 dark:border-slate-800" />

                  {/* 4. Opsi Tambahan */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white tracking-wide flex items-center gap-2">
                      <span className="text-slate-400">4.</span> Opsi Tambahan
                    </h4>
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                      <input
                        type="checkbox"
                        id="is_custom_mix"
                        checked={formData.is_custom_mix}
                        onChange={(e) => setFormData({ ...formData, is_custom_mix: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded mt-0.5"
                      />
                      <div>
                        <label htmlFor="is_custom_mix" className="text-xs font-bold text-slate-800 dark:text-slate-200 block cursor-pointer">
                          Produk ini memiliki Variasi / Custom
                        </label>
                        <p className="text-[10px] text-slate-400">Centang jika produk memiliki variasi (seperti warna cat, ukuran, dll)</p>
                      </div>
                    </div>

                    {formData.is_custom_mix && (
                      <div className="p-4 bg-slate-50/50 dark:bg-slate-850/20 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Daftar Variasi Produk</span>
                          <button
                            type="button"
                            onClick={() => {
                              const newVar = {
                                id: `var-${Date.now()}`,
                                nama_warna: '',
                                kode_hex: '#000000',
                                harga_tambahan: 0,
                                stok_warna: 0,
                              };
                              setFormData((prev) => ({ ...prev, variasi: [...prev.variasi, newVar] }));
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg transition"
                          >
                            + Tambah Variasi
                          </button>
                        </div>

                        {formData.variasi.length === 0 ? (
                          <p className="text-[11px] text-slate-400 text-center py-2">Belum ada variasi. Klik tambah di atas.</p>
                        ) : (
                          <div className="space-y-2">
                            <div className="grid grid-cols-12 gap-2 px-2 text-[10px] font-bold text-slate-450 dark:text-slate-500 uppercase tracking-wider">
                              <span className="col-span-7">Nama Variasi</span>
                              <span className="col-span-3 text-center">Stok</span>
                              <span className="col-span-2"></span>
                            </div>
                            {formData.variasi.map((v, index) => (
                              <div key={v.id} className="grid grid-cols-12 gap-2 items-center bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                                <div className="col-span-7">
                                  <input
                                    type="text"
                                    placeholder="Nama Variasi (contoh: Putih Salju)"
                                    required
                                    value={v.nama_warna}
                                    onChange={(e) => {
                                      const updated = [...formData.variasi];
                                      updated[index].nama_warna = e.target.value;
                                      setFormData((prev) => ({ ...prev, variasi: updated }));
                                    }}
                                    className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                                  />
                                </div>
                                <div className="col-span-3">
                                  <input
                                    type="number"
                                    placeholder="Stok"
                                    required
                                    value={v.stok_warna}
                                    onChange={(e) => {
                                      const updated = [...formData.variasi];
                                      updated[index].stok_warna = parseFloat(e.target.value || '0');
                                      setFormData((prev) => ({ ...prev, variasi: updated }));
                                    }}
                                    className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold outline-none text-center"
                                  />
                                </div>
                                <div className="col-span-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = formData.variasi.filter((item) => item.id !== v.id);
                                      setFormData((prev) => ({ ...prev, variasi: updated }));
                                    }}
                                    className="text-rose-600 hover:text-rose-700 text-xs font-bold px-2 py-1"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column - Live Preview & Summary Panel (5 Cols) */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-slate-50/70 dark:bg-slate-800/50 p-5 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-5">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white tracking-wide">
                    Preview Produk
                  </h4>

                  {/* Big Image Preview Box */}
                  <div className="w-full aspect-square bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden flex items-center justify-center relative p-4 shadow-sm">
                    {formData.image_url ? (
                      <img
                        src={formData.image_url}
                        alt="Preview"
                        className="w-full h-full object-contain drop-shadow-md transition-transform duration-300 hover:scale-105"
                      />
                    ) : (
                      <div className="text-center space-y-2 text-slate-300 dark:text-slate-600">
                        <IconBox className="w-16 h-16 mx-auto stroke-1" />
                        <p className="text-xs font-medium">Belum ada foto terpasang</p>
                      </div>
                    )}
                  </div>

                  {/* Info Notice Box */}
                  <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 rounded-2xl flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                      ℹ️
                    </div>
                    <div className="text-[11px] text-blue-900 dark:text-blue-200">
                      <strong className="block font-bold mb-0.5">Pastikan foto produk jelas</strong>
                      Gunakan foto dengan pencahayaan baik dan latar belakang bersih untuk hasil terbaik.
                    </div>
                  </div>

                  {/* Summary List Table */}
                  <div className="space-y-2.5 pt-2">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                      Ringkasan Informasi
                    </h5>
                    <div className="divide-y divide-slate-200/60 dark:divide-slate-700/60 text-xs">
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconTag className="w-3.5 h-3.5" /> Nama Produk</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-right truncate">{formData.nama || '-'}</span>
                      </div>
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconTag className="w-3.5 h-3.5" /> Kategori</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200 capitalize">{formData.kategori || '-'}</span>
                      </div>
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconShoppingBag className="w-3.5 h-3.5" /> Satuan Beli</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{formData.satuan_beli || '-'}</span>
                      </div>
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconBox className="w-3.5 h-3.5" /> Stok Utama</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {formData.is_custom_mix
                            ? formData.variasi.reduce((sum, v) => sum + (parseFloat(v.stok_warna) || 0), 0)
                            : formData.stok}
                        </span>
                      </div>
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconShoppingBag className="w-3.5 h-3.5" /> Harga Eceran</span>
                        <span className="font-bold text-blue-600 dark:text-blue-400">{formatRupiah(parseFloat(formData.harga_eceran || '0'))}</span>
                      </div>
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconShoppingBag className="w-3.5 h-3.5" /> Harga Grosir</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatRupiah(parseFloat(formData.harga_grosir || '0'))}</span>
                      </div>
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconShoppingBag className="w-3.5 h-3.5" /> Eceran / Unit</span>
                        <span className="font-bold text-blue-500">{formatRupiah(parseFloat(formData.harga_eceran_per_unit || '0'))}</span>
                      </div>
                      <div className="py-2 flex justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1.5"><IconShoppingBag className="w-3.5 h-3.5" /> Grosir / Unit</span>
                        <span className="font-bold text-emerald-500">{formatRupiah(parseFloat(formData.harga_grosir_per_unit || '0'))}</span>
                      </div>
                      {formData.min_qty_grosir && (
                        <div className="py-2 flex justify-between gap-2">
                          <span className="text-slate-400 flex items-center gap-1.5"><IconBox className="w-3.5 h-3.5" /> Min. Qty Grosir</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{formData.min_qty_grosir}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions Footer */}
              <div className="lg:col-span-12 flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <IconX className="w-4 h-4" /> Batal
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition flex items-center gap-2 disabled:opacity-50"
                >
                  <IconPlus className="w-4 h-4" /> {editingProduk ? 'Simpan Perubahan' : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
