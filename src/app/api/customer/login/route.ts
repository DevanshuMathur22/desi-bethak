import { NextRequest, NextResponse } from 'next/server';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { issueCustomerSession } from '@/lib/customer-auth/session';
import { consumeCustomerAuthLimit } from '@/lib/customer-auth/rate-limit';

const schema = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(128)
});

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter your phone/email and password.' }, { status: 400 });

  const identifier = parsed.data.identifier.includes('@')
    ? parsed.data.identifier.toLowerCase().trim()
    : parsed.data.identifier.replace(/\\D/g, '');

  try {
    const limit = await consumeCustomerAuthLimit('login', identifier, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many sign-in attempts. Try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }
    await connectDB();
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
