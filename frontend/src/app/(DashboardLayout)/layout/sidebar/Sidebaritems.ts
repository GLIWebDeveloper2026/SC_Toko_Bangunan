import { uniqueId } from 'lodash';

export interface ChildItem {
  id?: number | string;
  name?: string;
  icon?: any;
  children?: ChildItem[];
  item?: any;
  url?: any;
  color?: string;
  disabled?: boolean;
  subtitle?: string;
  badge?: boolean;
  badgeType?: string;
  isPro?: boolean;
}

export interface MenuItem {
  heading?: string;
  name?: string;
  icon?: any;
  id?: number;
  to?: string;
  items?: MenuItem[];
  children?: ChildItem[];
  url?: any;
  disabled?: boolean;
  subtitle?: string;
  badgeType?: string;
  badge?: boolean;
  isPro?: boolean;
}

const SidebarContent: MenuItem[] = [
  {
    heading: 'Menu Utama',
    children: [
      {
        name: 'Dashboard',
        icon: 'solar:widget-2-linear',
        id: uniqueId(),
        url: '/',
      },
      {
        name: 'Kasir (POS)',
        icon: 'solar:shop-2-linear',
        id: uniqueId(),
        url: '/pos',
      },
    ],
  },
  {
    heading: 'Manajemen Toko',
    children: [
      {
        name: 'Data Produk & Stok',
        icon: 'solar:box-minimalistic-linear',
        id: uniqueId(),
        url: '/produk',
      },
      {
        name: 'Data Pelanggan',
        icon: 'solar:users-group-two-rounded-linear',
        id: uniqueId(),
        url: '/pelanggan',
      },
      {
        name: 'Pesanan Online',
        icon: 'solar:cart-large-minimalistic-linear',
        id: uniqueId(),
        url: '/pesanan-online',
      },
      {
        name: 'Retur Barang',
        icon: 'solar:restart-square-linear',
        id: uniqueId(),
        url: '/retur',
      },
    ],
  },
  {
    heading: 'Analistik & Laporan',
    children: [
      {
        name: 'Laporan Penjualan',
        icon: 'solar:chart-line-duotone',
        id: uniqueId(),
        url: '/laporan',
      },
      {
        name: 'Laporan Stok',
        icon: 'solar:box-bold-duotone',
        id: uniqueId(),
        url: '/laporan-stok',
      },
      {
        name: 'Laporan Keuangan',
        icon: 'solar:wallet-2-linear',
        id: uniqueId(),
        url: '/laporan-keuangan',
      },
    ],
  },
  {
    heading: 'Pengaturan',
    children: [
      {
        name: 'Pengaturan Toko',
        icon: 'solar:settings-minimalistic-linear',
        id: uniqueId(),
        url: '/pengaturan',
      },
      {
        name: 'Pengguna',
        icon: 'solar:user-rounded-linear',
        id: uniqueId(),
        url: '/pengguna',
      },
    ],
  },
];

export default SidebarContent;
