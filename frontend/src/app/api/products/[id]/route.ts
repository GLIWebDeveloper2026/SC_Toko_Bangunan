import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const productId = BigInt(id);

    const categoryName = body.kategori || 'Umum';
    let category = await prisma.categories.findFirst({
      where: { name: categoryName },
    });
    if (!category) {
      category = await prisma.categories.create({
        data: {
          name: categoryName,
          slug: categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now(),
        },
      });
    }

    const unitName = body.satuan_beli || 'kaleng';
    let unit = await prisma.units.findFirst({
      where: { name: unitName },
    });
    if (!unit) {
      const unitCode = unitName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 20) + '-' + Date.now().toString().slice(-4);
      unit = await prisma.units.create({
        data: {
          code: unitCode,
          name: unitName,
          abbreviation: unitName.slice(0, 10),
        },
      });
    }

    const imageUrl = body.image_url || '';

    const updated = await prisma.products.update({
      where: { id: productId },
      data: {
        name: body.nama ? body.nama.slice(0, 150) : 'Produk',
        category_id: category.id,
        base_unit_id: unit.id,
        product_type: body.is_custom_mix ? 'custom_mix' : 'stocked',
        image_url: imageUrl,
      },
    });

    return NextResponse.json({
      id: updated.id.toString(),
      nama: updated.name,
      kode_sku: updated.sku,
      kategori: body.kategori,
      satuan_beli: body.satuan_beli,
      satuan_jual: [body.satuan_beli],
      stok: parseFloat(body.stok || '0'),
      harga_eceran: parseFloat(body.harga_eceran || '0'),
      harga_grosir: parseFloat(body.harga_grosir || '0'),
      image_url: updated.image_url || body.image_url || '',
      is_custom_mix: body.is_custom_mix || false,
    });
  } catch (error: any) {
    console.error('Prisma product PUT error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const productId = BigInt(id);

    await prisma.products.delete({
      where: { id: productId },
    });

    return NextResponse.json({ success: true, message: 'Produk berhasil dihapus' });
  } catch (error: any) {
    console.error('Prisma product DELETE error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
