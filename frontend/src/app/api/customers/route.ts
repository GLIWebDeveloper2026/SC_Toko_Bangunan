import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const customers = await prisma.customers.findMany({
      take: 100,
      orderBy: {
        id: 'asc',
      },
    });

    const mapped = customers.map((c) => {
      return {
        id: c.id.toString(),
        nama: c.name,
        telepon: c.phone || '-',
        alamat: c.address || '-',
        tipe: c.credit_enabled ? 'kontraktor' : 'umum',
        harga_khusus: c.pricing_tier_id ? 'grosir' : 'eceran',
        kredit_limit: c.credit_limit ? Number(c.credit_limit) : 0,
        total_piutang: 0,
      };
    });

    return NextResponse.json(mapped);
  } catch (error: any) {
    console.error('Prisma customers GET error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const newCustomer = await prisma.customers.create({
      data: {
        name: body.nama,
        phone: body.telepon || '-',
        address: body.alamat || '-',
        credit_enabled: body.tipe === 'kontraktor',
        credit_limit: parseFloat(body.kredit_limit || '0'),
      },
    });

    return NextResponse.json({
      id: newCustomer.id.toString(),
      nama: newCustomer.name,
      telepon: newCustomer.phone,
      alamat: newCustomer.address,
      tipe: body.tipe || 'umum',
      harga_khusus: body.harga_khusus || 'eceran',
      kredit_limit: parseFloat(body.kredit_limit || '0'),
      total_piutang: 0,
    });
  } catch (error: any) {
    console.error('Prisma customers POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
