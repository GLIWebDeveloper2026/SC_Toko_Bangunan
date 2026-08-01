import { create } from 'zustand';
import { Produk, Pelanggan, CartItem } from '@/types';

interface POSState {
  cart: CartItem[];
  selectedCustomer: Pelanggan | null;
  diskon: number;
  bayar: number;
  catatan: string;
  kasirNama: string;

  // Actions
  addToCart: (produk: Produk, mixDetail?: any) => void;
  updateItemQty: (produkId: string, qty: number) => void;
  updateItemUnit: (produkId: string, satuan: string) => void;
  removeItem: (produkId: string) => void;
  setSelectedCustomer: (customer: Pelanggan | null) => void;
  setDiskon: (diskon: number) => void;
  setBayar: (bayar: number) => void;
  setCatatan: (catatan: string) => void;
  setKasirNama: (nama: string) => void;
  clearCart: () => void;

  // Dynamic getters
  getSubtotal: () => number;
  getTotal: () => number;
  getKembalian: () => number;
}

// Calculate active price based on item state, quantity, and selected customer
function calculateActivePrice(
  item: {
    qty: number;
    harga_eceran: number;
    harga_grosir: number;
    min_qty_grosir?: number | null;
  },
  customer: Pelanggan | null
): { hargaSatuan: number; isGrosir: boolean } {
  let isGrosir = false;

  // Business Rule #3: Customer with harga_khusus = 'grosir' (Pak Wowo) gets wholesale price for ALL items
  if (customer && customer.harga_khusus === 'grosir') {
    isGrosir = true;
  } else if (item.min_qty_grosir && item.qty >= item.min_qty_grosir) {
    // Regular tier rule (e.g. Semen >= 10 sak)
    isGrosir = true;
  }

  const hargaSatuan = isGrosir ? item.harga_grosir : item.harga_eceran;
  return { hargaSatuan, isGrosir };
}

export const usePOSStore = create<POSState>((set, get) => ({
  cart: [],
  selectedCustomer: null,
  diskon: 0,
  bayar: 0,
  catatan: '',
  kasirNama: 'Pak Darto (Kasir Utama)',

  addToCart: (produk, mixDetail = null) => {
    const { cart, selectedCustomer } = get();
    
    const targetItemId = mixDetail?.variation_id 
      ? `${produk.id}__var__${mixDetail.variation_id}`
      : produk.id;

    const existingIndex = cart.findIndex((item) => item.produk_id === targetItemId);

    const defaultUnit = produk.satuan_jual && produk.satuan_jual.length > 0 ? produk.satuan_jual[0] : 'unit';
    const eceran = parseFloat(produk.harga_eceran);
    const grosir = parseFloat(produk.harga_grosir);

    if (existingIndex > -1) {
      const updatedCart = [...cart];
      const item = updatedCart[existingIndex];
      const qtyIncrement = mixDetail?.qty !== undefined ? mixDetail.qty : 1;
      const newQty = item.qty + qtyIncrement;
      const { hargaSatuan, isGrosir } = calculateActivePrice(
        { ...item, qty: newQty },
        selectedCustomer
      );

      updatedCart[existingIndex] = {
        ...item,
        qty: newQty,
        harga_satuan: hargaSatuan,
        is_grosir: isGrosir,
      };

      set({ cart: updatedCart });
    } else {
      const initialQty = mixDetail?.qty !== undefined ? mixDetail.qty : 1;
      const { hargaSatuan, isGrosir } = calculateActivePrice(
        {
          qty: initialQty,
          harga_eceran: eceran,
          harga_grosir: grosir,
          min_qty_grosir: produk.min_qty_grosir,
        },
        selectedCustomer
      );

      const displayName = mixDetail?.nama_warna 
        ? `${produk.nama} (${mixDetail.nama_warna})`
        : produk.nama;

      const newItem: CartItem = {
        produk_id: targetItemId,
        nama_produk: displayName,
        qty: initialQty,
        satuan_display: defaultUnit,
        harga_eceran: eceran,
        harga_grosir: grosir,
        min_qty_grosir: produk.min_qty_grosir,
        harga_satuan: hargaSatuan,
        is_grosir: isGrosir,
        is_custom_mix: produk.is_custom_mix || !!mixDetail?.variation_id,
        mix_detail: mixDetail,
      };

      set({ cart: [...cart, newItem] });
    }
  },

  updateItemQty: (produkId, qty) => {
    const { cart, selectedCustomer } = get();
    if (qty <= 0) {
      get().removeItem(produkId);
      return;
    }

    const updatedCart = cart.map((item) => {
      if (item.produk_id === produkId) {
        const { hargaSatuan, isGrosir } = calculateActivePrice(
          { ...item, qty },
          selectedCustomer
        );
        return {
          ...item,
          qty,
          harga_satuan: hargaSatuan,
          is_grosir: isGrosir,
        };
      }
      return item;
    });

    set({ cart: updatedCart });
  },

  updateItemUnit: (produkId, satuan) => {
    const { cart } = get();
    const updatedCart = cart.map((item) => {
      if (item.produk_id === produkId) {
        return { ...item, satuan_display: satuan };
      }
      return item;
    });

    set({ cart: updatedCart });
  },

  removeItem: (produkId) => {
    set({ cart: get().cart.filter((item) => item.produk_id !== produkId) });
  },

  setSelectedCustomer: (customer) => {
    // When customer changes, recalculate all active item prices according to customer rules
    const { cart } = get();
    const updatedCart = cart.map((item) => {
      const { hargaSatuan, isGrosir } = calculateActivePrice(item, customer);
      return {
        ...item,
        harga_satuan: hargaSatuan,
        is_grosir: isGrosir,
      };
    });

    set({ selectedCustomer: customer, cart: updatedCart });
  },

  setDiskon: (diskon) => set({ diskon }),
  setBayar: (bayar) => set({ bayar }),
  setCatatan: (catatan) => set({ catatan }),
  setKasirNama: (kasirNama) => set({ kasirNama }),

  clearCart: () => set({ cart: [], diskon: 0, bayar: 0, catatan: '' }),

  getSubtotal: () => {
    return get().cart.reduce((sum, item) => sum + item.harga_satuan * item.qty, 0);
  },

  getTotal: () => {
    const subtotal = get().getSubtotal();
    return Math.max(0, subtotal - get().diskon);
  },

  getKembalian: () => {
    const total = get().getTotal();
    return Math.max(0, get().bayar - total);
  },
}));
