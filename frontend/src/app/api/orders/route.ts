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
