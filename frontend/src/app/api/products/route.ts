import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const products = await prisma.products.findMany({
      take: 100,
      orderBy: {
        id: 'asc',
      },
      include: {
        categories: true,
        units: true,
        inventory_balances: true,
      },
    });

    const mapped = products.map((p: any) => {
      const isMix = p.product_type === 'custom_mix' || p.product_type === 'raw_material';
      let extraData: any = {};
      if (p.aliases) {
        try {
          extraData = typeof p.aliases === 'string' ? JSON.parse(p.aliases) : p.aliases;
        } catch (e) {
          extraData = {};
        }
      }

      return {
        id: p.id.toString(),
        kode_sku: p.sku || `SKU-${p.id}`,
        nama: p.name,
        kategori: p.categories?.name || 'Umum',
        satuan_beli: p.units?.name || 'kaleng',
        satuan_jual: [p.units?.name || 'kaleng'],
        stok: p.inventory_balances?.on_hand_base_qty ? Number(p.inventory_balances.on_hand_base_qty) : (isMix ? 0 : 50),
        min_stok: 10,
        harga_eceran: extraData.harga_eceran !== undefined ? extraData.harga_eceran : 75000,
        harga_grosir: extraData.harga_grosir !== undefined ? extraData.harga_grosir : 68000,
        harga_eceran_per_unit: extraData.harga_eceran_per_unit || 0,
        harga_grosir_per_unit: extraData.harga_grosir_per_unit || 0,
        min_qty_grosir: 10,
        image_url: p.image_url || '',
        is_custom_mix: isMix,
        variasi: extraData.variasi || [],
      };
    });

    return NextResponse.json(mapped);
  } catch (error: any) {
    console.error('Prisma products GET error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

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

    const skuCode = (body.sku || `SKU-${Date.now().toString().slice(-6)}`).slice(0, 45);
    const slugName = ((body.nama || 'produk').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now()).slice(0, 245);
    const productName = (body.nama || 'Produk Baru').slice(0, 145);
    
    // Clean and trim image_url if not Base64 / ensure safety
    const rawImageUrl = body.image_url || '';
    const imageUrl = rawImageUrl.startsWith('data:image/') ? rawImageUrl : rawImageUrl.slice(0, 2000);

    const extraData = {
      variasi: body.variasi || [],
      harga_eceran: parseFloat(body.harga_eceran || '0'),
      harga_grosir: parseFloat(body.harga_grosir || '0'),
      harga_eceran_per_unit: parseFloat(body.harga_eceran_per_unit || '0'),
      harga_grosir_per_unit: parseFloat(body.harga_grosir_per_unit || '0'),
    };

    const payload = {
      name: productName,
      sku: skuCode,
      slug: slugName,
      category_id: category.id,
      base_unit_id: unit.id,
      product_type: body.is_custom_mix ? 'custom_mix' : 'stocked',
      image_url: imageUrl,
      aliases: extraData,
    };

    const newProduct = await prisma.products.create({
      data: payload,
    });

    // Create inventory balance
    await prisma.inventory_balances.create({
      data: {
        product_id: newProduct.id,
        on_hand_base_qty: parseFloat(body.stok || '0'),
      },
    });

    return NextResponse.json({
      id: newProduct.id.toString(),
      nama: newProduct.name,
      kode_sku: newProduct.sku,
      kategori: category.name,
      satuan_beli: unit.name,
      satuan_jual: [unit.name],
      stok: parseFloat(body.stok || '0'),
      harga_eceran: extraData.harga_eceran,
      harga_grosir: extraData.harga_grosir,
      harga_eceran_per_unit: extraData.harga_eceran_per_unit,
      harga_grosir_per_unit: extraData.harga_grosir_per_unit,
      image_url: newProduct.image_url || '',
      is_custom_mix: body.is_custom_mix || false,
      variasi: extraData.variasi,
    });
  } catch (error: any) {
    console.error('Prisma products POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { ids } = await req.json();

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Daftar ID produk tidak valid' }, { status: 400 });
    }

    const bigIntIds = ids.map((id: string) => BigInt(id));

    await prisma.products.deleteMany({
      where: {
        id: {
          in: bigIntIds,
        },
      },
    });

    return NextResponse.json({ success: true, message: `${ids.length} produk berhasil dihapus sekaligus` });
  } catch (error: any) {
    console.error('Prisma products bulk DELETE error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
