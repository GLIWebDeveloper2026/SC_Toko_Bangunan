'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { usePOSStore } from '@/stores/pos.store';
import { Produk, Pelanggan } from '@/types';
import { formatRupiah, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import {
  IconSearch,
  IconPlus,
  IconMinus,
  IconTrash,
  IconUser,
  IconPaint,
  IconReceipt,
  IconX,
  IconBox,
} from '@tabler/icons-react';
import BreadcrumbComp from '@/app/(DashboardLayout)/layout/shared/breadcrumb/BreadcrumbComp';

export default function POSPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [selectedCatProduct, setSelectedCatProduct] = useState<Produk | null>(null);
  const [catQtyInput, setCatQtyInput] = useState(1);
  const [selectedResepId, setSelectedResepId] = useState('');

  const [selectedVariations, setSelectedVariations] = useState<{ [varId: string]: { checked: boolean; qty: number } }>({});
  const [mixInputMode, setMixInputMode] = useState<'preset' | 'manual'>('preset');
  const [activeColorName, setActiveColorName] = useState('');
  const [activeColorHex, setActiveColorHex] = useState('#000000');
  const [activeColorPrice, setActiveColorPrice] = useState(0);

  const {
    cart,
    selectedCustomer,
    diskon,
    bayar,
    catatan,
    kasirNama,
    addToCart,
    updateItemQty,
    updateItemUnit,
    removeItem,
    setSelectedCustomer,
    setDiskon,
    setBayar,
    setCatatan,
    clearCart,
    getSubtotal,
    getTotal,
    getKembalian,
  } = usePOSStore();

  const [aiLoading, setAiLoading] = useState(false);
  const [aiExplanation, setAiExplanation] = useState('');
  const [aiMatchedIds, setAiMatchedIds] = useState<string[]>([]);
  const [showRabModal, setShowRabModal] = useState(false);
  const [rabInput, setRabInput] = useState('');
  const [rabResult, setRabResult] = useState<any>(null);

  // AI Smart Search Handler
  const handleAISmartSearch = async (queryText: string) => {
    if (!queryText.trim()) {
      setAiMatchedIds([]);
      setAiExplanation('');
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'smart_search', query: queryText }),
      });
      const data = await res.json();
      if (data.success) {
        setAiMatchedIds(data.matched_ids || []);
        setAiExplanation(data.explanation || '');
      }
    } catch (e) {
      toast.error('Gagal memproses pencarian AI');
    } finally {
      setAiLoading(false);
    }
  };

  // AI RAB Estimator Handler
  const handleGenerateRAB = async () => {
    if (!rabInput.trim()) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'estimate_rab', query: rabInput }),
      });
      const data = await res.json();
      if (data.success) {
        setRabResult(data);
      }
    } catch (e) {
      toast.error('Gagal menghitung RAB AI');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyRABToCart = () => {
    if (!rabResult?.items) return;
    let addedCount = 0;
    rabResult.items.forEach((item: any) => {
      const prod = produkListRaw.find((p: any) => p.id === item.produk_id);
      if (prod) {
        for (let i = 0; i < (item.qty || 1); i++) {
          addToCart(prod);
        }
        addedCount++;
      }
    });
    toast.success(`${addedCount} jenis material RAB otomatis masuk ke keranjang!`);
    setShowRabModal(false);
    setRabResult(null);
    setRabInput('');
  };

  // Fetch Products via API / PostgreSQL
  const { data: produkListRaw = [], isLoading: isLoadingProduk } = useQuery({
    queryKey: ['produk', searchTerm],
    queryFn: async () => {
      try {
        const res = await api.get('/products');
        return res.data?.data || res.data || [];
      } catch (e) {
        return [];
      }
    },
  });

  const produkList = produkListRaw.filter((p: any) => {
    if (aiMatchedIds.length > 0) {
      return aiMatchedIds.includes(p.id);
    }
    return (
      !searchTerm ||
      p.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.kode_sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.kategori.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Fetch Customers via API / PostgreSQL
  const { data: pelangganList = [] } = useQuery({
    queryKey: ['pelanggan'],
    queryFn: async () => {
      try {
        const res = await api.get('/customers');
        return res.data?.data || res.data || [];
      } catch (e) {
        return [];
      }
    },
  });

  // Fetch Paint Recipes
  const { data: resepList = [] } = useQuery({
    queryKey: ['catResep'],
    queryFn: async () => [
      { id: '1', nama_warna: 'Tosca Blue 502', basis: 'Base A', harga_tambahan: 15000 },
      { id: '2', nama_warna: 'Cream Minimalis 108', basis: 'Base B', harga_tambahan: 12000 },
    ],
  });

  // Calculate Paint Mixing ingredients preview
  const { data: paintCalculation } = useQuery({
    queryKey: ['catHitung', selectedResepId, catQtyInput],
    queryFn: async () => {
      if (!selectedResepId) return null;
      return {
        resep_id: selectedResepId,
        total_harga: 15000 * catQtyInput,
        komponen: [
          { bahan: 'Pewarna Biru Sky', jumlah: `${2 * catQtyInput} ml` },
          { bahan: 'Pewarna Hijau Leaf', jumlah: `${1 * catQtyInput} ml` },
        ],
      };
    },
    enabled: !!selectedResepId && showCatModal,
  });

  // Checkout Mutation
  const checkoutMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post('/orders', payload);
      return res.data;
    },
    onSuccess: (data: any) => {
      toast.success(`Transaksi ${data.kode_transaksi || 'TRX-SUCCESS'} berhasil dibuat!`);
      queryClient.invalidateQueries({ queryKey: ['produk'] });
      queryClient.invalidateQueries({ queryKey: ['transaksi'] });
      clearCart();
      setShowConfirmModal(false);
    },
    onError: (err: any) => {
      toast.error(err.message || 'Transaksi Gagal');
    },
  });

  // Handle Product Click
  const handleSelectProduct = (prod: Produk) => {
    if (prod.is_custom_mix || (prod.variasi && prod.variasi.length > 0)) {
      setSelectedCatProduct(prod);
      // Initialize variations state
      const initialVars: { [varId: string]: { checked: boolean; qty: number } } = {};
      if (prod.variasi && prod.variasi.length > 0) {
        prod.variasi.forEach((v) => {
          initialVars[v.id] = { checked: false, qty: 1 };
        });
        // Check the first one by default
        initialVars[prod.variasi[0].id] = { checked: true, qty: 1 };
      }
      setSelectedVariations(initialVars);
      setMixInputMode(prod.is_custom_mix ? 'manual' : 'preset');
      setCatQtyInput(1);
      
      const matchingResep = resepList.find((r: any) => r.produk_id === prod.id) || resepList[0];
      if (matchingResep) {
        setSelectedResepId(matchingResep.id);
      }
      
      setShowCatModal(true);
    } else {
      addToCart(prod);
      toast.success(`${prod.nama} ditambahkan ke keranjang`);
    }
  };

  // Add Custom Paint Mix to Cart
  const handleAddCustomPaintToCart = () => {
    if (!selectedCatProduct) return;

    if (mixInputMode === 'preset') {
      const checkedEntries = Object.entries(selectedVariations).filter(([_, val]) => val.checked);
      if (checkedEntries.length === 0) {
        toast.error('Pilih setidaknya satu variasi warna');
        return;
      }

      checkedEntries.forEach(([varId, val]) => {
        const v = selectedCatProduct.variasi?.find((item) => item.id === varId);
        if (v) {
          addToCart(selectedCatProduct, {
            variation_id: v.id,
            nama_warna: v.nama_warna,
            qty: val.qty,
          });
        }
      });

      toast.success('Variasi produk berhasil ditambahkan ke keranjang');
      setShowCatModal(false);
      setSelectedCatProduct(null);
    } else {
      if (!selectedResepId || !paintCalculation) return;
      const resepObj = resepList.find((r: any) => r.id === selectedResepId);
      const namaWarna = resepObj?.nama_warna || 'Custom Oplosan';

      addToCart(selectedCatProduct, {
        resep_id: selectedResepId,
        nama_warna: namaWarna,
        qty: catQtyInput,
      });

      toast.success(`Cat Custom ${namaWarna} ditambahkan`);
      setShowCatModal(false);
      setSelectedCatProduct(null);
    }
  };

  const handleProcessCheckout = (paymentStatus: 'lunas' | 'kredit') => {
    if (cart.length === 0) {
      toast.error('Keranjang belanja kosong');
      return;
    }

    if (paymentStatus === 'kredit' && !selectedCustomer) {
      toast.error('Pilih pelanggan terlebih dahulu untuk transaksi kredit');
      return;
    }

    const payload = {
      pelanggan_id: selectedCustomer?.id || null,
      tipe: 'offline',
      status: paymentStatus,
      diskon,
      bayar: paymentStatus === 'kredit' ? 0 : bayar,
      catatan,
      kasir_nama: kasirNama,
      items: cart.map((item) => ({
        produk_id: item.produk_id,
        nama_produk: item.nama_produk,
        qty: item.qty,
        satuan_display: item.satuan_display,
        harga_satuan: item.harga_satuan,
        is_custom_mix: item.is_custom_mix,
        mix_detail: item.mix_detail,
      })),
    };

    checkoutMutation.mutate(payload);
  };

  return (
    <div className="space-y-4 pb-6">
      <BreadcrumbComp title="Kasir & Transaksi POS" image="/images/icon/shop.png" items={[{ to: '/', title: 'Home' }, { title: 'POS Kasir' }]} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-140px)]">
      {/* LEFT COLUMN: Product Catalog (8 cols) */}
      <div className="lg:col-span-8 flex flex-col space-y-4">
        {/* Search Bar & AI Actions */}
        <div className="bg-white dark:bg-gray-800 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            {/* Input Search Text */}
            <div className="relative flex-1">
              <IconSearch className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Cari produk semen, paku, cat, atau kata awam pembeli..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (aiMatchedIds.length > 0) setAiMatchedIds([]);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAISmartSearch(searchTerm);
                }}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-700/80 rounded-xl text-xs sm:text-sm border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              />
            </div>

            {/* AI Action Buttons */}
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => handleAISmartSearch(searchTerm)}
                disabled={aiLoading}
                className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                <IconSearch className="w-4 h-4 text-white" />
                <span>{aiLoading ? 'Thinking...' : 'AI Search'}</span>
              </button>

              <button
                onClick={() => setShowRabModal(true)}
                className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
              >
                <IconSearch className="w-4 h-4 text-white" />
                <span>AI RAB Proyek</span>
              </button>
            </div>
          </div>

          {aiExplanation && (
            <div className="p-2.5 bg-blue-50 dark:bg-gray-700/60 rounded-xl border border-blue-100 dark:border-gray-600 flex items-center justify-between text-xs text-blue-900 dark:text-blue-200">
              <span>💡 {aiExplanation}</span>
              <button
                onClick={() => {
                  setAiMatchedIds([]);
                  setAiExplanation('');
                  setSearchTerm('');
                }}
                className="text-blue-600 dark:text-blue-400 font-bold hover:underline ml-2"
              >
                Reset Filter
              </button>
            </div>
          )}
        </div>

        {/* Product Catalog Grid (Scrollable) */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex-1 overflow-y-auto">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Katalog Produk</h3>
          {isLoadingProduk ? (
            <div className="py-12 text-center text-xs text-gray-400">Memuat data produk...</div>
          ) : produkList.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-400">Tidak ada produk ditemukan.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {produkList.map((prod: any) => {
                const stokVal = parseFloat(prod.stok);
                const isOutOfStock = stokVal <= 0 && !prod.is_custom_mix;

                return (
                  <button
                    key={prod.id}
                    onClick={() => !isOutOfStock && handleSelectProduct(prod)}
                    disabled={isOutOfStock}
                    className={`text-left p-3 rounded-2xl border transition flex flex-col justify-between ${isOutOfStock
                        ? 'opacity-50 border-gray-200 bg-gray-50 cursor-not-allowed'
                        : 'border-gray-200 dark:border-gray-700 hover:border-blue-500 hover:shadow-md bg-white dark:bg-gray-800'
                      }`}
                  >
                    <div>
                      {/* Product Image Thumbnail */}
                      <div className="w-full h-28 mb-2 rounded-xl bg-slate-50 dark:bg-slate-700/50 border overflow-hidden flex items-center justify-center relative p-2">
                        {prod.image_url ? (
                          <img src={prod.image_url} alt={prod.nama} className="w-full h-full object-contain drop-shadow-xs transition-transform duration-300 hover:scale-105" />
                        ) : (
                          <IconBox className="w-8 h-8 text-slate-300 dark:text-slate-500 stroke-1" />
                        )}
                      </div>

                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-blue-600 uppercase bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded">
                          {prod.kategori}
                        </span>
                        {prod.is_custom_mix && (
                          <span className="text-[10px] font-bold text-purple-600 bg-purple-50 dark:bg-purple-900/30 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <IconPaint className="w-3 h-3" /> Mix
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white line-clamp-2 mt-1">{prod.nama}</h4>
                    </div>

                    <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-extrabold text-blue-700 dark:text-blue-400">
                          {formatRupiah(prod.harga_eceran)}
                        </span>
                        <span className="text-[10px] text-gray-400">/{prod.satuan_jual?.[0] || 'unit'}</span>
                      </div>

                      <div className="mt-1 flex items-center justify-between text-[11px]">
                        <span className={stokVal <= 50 && !prod.is_custom_mix ? 'text-rose-600 font-bold' : 'text-gray-500'}>
                          Stok: {prod.is_custom_mix ? 'Custom' : `${formatNumber(stokVal)} ${prod.satuan_jual?.[0] || ''}`}
                        </span>
                        {prod.min_qty_grosir && (
                          <span className="text-[10px] text-emerald-600 font-medium">≥{prod.min_qty_grosir} Grosir</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Customer, Cart Items & Payment (4 cols) */}
      <div className="lg:col-span-4 flex flex-col bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-4">
        {/* Customer Selector */}
        <div className="relative mb-3">
          <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 p-2.5 rounded-xl border border-gray-200 dark:border-gray-600">
            <div className="flex items-center gap-2">
              <IconUser className="w-5 h-5 text-blue-600" />
              <div>
                <span className="text-[10px] text-gray-400 uppercase font-semibold block">Pelanggan</span>
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  {selectedCustomer ? selectedCustomer.nama : 'Pelanggan Umum (Eceran)'}
                </span>
                {selectedCustomer?.harga_khusus === 'grosir' && (
                  <span className="ml-2 text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded">
                    ★ Harga Grosir Pak Wowo
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
              className="text-xs text-blue-600 hover:underline font-bold px-2 py-1"
            >
              {selectedCustomer ? 'Ganti' : 'Pilih'}
            </button>
          </div>

          {/* Customer Dropdown Search */}
          {showCustomerDropdown && (
            <div className="absolute left-0 right-0 top-14 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-30 p-2 space-y-2">
              <input
                type="text"
                placeholder="Cari nama pelanggan..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="w-full p-2 bg-gray-50 dark:bg-gray-700 text-xs rounded-lg outline-none border border-gray-200 dark:border-gray-600"
              />
              <div className="max-h-40 overflow-y-auto space-y-1">
                <button
                  onClick={() => {
                    setSelectedCustomer(null);
                    setShowCustomerDropdown(false);
                  }}
                  className="w-full text-left p-2 hover:bg-gray-100 text-xs rounded-lg font-medium"
                >
                  Pelanggan Umum
                </button>
                {pelangganList.map((cust: any) => (
                  <button
                    key={cust.id}
                    onClick={() => {
                      setSelectedCustomer(cust);
                      setShowCustomerDropdown(false);
                    }}
                    className="w-full text-left p-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-xs rounded-lg flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold block">{cust.nama}</span>
                      <span className="text-[10px] text-gray-400">{cust.telepon}</span>
                    </div>
                    {cust.harga_khusus === 'grosir' && (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1 rounded">Grosir</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-2">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 py-12">
              <IconReceipt className="w-12 h-12 stroke-1 mb-2 opacity-40" />
              <p className="text-xs">Keranjang transaksi masih kosong</p>
            </div>
          ) : (
            cart.map((item) => {
              const subtotalItem = item.harga_satuan * item.qty;

              return (
                <div
                  key={item.produk_id}
                  className="p-3 bg-gray-50 dark:bg-gray-700/40 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white">{item.nama_produk}</h4>
                      {item.is_custom_mix && item.mix_detail && (
                        <span className="text-[10px] text-purple-600 bg-purple-50 px-1 rounded font-semibold">
                          Warna: {item.mix_detail.nama_warna}
                        </span>
                      )}
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-extrabold text-blue-600">{formatRupiah(item.harga_satuan)}</span>
                        {item.is_grosir && (
                          <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1 rounded">
                            Grosir
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(item.produk_id)}
                      className="text-gray-400 hover:text-rose-600 p-1"
                    >
                      <IconTrash className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quantity & Unit Selector */}
                  <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-200/50 dark:border-gray-600">
                    <div className="flex items-center gap-1 bg-white dark:bg-gray-800 rounded-lg border border-gray-300 dark:border-gray-600 p-0.5">
                      <button
                        onClick={() => updateItemQty(item.produk_id, item.qty - 1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded"
                      >
                        <IconMinus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => updateItemQty(item.produk_id, parseFloat(e.target.value) || 1)}
                        className="w-10 text-center text-xs font-bold bg-transparent outline-none"
                      />
                      <button
                        onClick={() => updateItemQty(item.produk_id, item.qty + 1)}
                        className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded"
                      >
                        <IconPlus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      {formatRupiah(subtotalItem)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Payment Summary Footer */}
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Subtotal</span>
            <span className="font-bold text-gray-900 dark:text-white">{formatRupiah(getSubtotal())}</span>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Diskon (Rp)</span>
            <input
              type="number"
              min="0"
              value={diskon}
              onChange={(e) => setDiskon(parseFloat(e.target.value) || 0)}
              className="w-24 text-right p-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-gray-50 dark:bg-gray-700"
            />
          </div>

          <div className="flex items-center justify-between text-base font-extrabold text-blue-700 dark:text-blue-400 pt-1 border-t">
            <span>TOTAL BAYAR</span>
            <span>{formatRupiah(getTotal())}</span>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              onClick={() => handleProcessCheckout('kredit')}
              disabled={cart.length === 0 || checkoutMutation.isPending}
              className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              Bayar Kredit / Bon
            </button>
            <button
              onClick={() => setShowConfirmModal(true)}
              disabled={cart.length === 0 || checkoutMutation.isPending}
              className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-md hover:shadow-lg disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              Bayar Lunas (Cash)
            </button>
          </div>
        </div>
      </div>

      {/* MODAL 1: Confirm Cash Transaction */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-md p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold">Konfirmasi Pembayaran Cash</h3>
              <button onClick={() => setShowConfirmModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="bg-blue-50 dark:bg-gray-700 p-4 rounded-xl text-center">
                <span className="text-xs text-gray-500 block">Total Tagihan</span>
                <span className="text-2xl font-extrabold text-blue-700 dark:text-blue-400">
                  {formatRupiah(getTotal())}
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Nominal Tunai Diterima (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={bayar === 0 ? '' : bayar.toLocaleString('id-ID')}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^\d]/g, '');
                    setBayar(raw === '' ? 0 : parseInt(raw, 10));
                  }}
                  className="w-full p-3 text-xl font-bold bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-white"
                  placeholder="Masukkan nominal..."
                />

                {/* Quick-Pick Denomination Buttons */}
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {[5000, 10000, 20000, 50000, 100000, 150000, 200000].map((nominal) => (
                    <button
                      key={nominal}
                      type="button"
                      onClick={() => setBayar(bayar + nominal)}
                      className="py-1.5 px-2 bg-blue-50 hover:bg-blue-100 dark:bg-gray-700 dark:hover:bg-gray-600 text-blue-700 dark:text-blue-300 text-xs font-bold rounded-lg transition border border-blue-100 dark:border-gray-600"
                    >
                      +{nominal >= 1000 ? `${nominal / 1000}k` : nominal}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setBayar(getTotal())}
                    className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-lg transition border border-emerald-200 dark:border-emerald-700"
                  >
                    Pas
                  </button>
                </div>
                {/* Reset Button */}
                {bayar > 0 && (
                  <button
                    type="button"
                    onClick={() => setBayar(0)}
                    className="mt-1.5 text-xs text-gray-400 hover:text-rose-500 transition underline"
                  >
                    Reset nominal
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between text-sm font-bold p-2 bg-emerald-50 rounded-xl text-emerald-800">
                <span>Kembalian:</span>
                <span>{formatRupiah(getKembalian())}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-xl text-xs font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition"
              >
                Batal
              </button>
              <button
                onClick={() => handleProcessCheckout('lunas')}
                disabled={bayar < getTotal() || checkoutMutation.isPending}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg disabled:opacity-50 transition"
              >
                Selesaikan Transaksi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Cat Oplosan / Variasi Selection */}
      {showCatModal && selectedCatProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-lg p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold flex items-center gap-2">
                Pilih Variasi / Kustomisasi: {selectedCatProduct.nama}
              </h3>
              <button onClick={() => setShowCatModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-3">
              {mixInputMode === 'preset' ? (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300 block">Pilih Variasi & Jumlah:</span>
                  {(selectedCatProduct.variasi || []).map((v: any) => {
                    const isChecked = !!selectedVariations[v.id]?.checked;
                    const valQty = selectedVariations[v.id]?.qty || 1;

                    return (
                      <div
                        key={v.id}
                        className={`flex items-center justify-between p-3 rounded-xl border transition ${
                          isChecked
                            ? 'border-blue-500 bg-blue-50/30 dark:bg-blue-900/10'
                            : 'border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              setSelectedVariations((prev) => ({
                                ...prev,
                                [v.id]: { ...prev[v.id], checked: e.target.checked },
                              }));
                            }}
                            className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                          />
                          <div>
                            <span className="text-xs font-bold text-gray-900 dark:text-white block">{v.nama_warna}</span>
                            <span className="text-[10px] text-gray-400">Stok: {v.stok_warna ?? v.stok ?? 0}</span>
                          </div>
                        </div>

                        {isChecked && (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              value={valQty}
                              onChange={(e) => {
                                const newQ = parseFloat(e.target.value) || 1;
                                setSelectedVariations((prev) => ({
                                  ...prev,
                                  [v.id]: { ...prev[v.id], qty: Math.max(1, newQ) },
                                }));
                              }}
                              className="w-16 p-1.5 text-center text-xs font-bold bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <span className="text-xs font-bold text-gray-500">
                              {selectedCatProduct.satuan_beli || selectedCatProduct.satuan_jual?.[0] || 'unit'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                      Pilih Resep Warna
                    </label>
                    <select
                      value={selectedResepId}
                      onChange={(e) => setSelectedResepId(e.target.value)}
                      className="w-full p-2.5 text-xs bg-gray-50 dark:bg-gray-700 border border-gray-300 rounded-xl"
                    >
                      <option value="">-- Pilih Resep Warna --</option>
                      {resepList.map((r: any) => (
                        <option key={r.id} value={r.id}>
                          {r.nama_warna} ({r.nama_produk || 'Umum'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">Jumlah Output (kg)</label>
                    <input
                      type="number"
                      min="1"
                      value={catQtyInput}
                      onChange={(e) => setCatQtyInput(parseFloat(e.target.value) || 1)}
                      className="w-full p-2 text-xs bg-gray-50 dark:bg-gray-700 border border-gray-300 rounded-xl"
                    />
                  </div>

                  {paintCalculation && (
                    <div className="p-3 bg-blue-50 dark:bg-gray-700/50 rounded-xl border border-blue-100 space-y-2">
                      <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200">
                        Kebutuhan Bahan Oplosan:
                      </h4>
                      <div className="space-y-1 text-xs">
                        {paintCalculation.komponen ? (
                          paintCalculation.komponen.map((b: any, idx: number) => (
                            <div key={idx} className="flex justify-between items-center text-[11px]">
                              <span>• {b.bahan}</span>
                              <span className="text-gray-700 font-bold">{b.jumlah}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-[10px] text-gray-400">Loading formula...</p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowCatModal(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-xl text-xs font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition"
              >
                Batal
              </button>
              <button
                onClick={handleAddCustomPaintToCart}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition"
              >
                Tambahkan ke Keranjang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: AI RAB Estimator Proyek */}
      {showRabModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 w-full max-w-lg p-6 rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold flex items-center gap-2">
                🧮 AI RAB Estimator Proyek Konstruksi
              </h3>
              <button onClick={() => setShowRabModal(false)}>
                <IconX className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 block mb-1">
                  Deskripsikan Rencana Pekerjaan Pembeli / Kontraktor:
                </label>
                <textarea
                  rows={3}
                  placeholder="Contoh: Pembuatan tembok bata ringan 4x3 meter, plester halus, dan pengecatan ruangan..."
                  value={rabInput}
                  onChange={(e) => setRabInput(e.target.value)}
                  className="w-full p-3 text-xs bg-gray-50 dark:bg-gray-700 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <button
                onClick={handleGenerateRAB}
                disabled={aiLoading || !rabInput.trim()}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {aiLoading ? '🤖 AI Sedang Menghitung Taksiran Material...' : '🚀 Hitung Rekomendasi Material'}
              </button>

              {rabResult && (
                <div className="p-3 bg-emerald-50 dark:bg-gray-700/60 rounded-xl border border-emerald-100 space-y-2 max-h-60 overflow-y-auto">
                  <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    📋 {rabResult.proyek || 'Hasil Analisis RAB AI'}:
                  </h4>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300">{rabResult.analisis}</p>

                  <div className="space-y-1.5 pt-1 border-t border-emerald-200 dark:border-gray-600">
                    <span className="text-[11px] font-bold block text-gray-700 dark:text-gray-200">Rekomendasi Paket Belanja:</span>
                    {rabResult.items.map((item: any, idx: number) => {
                      const prod = produkListRaw.find((p: any) => p.id === item.produk_id);
                      return (
                        <div key={idx} className="flex justify-between items-center text-xs bg-white dark:bg-gray-800 p-2 rounded-lg border">
                          <div>
                            <span className="font-bold block">{prod ? prod.nama : item.produk_id}</span>
                            <span className="text-[10px] text-gray-400">{item.catatan}</span>
                          </div>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">x{item.qty}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowRabModal(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-xl text-xs font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition"
              >
                Tutup
              </button>
              {rabResult && (
                <button
                  onClick={handleApplyRABToCart}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition"
                >
                  🛒 Masukkan Semua ke Keranjang
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
