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

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Context) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  try {
    const auth = await getCustomerSession(req);
    if (!auth) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ error: 'Invalid address.' }, { status: 400 });

    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid address.' }, { status: 400 });

    const address = await Address.findOne({ _id: id, customer: auth.customer._id });
    if (!address) return NextResponse.json({ error: 'Address not found.' }, { status: 404 });

    if (parsed.data.isDefault) {
      await Address.updateMany({ customer: auth.customer._id }, { $set: { isDefault: false } });
    }

    Object.assign(address, parsed.data);
    await address.save();
    return NextResponse.json({ address });
  } catch {
    return NextResponse.json({ error: 'Unable to update address.' }, { status: 503 });
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  try {
    const auth = await getCustomerSession(req);
    if (!auth) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const { id } = await params;
    if (!/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ error: 'Invalid address.' }, { status: 400 });

    const address = await Address.findOneAndDelete({ _id: id, customer: auth.customer._id });
    if (!address) return NextResponse.json({ error: 'Address not found.' }, { status: 404 });

    await Customer.updateOne({ _id: auth.customer._id }, { $pull: { addresses: address._id } });

    if (address.isDefault) {
      const next = await Address.findOne({ customer: auth.customer._id }).sort({ createdAt: -1 });
      if (next) await Address.updateOne({ _id: next._id }, { $set: { isDefault: true } });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to delete address.' }, { status: 503 });
  }
}
