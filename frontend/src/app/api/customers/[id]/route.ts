import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const customerId = BigInt(id);

    const updated = await prisma.customers.update({
      where: { id: customerId },
      data: {
        name: body.nama,
        phone: body.telepon,
        address: body.alamat,
        credit_enabled: body.tipe === 'kontraktor',
        credit_limit: parseFloat(body.kredit_limit || '0'),
      },
    });

    return NextResponse.json({
      id: updated.id.toString(),
      nama: updated.name,
      telepon: updated.phone,
      alamat: updated.address,
      tipe: body.tipe || 'umum',
      harga_khusus: body.harga_khusus || 'eceran',
      kredit_limit: parseFloat(body.kredit_limit || '0'),
    });
  } catch (error: any) {
    console.error('Prisma customer PUT error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const customerId = BigInt(id);

    await prisma.customers.delete({
      where: { id: customerId },
    });

    return NextResponse.json({ success: true, message: 'Pelanggan berhasil dihapus' });
  } catch (error: any) {
    console.error('Prisma customer DELETE error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
