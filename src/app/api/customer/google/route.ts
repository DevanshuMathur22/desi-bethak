import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { issueCustomerSession } from '@/lib/customer-auth/session';
import { consumeCustomerAuthLimit } from '@/lib/customer-auth/rate-limit';

const schema = z.object({
  credential: z.string().min(100).max(10000),
  phone: z.string().trim().min(10).max(16).optional()
});

const clientId = process.env.GOOGLE_CLIENT_ID;
const google = clientId ? new OAuth2Client(clientId) : null;

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  if (!google || !clientId) return NextResponse.json({ error: 'Google sign-in is not configured.' }, { status: 503 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid Google sign-in details.' }, { status: 400 });

  try {
    const ticket = await google.verifyIdToken({ idToken: parsed.data.credential, audience: clientId });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      return NextResponse.json({ error: 'Google account email is not verified.' }, { status: 401 });
    }

    const email = payload.email.toLowerCase().trim();
    const limit = await consumeCustomerAuthLimit('google-login', payload.sub, 10, 15 * 60 * 1000);
    if (!limit.allowed) return NextResponse.json({ error: 'Too many sign-in attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });

    await connectDB();
    let customer = await Customer.findOne({ googleSub: payload.sub });

    if (!customer) {
      if (await Customer.exists({ email })) {
        return NextResponse.json({ error: 'This email already has an account. Sign in using your existing method first.' }, { status: 409 });
      }

      if (!parsed.data.phone) {
        return NextResponse.json({ needsPhone: true, message: 'Enter your mobile number to finish creating your account.' }, { status: 200 });
      }

      const phone = normalizePhone(parsed.data.phone);
      if (!/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });

      if (await Customer.exists({ phone })) {
        return NextResponse.json({ error: 'This mobile number already belongs to an account. Sign in using that account first.' }, { status: 409 });
      }

      customer = await Customer.create({
        name: (payload.name || email.split('@')[0]).slice(0, 80),
        phone,
        email,
        googleSub: payload.sub,
        emailVerifiedAt: new Date()
      });
    }

    const response = NextResponse.json({
      ok: true,
      customer: { id: String(customer._id), name: customer.name, phone: customer.phone, email: customer.email }
    });
    await issueCustomerSession(String(customer._id), req.headers.get('user-agent') || '', response);
    return response;
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      return NextResponse.json({ error: 'This account is already registered. Sign in using your existing method.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Google sign-in is temporarily unavailable.' }, { status: 503 });
  }
}
