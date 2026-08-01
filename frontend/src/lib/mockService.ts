import produkData from '../data/produk.json';
import pelangganData from '../data/pelanggan.json';
import transaksiData from '../data/transaksi.json';
import pesananOnlineData from '../data/pesanan_online.json';
import returData from '../data/retur.json';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockService = {
  // Produk
  getProduk: async () => {
    await delay();
    return [...produkData];
  },
  getProdukById: async (id: string) => {
    await delay();
    return produkData.find((p) => p.id === id) || null;
  },

  // Pelanggan
  getPelanggan: async () => {
    await delay();
    return [...pelangganData];
  },
  getPelangganById: async (id: string) => {
    await delay();
    return pelangganData.find((p) => p.id === id) || null;
  },

  // Transaksi
  getTransaksi: async () => {
    await delay();
    return [...transaksiData];
  },
  createTransaksi: async (payload: any) => {
    await delay();
    return {
      id: `trx-${Date.now()}`,
      kode_transaksi: `TRX-${Math.floor(100000 + Math.random() * 900000)}`,
      total: payload.total || 0,
      metode_pembayaran: payload.metode_pembayaran || 'tunai',
      created_at: new Date().toISOString(),
    };
  },

  // Pesanan Online
  getPesananOnline: async () => {
    await delay();
    return [...pesananOnlineData];
  },

  // Retur
  getRetur: async () => {
    await delay();
    return [...returData];
  },
};
