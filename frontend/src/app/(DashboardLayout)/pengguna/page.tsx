'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { IconUserPlus, IconShieldCheck, IconUserCheck, IconKey } from '@tabler/icons-react';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';
import Pagination from '@/components/ui/pagination';

export default function PenggunaPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [users, setUsers] = useState([
    { id: 1, nama: 'Pak Darto', username: 'darto_owner', role: 'Pemilik Toko (Admin)', status: 'Aktif' },
    { id: 2, nama: 'Budi Santoso', username: 'budi_kasir', role: 'Kasir POS', status: 'Aktif' },
    { id: 3, nama: 'Siti Rahma', username: 'siti_gudang', role: 'Admin Stok & Retur', status: 'Aktif' },
  ]);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(users.length / ITEMS_PER_PAGE);
  const paginatedUsers = users.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <BreadcrumbComp title="Manajemen Pengguna & Akses" image="/images/icon/user.png" items={[{ to: '/', title: 'Home' }, { title: 'Pengguna' }]} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Manajemen Pengguna & Hak Akses</h1>
          <p className="text-sm text-slate-500">Kelola akun kasir, pemilik toko, dan perizinan fitur sistem</p>
        </div>
        <Button className="bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl" onClick={() => toast.info('Fitur Tambah Pengguna dalam mode demo')}>
          <IconUserPlus className="w-4 h-4 mr-2" /> Tambah Pengguna Baru
        </Button>
      </div>

      <Card className="p-6 border-slate-100 shadow-xs">
        <h3 className="font-bold text-slate-800 mb-4">Daftar Akun Pengguna Toko</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-600">
            <thead className="bg-slate-50 text-slate-700 font-semibold border-b">
              <tr>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">Username</th>
                <th className="py-3 px-4">Role / Peran</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {paginatedUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 font-bold text-slate-800">{u.nama}</td>
                  <td className="py-3 px-4 font-mono">{u.username}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-1 bg-sky-50 text-sky-700 font-semibold text-xs rounded-full">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 font-semibold text-xs rounded-full">
                      {u.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={users.length}
          itemsPerPage={10}
          onPageChange={(page) => setCurrentPage(page)}
        />
      </Card>
    </div>
  );
}
