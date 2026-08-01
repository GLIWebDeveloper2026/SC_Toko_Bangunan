import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const midtransClient = require('midtrans-client');
    const serverKey = process.env.MIDTRANS_SERVER_KEY || '';

    if (!serverKey || serverKey.includes('YOUR_PRODUCTION_SERVER_KEY')) {
      return NextResponse.json({ error: 'Midtrans Server Key belum diatur di .env' }, { status: 400 });
    }

    const snap = new midtransClient.Snap({
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
      serverKey: serverKey,
      clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '',
    });

    const orderId = body.order_id || ('TRX-' + Date.now());

    const parameter = {
      transaction_details: {
        order_id: orderId,
        gross_amount: Number(body.gross_amount || 0),
      },
      customer_details: {
        first_name: body.customer_details?.name || 'Pelanggan',
        phone: body.customer_details?.phone || '081234567890',
        billing_address: {
          address: body.customer_details?.address || 'Indonesia',
        },
      },
      item_details: (body.item_details || []).map((item: any) => ({
        id: String(item.id || '1'),
        price: Number(item.price || 0),
        quantity: Number(item.quantity || 1),
        name: String(item.name || 'Produk').substring(0, 50),
      })),
      credit_card: {
        secure: true,
      },
    };

    const transaction = await snap.createTransaction(parameter);
    return NextResponse.json({ token: transaction.token, redirect_url: transaction.redirect_url });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Midtrans Error' }, { status: 500 });
  }
}

export async function OPTIONS() {
  return NextResponse.json({}, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}


