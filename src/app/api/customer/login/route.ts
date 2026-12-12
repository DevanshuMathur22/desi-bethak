import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { issueCustomerSession } from '@/lib/customer-auth/session';

const schema = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(128)
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter your phone/email and password.' }, { status: 400 });

  try {
    await connectDB();
    const identifier = parsed.data.identifier;
    const customer = identifier.includes('@')
      ? await Customer.findOne({ email: identifier.toLowerCase().trim() })
      : await Customer.findOne({ phone: identifier.replace(/\D/g, '') });

    if (!customer?.passwordHash || !customer.emailVerifiedAt || !await bcrypt.compare(parsed.data.password, customer.passwordHash)) {
      return NextResponse.json({ error: 'Credentials are incorrect or the account is not verified.' }, { status: 401 });
    }

    const response = NextResponse.json({
      ok: true,
      customer: { id: String(customer._id), name: customer.name, phone: customer.phone, email: customer.email }
    });
    await issueCustomerSession(String(customer._id), req.headers.get('user-agent') || '', response);
    return response;
  } catch {
    return NextResponse.json({ error: 'Sign in is temporarily unavailable.' }, { status: 503 });
  }
}
