import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { sendCustomerOtp } from '@/lib/customer-auth/email';
import { consumeCustomerAuthLimit } from '@/lib/customer-auth/rate-limit';

const schema = z.object({ identifier: z.string().trim().min(3).max(254) });

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter your registered phone number or email.' }, { status: 400 });

  const raw = parsed.data.identifier;
  const identifier = raw.includes('@') ? raw.toLowerCase().trim() : raw.replace(/\D/g, '');
  const digits = identifier.replace(/\D/g, '');
  const phone = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;

  if (!identifier.includes('@') && !/^[6-9]\d{9}$/.test(phone)) {
    return NextResponse.json({ error: 'Enter a valid 10-digit mobile number or email.' }, { status: 400 });
  }

  try {
    const [minuteLimit, hourlyLimit] = await Promise.all([
      consumeCustomerAuthLimit('login-otp-minute', identifier, 1, 60 * 1000),
      consumeCustomerAuthLimit('login-otp-hour', identifier, 5, 60 * 60 * 1000)
    ]);

    if (!minuteLimit.allowed || !hourlyLimit.allowed) {
      const retry = Math.max(
        minuteLimit.allowed ? 0 : minuteLimit.retryAfterSeconds,
        hourlyLimit.allowed ? 0 : hourlyLimit.retryAfterSeconds
      );
      return NextResponse.json({ error: 'Please wait before requesting another code.' }, { status: 429, headers: { 'Retry-After': String(retry) } });
    }

    await connectDB();
    const customer = identifier.includes('@')
      ? await Customer.findOne({ email: identifier, emailVerifiedAt: { $ne: null } }).select('_id name phone email passwordHash').lean()
      : await Customer.findOne({ phone, emailVerifiedAt: { $ne: null } }).select('_id name phone email passwordHash').lean();

    console.info('[LOGIN_OTP_LOOKUP]', { found: !!customer, hasPassword: !!customer?.passwordHash, hasEmail: !!customer?.email });
    if (customer?.email) {
      await sendCustomerOtp(customer.phone, customer.email, 'login', customer.name);
      console.info('[LOGIN_OTP_SEND]', 'accepted by SMTP');
    }

    return NextResponse.json({ ok: true, message: 'If your account is eligible, a login code has been sent to its registered email address.' });
  } catch (error) {
    console.error('[LOGIN_OTP_ERROR]', error instanceof Error ? { name: error.name, message: error.message, code: (error as NodeJS.ErrnoException).code, command: (error as NodeJS.ErrnoException & { command?: string }).command, responseCode: (error as { responseCode?: number }).responseCode } : 'Unknown login OTP error');
    return NextResponse.json({ error: 'Email delivery is temporarily unavailable. Try again later.' }, { status: 503 });
  }
}
