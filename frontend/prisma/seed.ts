import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed for orders & sales analytics...');

  // 1. Fetch Existing or Create Default Products
  let product1 = await prisma.products.findFirst();
  if (!product1) {
    const category = await prisma.categories.upsert({
      where: { slug: 'material-bangunan' },
      update: {},
      create: { name: 'Material Bangunan', slug: 'material-bangunan', description: 'Kategori utama' },
    });
    const unit = await prisma.units.upsert({
      where: { code: 'pcs' },
      update: {},
      create: { code: 'pcs', name: 'Pcs', abbreviation: 'pcs' },
    });
    product1 = await prisma.products.create({
      data: {
        name: 'Semen Tiga Roda 50kg',
        sku: 'SMN-TR-50-SEED',
        slug: `semen-tiga-roda-50kg-${Date.now()}`,
        category_id: category.id,
        base_unit_id: unit.id,
        is_popular: true,
      },
    });
  }

  // 2. Fetch Existing or Create Default Customer
  let customer1 = await prisma.customers.findFirst();
  if (!customer1) {
    customer1 = await prisma.customers.create({
      data: {
        name: 'Pak Wowo (PT Bangun Jaya)',
        phone: '081298765432',
        address: 'Jl. Raya Industri No. 45',
        credit_enabled: true,
        credit_limit: 25000000,
      },
    });
  }

  // 3. Seed 10 Dynamic Orders across the last 7 days
  const today = new Date();
  const sampleOrdersData = Array.from({ length: 10 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (i % 7));

    const totalVal = 1500000 + ((i * 420000) % 3500000);
    return {
      order_number: `ORD/20260801/SEED${1000 + i}`,
      customer_id: customer1?.id || null,
      channel: i % 3 === 0 ? 'online' : 'pos',
      status: 'completed',
      subtotal: totalVal,
      grand_total: totalVal,
      paid_total: totalVal,
      due_total: 0,
      created_at: d,
    };
  });

  for (const orderData of sampleOrdersData) {
    await prisma.orders.upsert({
      where: { order_number: orderData.order_number },
      update: {
        status: orderData.status,
        subtotal: orderData.subtotal,
        grand_total: orderData.grand_total,
        paid_total: orderData.paid_total,
        created_at: orderData.created_at,
      },
      create: orderData,
    });
  }

  console.log('✅ Dummy sales & orders data seeded successfully! Charts are now fully active.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
