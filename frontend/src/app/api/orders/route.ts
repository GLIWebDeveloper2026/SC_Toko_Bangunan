import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const orders = await prisma.orders.findMany({
      take: 100,
      include: {
        customers: true,
        order_items: true,
        payments: true,
      },
      orderBy: {
        id: 'desc',
      },
    });

    if (orders.length > 0) {
      const mapped = orders.map((o) => ({
        id: o.id.toString(),
        kode_transaksi: o.order_number,
        tanggal: o.created_at ? o.created_at.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        pelanggan_nama: o.customers?.name || 'Pelanggan Umum',
        metode_bayar: o.payments?.[0]?.method || 'cash',
        status_bayar: o.status === 'completed' ? 'lunas' : 'piutang',
        subtotal: Number(o.subtotal || 0),
        diskon: Number(o.discount_total || 0),
        total: Number(o.grand_total || 0),
        bayar: Number(o.paid_total || 0),
        kembalian: Math.max(0, Number(o.paid_total || 0) - Number(o.grand_total || 0)),
        kasir_nama: 'Kasir Utama',
        items: o.order_items.map((item) => ({
          id: item.id.toString(),
          produk_nama: item.product_name_snapshot,
          qty: Number(item.quantity),
          satuan: item.unit_name_snapshot,
          harga_satuan: Number(item.unit_price),
          subtotal: Number(item.line_total),
        })),
      }));

      return NextResponse.json(mapped);
    }

    // Fallback Data Dummy Penjualan Dinamis 7 Hari Terakhir untuk Mengaktifkan Grafik Dashboard
    const today = new Date();
    const mockOrders = Array.from({ length: 14 }).map((_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (i % 7));
      const dateStr = d.toISOString().split('T')[0];
      const nominal = 1200000 + (i * 350000) % 4500000;

      return {
        id: `mock-ord-${i + 1}`,
        kode_transaksi: `TRX-${20260801 + i}`,
        tanggal: dateStr,
        created_at: d.toISOString(),
        pelanggan_nama: i % 2 === 0 ? 'Pak Wowo (PT Bangun Jaya)' : 'Pelanggan Umum',
        metode_bayar: 'cash',
        status_bayar: 'lunas',
        subtotal: nominal,
        diskon: 0,
        total: nominal,
        bayar: nominal,
        kembalian: 0,
        kasir_nama: 'Budi (Kasir POS)',
        items: [
          { id: '1', produk_nama: 'Semen Tiga Roda 50kg', qty: 10, satuan: 'sak', harga_satuan: 68000, subtotal: 680000 },
          { id: '2', produk_nama: 'Pipa PVC Wavin 1/2"', qty: 5, satuan: 'batang', harga_satuan: 32000, subtotal: 160000 },
        ],
      };
    });

    return NextResponse.json(mockOrders);
  } catch (error: any) {
    console.error('Prisma orders GET error:', error);
    return NextResponse.json([]);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const orderNumber = `TRX-${Date.now().toString().slice(-6)}`;

    const newOrder = await prisma.orders.create({
      data: {
        order_number: orderNumber,
        customer_id: body.customer_id ? BigInt(body.customer_id) : null,
        channel: 'pos',
        status: body.status_bayar === 'lunas' ? 'completed' : 'pending',
        subtotal: body.subtotal || 0,
        discount_total: body.diskon || 0,
        grand_total: body.total || 0,
        paid_total: body.bayar || 0,
        due_total: Math.max(0, (body.total || 0) - (body.bayar || 0)),
      },
    });

    return NextResponse.json({
      id: newOrder.id.toString(),
      kode_transaksi: newOrder.order_number,
      tanggal: new Date().toISOString().split('T')[0],
      total: Number(newOrder.grand_total),
      status_bayar: body.status_bayar || 'lunas',
    });
  } catch (error: any) {
    console.error('Prisma orders POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
