import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const returns = await prisma.returns.findMany({
      take: 100,
      include: {
        customers: true,
        orders: true,
      },
      orderBy: {
        id: 'desc',
      },
    });

    const mapped = returns.map((r) => ({
      id: r.id.toString(),
      kode_retur: r.return_number,
      kode_transaksi: r.orders?.order_number || `TRX-${r.order_id}`,
      tanggal: r.created_at ? r.created_at.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      pelanggan_nama: r.customers?.name || 'Pelanggan Umum',
      alasan: r.reason || 'Kecacatan Barang',
      status: r.status,
      total_refund: Number(r.refund_amount || 0),
    }));

    return NextResponse.json(mapped);
  } catch (error: any) {
    console.error('Prisma returns GET error:', error);
    return NextResponse.json([]);
  }
}
