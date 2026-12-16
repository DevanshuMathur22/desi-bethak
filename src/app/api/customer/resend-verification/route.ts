import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { sendRegistrationOtp } from '@/lib/customer-auth/email';
import { consumeCustomerAuthLimit } from '@/lib/customer-auth/rate-limit';

const schema = z.object({
  phone: z.string().trim().min(10).max(16),
  email: z.string().trim().email().max(254)
});

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter your registered phone and email.' }, { status: 400 });

  const digits = parsed.data.phone.replace(/\D/g, '');
  const phone = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  const email = parsed.data.email.toLowerCase().trim();

  if (!/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: 'Invalid mobile number.' }, { status: 400 });

  try {
    const [minuteLimit, hourlyLimit] = await Promise.all([
      consumeCustomerAuthLimit('resend-verification-minute', `${phone}:${email}`, 1, 60 * 1000),
      consumeCustomerAuthLimit('resend-verification-hour', `${phone}:${email}`, 5, 60 * 60 * 1000)
    ]);

    if (!minuteLimit.allowed || !hourlyLimit.allowed) {
      const retry = Math.max(
        minuteLimit.allowed ? 0 : minuteLimit.retryAfterSeconds,
        hourlyLimit.allowed ? 0 : hourlyLimit.retryAfterSeconds
      );
      return NextResponse.json({ error: 'Please wait before requesting another code.' }, { status: 429, headers: { 'Retry-After': String(retry) } });
    }

    await connectDB();
    const customer = await Customer.findOne({ phone, email, emailVerifiedAt: null }).select('_id').lean();

    if (customer) await sendRegistrationOtp(phone, email);

    return NextResponse.json({ ok: true, message: 'If the account is eligible, a new verification code has been sent.' });
  } catch {
    return NextResponse.json({ error: 'Email delivery is temporarily unavailable. Try again later.' }, { status: 503 });
  }
}
