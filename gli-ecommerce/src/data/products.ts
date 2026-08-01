export type Product = {
  id: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  stockLabel: string;
  description: string;
  tone: string;
  image?: string;
};

export async function fetchProducts(): Promise<Product[]> {
  try {
    const res = await fetch('http://localhost:3000/api/products', {
      headers: { 'Cache-Control': 'no-cache' },
      cache: 'no-store'
    });
    if (!res.ok) throw new Error('Failed to fetch backend products');
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      return data.map((p: any) => ({
        id: p.id || String(p.kode_sku),
        name: p.nama || p.name || 'Produk',
        category: p.kategori || 'Material',
        unit: p.satuan_beli || 'unit',
        price: p.harga_eceran || p.price || 0,
        stockLabel: p.stok > 0 ? `Tersedia (${p.stok} ${p.satuan_beli || 'unit'})` : 'Stok Kosong',
        description: `Bahan bangunan ${p.nama} dari distributor terpercaya.`,
        tone: (p.kategori || '').toLowerCase().includes('semen') ? 'cement' : 'nails',
        image: p.image_url && p.image_url.trim() !== '' ? p.image_url : '/images/products/s1.jpg',
      }));
    }
  } catch (err) {
    console.warn('Backend API connection warning:', err);
  }
  return [];
}

export const products = await fetchProducts();

export const categories = ['Semua', ...new Set(products.map((product) => product.category))];

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}



