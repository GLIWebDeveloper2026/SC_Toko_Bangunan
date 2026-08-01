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

    return NextResponse.json([]);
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

    if (body.items && body.items.length > 0) {
      for (const item of body.items) {
        const rawProductId = item.produk_id.split('__var__')[0];
        const isVar = item.produk_id.includes('__var__');
        const varId = isVar ? item.produk_id.split('__var__')[1] : null;

        const productIdBigInt = BigInt(rawProductId);

        const product = await prisma.products.findUnique({
          where: { id: productIdBigInt },
          include: { product_units: true },
        });

        if (!product) continue;

        const productUnitId = product.product_units?.[0]?.id || product.base_unit_id;

        await prisma.order_items.create({
          data: {
            order_id: newOrder.id,
            product_id: product.id,
            product_unit_id: productUnitId,
            product_name_snapshot: item.nama_produk.slice(0, 150),
            unit_name_snapshot: item.satuan_display || 'pcs',
            conversion_snapshot: 1,
            quantity: item.qty || 1,
            base_quantity: item.qty || 1,
            unit_price: item.harga_satuan || 0,
            line_total: (item.harga_satuan || 0) * (item.qty || 1),
          },
        });

        const qtyToDeduct = parseFloat(item.qty || '1');

        if (product.product_type === 'custom_mix' || product.aliases) {
          let extraData: any = {};
          try {
            extraData = typeof product.aliases === 'string' ? JSON.parse(product.aliases) : product.aliases;
          } catch (e) {
            extraData = {};
          }

          if (extraData && extraData.variasi && extraData.variasi.length > 0 && varId && varId !== 'manual') {
            extraData.variasi = extraData.variasi.map((v: any) => {
              if (v.id === varId) {
                const currentVarStok = parseFloat(v.stok_warna ?? v.stok ?? 0);
                return {
                  ...v,
                  stok_warna: Math.max(0, currentVarStok - qtyToDeduct),
                  stok: Math.max(0, currentVarStok - qtyToDeduct),
                };
              }
              return v;
            });

            await prisma.products.update({
              where: { id: product.id },
              data: { aliases: extraData },
            });

            const totalVarStok = extraData.variasi.reduce((sum: number, v: any) => sum + (parseFloat(v.stok_warna) || 0), 0);
            
            await prisma.inventory_balances.upsert({
              where: { product_id: product.id },
              update: { on_hand_base_qty: totalVarStok },
              create: { product_id: product.id, on_hand_base_qty: totalVarStok },
            });
          } else {
            const balance = await prisma.inventory_balances.findUnique({
              where: { product_id: product.id },
            });
            const currentQty = balance ? Number(balance.on_hand_base_qty) : 0;
            const newQty = Math.max(0, currentQty - qtyToDeduct);

            await prisma.inventory_balances.upsert({
              where: { product_id: product.id },
              update: { on_hand_base_qty: newQty },
              create: { product_id: product.id, on_hand_base_qty: newQty },
            });
          }
        } else {
          const balance = await prisma.inventory_balances.findUnique({
            where: { product_id: product.id },
          });
          const currentQty = balance ? Number(balance.on_hand_base_qty) : 0;
          const newQty = Math.max(0, currentQty - qtyToDeduct);

          await prisma.inventory_balances.upsert({
            where: { product_id: product.id },
            update: { on_hand_base_qty: newQty },
            create: { product_id: product.id, on_hand_base_qty: newQty },
          });
        }
      }
    }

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
