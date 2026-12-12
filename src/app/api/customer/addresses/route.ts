import { NextRequest, NextResponse } from 'next/server';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { z } from 'zod';
import { Address, Customer } from '@/lib/models';
import { getCustomerSession } from '@/lib/customer-auth/session';

const schema = z.object({
  label: z.string().trim().max(40).optional(),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2).max(80),
  pincode: z.string().regex(/^\d{6}$/),
  landmark: z.string().trim().max(120).optional(),
  isDefault: z.boolean().optional()
});

export async function GET(req: NextRequest) {
  try {
    const auth = await getCustomerSession(req);
    if (!auth) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const addresses = await Address.find({ customer: auth.customer._id }).sort({ isDefault: -1, createdAt: -1 }).lean();
    return NextResponse.json({ addresses });
  } catch {
    return NextResponse.json({ error: 'Unable to load addresses.' }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  try {
    const auth = await getCustomerSession(req);
    if (!auth) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid address.' }, { status: 400 });

    const customerId = auth.customer._id;
    const count = await Address.countDocuments({ customer: customerId });
    const address = await Address.create({
      ...parsed.data,
      isDefault: parsed.data.isDefault || count === 0,
      customer: customerId
    });

    if (address.isDefault) {
      await Address.updateMany({ customer: customerId, _id: { $ne: address._id } }, { $set: { isDefault: false } });
    }

    await Customer.updateOne({ _id: customerId }, { $addToSet: { addresses: address._id } });
    return NextResponse.json({ address }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to save address.' }, { status: 503 });
  }
}
