import { NextRequest, NextResponse } from 'next/server';
import { Address, Order } from '@/lib/models';
import { getCustomerSession } from '@/lib/customer-auth/session';

export async function GET(req: NextRequest) {
  try {
    const auth = await getCustomerSession(req);
    if (!auth) {
      if (req.nextUrl.searchParams.get('optional') === '1') {
        return NextResponse.json({ authenticated: false, customer: null, addresses: [], orders: [] });
      }
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const customerId = auth.customer._id;
    const [addresses, orders] = await Promise.all([
      Address.find({ customer: customerId }).lean(),
      Order.find({ customer: customerId, accountOwnershipVerified: true })
        .select('orderId items subtotal discount deliveryFee total fulfillment paymentMethod paymentStatus status createdAt')
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
    ]);

    return NextResponse.json({
      authenticated: true,
      customer: {
        id: String(customerId),
        name: auth.customer.name,
        phone: String(auth.customer.phone).replace(/\D/g, '').slice(-10),
        email: auth.customer.email,
        emailVerifiedAt: auth.customer.emailVerifiedAt
      },
      addresses,
      orders
    });
  } catch {
    return NextResponse.json({ error: 'Unable to load your account.' }, { status: 503 });
  }
}
