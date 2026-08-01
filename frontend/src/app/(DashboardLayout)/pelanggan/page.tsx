'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Pelanggan } from '@/types';
import { formatRupiah } from '@/lib/utils';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { IconPlus, IconSearch, IconEdit, IconX, IconUser, IconReceipt, IconEye, IconTrash } from '@tabler/icons-react';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';
import Pagination from '@/components/ui/pagination';

export default function PelangganPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPelanggan, setSelectedPelanggan] = useState<Pelanggan | null>(null);
  const [editingPelanggan, setEditingPelanggan] = useState<Pelanggan | null>(null);

  const [formData, setFormData] = useState({
    nama: '',
    telepon: '',
    alamat: '',
    tipe: 'umum' as 'umum' | 'langganan',
    harga_khusus: '' as '' | 'grosir' | 'eceran',
    kredit_limit: '',
  });

  const { data: pelangganListRaw = [], isLoading } = useQuery({
    queryKey: ['pelanggan'],
    queryFn: async () => {
      try {
        const res = await api.get('/customers');
        return res.data?.data || res.data || [];
      } catch (e) {
        return await mockService.getPelanggan();
      }
    },
  });

  const pelangganList = (pelangganListRaw || []).filter((p: any) =>
    !search || p.nama.toLowerCase().includes(search.toLowerCase()) || p.telepon.includes(search)
  );

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(pelangganList.length / ITEMS_PER_PAGE);
  const paginatedPelangganList = pelangganList.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Detailed query for selected customer
  const { data: customerDetail } = useQuery({
    queryKey: ['pelangganDetail', selectedPelanggan?.id],
    queryFn: async () => {
      if (!selectedPelanggan) return null;
      const res = await api.get(`/api/pelanggan/${selectedPelanggan.id}`);
      return res.data;
    },
    enabled: !!selectedPelanggan && showDetailModal,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: any) => {
      if (editingPelanggan) {
        return await api.put(`/customers/${editingPelanggan.id}`, payload);
      }
      return await api.post('/customers', payload);
    },
    onSuccess: () => {
      toast.success(editingPelanggan ? 'Pelanggan diperbarui' : 'Pelanggan berhasil ditambahkan');
      queryClient.invalidateQueries({ queryKey: ['pelanggan'] });
      setShowModal(false);
      resetForm();
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal menyimpan pelanggan');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await api.delete(`/customers/${id}`);
    },
    onSuccess: () => {
      toast.success('Pelanggan berhasil dihapus');
      queryClient.invalidateQueries({ queryKey: ['pelanggan'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Gagal menghapus pelanggan');
    },
  });

  const resetForm = () => {
    setEditingPelanggan(null);
    setFormData({
      nama: '',
      telepon: '',
      alamat: '',
      tipe: 'umum',
      harga_khusus: '',
      kredit_limit: '',
    });
  };

  const handleEditClick = (cust: Pelanggan) => {
    setEditingPelanggan(cust);
    setFormData({
      nama: cust.nama,
      telepon: cust.telepon || '',
      alamat: cust.alamat || '',
      tipe: cust.tipe,
      harga_khusus: cust.harga_khusus || '',
      kredit_limit: cust.kredit_limit || '',
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      nama: formData.nama,
      telepon: formData.telepon,
      alamat: formData.alamat,
      tipe: formData.tipe,
      harga_khusus: formData.harga_khusus || null,
      kredit_limit: formData.kredit_limit ? parseFloat(formData.kredit_limit) : null,
    };
    saveMutation.mutate(payload);
  };

  return (
    <div className="space-y-6">
      <BreadcrumbComp title="Manajemen Pelanggan" image="/images/icon/user.png" items={[{ to: '/', title: 'Home' }, { title: 'Pelanggan' }]} />
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Data Pelanggan & Piutang</h1>
          <p className="text-xs text-gray-500">Kelola informasi pelanggan umum, langganan Pak Wowo, dan kredit limit</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow"
        >
          <IconPlus className="w-4 h-4" />
          Tambah Pelanggan Baru
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
        <div className="relative">
          <IconSearch className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Cari nama pelanggan atau nomor telepon..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-700 rounded-xl text-xs border-none outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-200 uppercase text-[11px]">
              <tr>
                <th className="p-4">Nama Pelanggan</th>
                <th className="p-4">Telepon / Alamat</th>
                <th className="p-4">Tipe</th>
                <th className="p-4">Harga Khusus</th>
                <th className="p-4">Kredit Limit</th>
                <th className="p-4">Saldo Hutang</th>
                <th className="p-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="p-4"><Skeleton className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-40 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-16 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4"><Skeleton className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                    <td className="p-4 text-center"><Skeleton className="h-6 w-12 mx-auto bg-slate-200 dark:bg-slate-700 rounded-md" /></td>
                  </tr>
                ))
              ) : pelangganList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-400">
                    Belum ada data pelanggan.
                  </td>
                </tr>
              ) : (
                paginatedPelangganList.map((cust: any) => {
                  const hutangNum = parseFloat(cust.saldo_hutang || '0');
                  return (
                    <tr key={cust.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="p-4 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <IconUser className="w-4 h-4 text-blue-600" />
                        {cust.nama}
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-gray-800 dark:text-gray-200 block">{cust.telepon || '-'}</span>
                        <span className="text-[10px] text-gray-400">{cust.alamat || '-'}</span>
                      </td>
                      <td className="p-4 uppercase">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            cust.tipe === 'langganan' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {cust.tipe}
                        </span>
                      </td>
                      <td className="p-4">
                        {cust.harga_khusus === 'grosir' ? (
                          <span className="bg-emerald-100 text-emerald-800 font-extrabold px-2 py-0.5 rounded text-[10px]">
                            ★ Grosir
                          </span>
                        ) : (
                          <span className="text-gray-400">Normal</span>
                        )}
                      </td>
                      <td className="p-4 text-gray-600 font-medium">
                        {cust.kredit_limit ? formatRupiah(cust.kredit_limit) : 'Tidak ada'}
                      </td>
                      <td className="p-4">
                        <span className={`font-bold ${hutangNum > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                          {formatRupiah(hutangNum)}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedPelanggan(cust);
                              setShowDetailModal(true);
                            }}
                            className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg"
                            title="Riwayat Transaksi"
                          >
                            <IconEye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditClick(cust)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="Edit Pelanggan"
                          >
                            <IconEdit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Yakin ingin menghapus pelanggan ${cust.nama}?`)) {
                                deleteMutation.mutate(cust.id);
                              }
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                            title="Hapus Pelanggan"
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
          totalItems={pelangganList.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </div>

      {/* Modal Form Pelanggan */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-md p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold">{editingPelanggan ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}</h3>
              <button onClick={() => setShowModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={formData.nama}
                  onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                  className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  placeholder="Misal: Pak Wowo (Kontraktor)"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Telepon</label>
                  <input
                    type="text"
                    value={formData.telepon}
                    onChange={(e) => setFormData({ ...formData, telepon: e.target.value })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                    placeholder="08123456789"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Tipe Pelanggan</label>
                  <select
                    value={formData.tipe}
                    onChange={(e) => setFormData({ ...formData, tipe: e.target.value as any })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  >
                    <option value="umum">Umum</option>
                    <option value="langganan">Langganan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Alamat</label>
                <textarea
                  value={formData.alamat}
                  onChange={(e) => setFormData({ ...formData, alamat: e.target.value })}
                  className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none h-16"
                  placeholder="Alamat lengkap proyek / rumah..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Harga Khusus</label>
                  <select
                    value={formData.harga_khusus}
                    onChange={(e) => setFormData({ ...formData, harga_khusus: e.target.value as any })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                  >
                    <option value="">Ikut Aturan Normal</option>
                    <option value="grosir">Selalu Grosir (Semua Barang)</option>
                    <option value="eceran">Selalu Eceran</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                    Kredit Limit (Rp)
                  </label>
                  <input
                    type="number"
                    value={formData.kredit_limit}
                    onChange={(e) => setFormData({ ...formData, kredit_limit: e.target.value })}
                    className="w-full p-2 bg-gray-50 dark:bg-gray-700 border rounded-xl text-xs outline-none"
                    placeholder="Kosongkan jika tdk boleh bon"
                  />
                </div>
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
                  Simpan Pelanggan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail & Riwayat Transaksi */}
      {showDetailModal && selectedPelanggan && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-2xl p-6 rounded-2xl shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-bold">{selectedPelanggan.nama}</h3>
                <span className="text-xs text-gray-400">Detail & Riwayat Belanja Pelanggan</span>
              </div>
              <button onClick={() => setShowDetailModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl text-xs">
              <div>
                <span className="text-gray-400 block text-[10px]">Tipe & Harga</span>
                <span className="font-bold uppercase">{selectedPelanggan.tipe}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px]">Kredit Limit</span>
                <span className="font-bold">
                  {selectedPelanggan.kredit_limit ? formatRupiah(selectedPelanggan.kredit_limit) : 'Batas 0'}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px]">Saldo Hutang Saat Ini</span>
                <span className="font-bold text-amber-600">{formatRupiah(selectedPelanggan.saldo_hutang)}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              <h4 className="text-xs font-bold text-gray-500 uppercase">Riwayat Transaksi Terakhir</h4>
              {!customerDetail?.riwayat_transaksi || customerDetail.riwayat_transaksi.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">Belum ada transaksi recorded.</p>
              ) : (
                customerDetail.riwayat_transaksi.map((t: any) => (
                  <div
                    key={t.id}
                    className="p-3 bg-white dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600 flex justify-between items-center text-xs"
                  >
                    <div>
                      <span className="font-bold text-blue-600 block">{t.nomor}</span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(t.created_at).toLocaleDateString('id-ID')} ({t.tipe})
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-gray-900 dark:text-white block">{formatRupiah(t.total)}</span>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          t.status === 'lunas' ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
