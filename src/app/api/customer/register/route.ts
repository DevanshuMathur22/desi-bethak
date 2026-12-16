import { NextRequest, NextResponse } from 'next/server';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';
import { consumeCustomerAuthLimit } from '@/lib/customer-auth/rate-limit';
import { sendRegistrationOtp } from '@/lib/customer-auth/email';

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(16),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128)
}).refine(d => d.password === d.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.'
});

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' }, { status: 400 });

  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  const email = d.email.toLowerCase().trim();
  if (!/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });

  try {
    const [phoneLimit, emailLimit] = await Promise.all([
      consumeCustomerAuthLimit('register-phone', phone, 3, 60 * 60 * 1000),
      consumeCustomerAuthLimit('register-email', email, 3, 60 * 60 * 1000)
    ]);

    if (!phoneLimit.allowed || !emailLimit.allowed) {
      const retryAfter = Math.max(phoneLimit.allowed ? 0 : phoneLimit.retryAfterSeconds, emailLimit.allowed ? 0 : emailLimit.retryAfterSeconds);
      return NextResponse.json({ error: 'Too many registration attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });
    }

    await connectDB();
    const existingPhone = await Customer.findOne({ phone });
    if (existingPhone) {
      if (existingPhone.email === email && !existingPhone.emailVerifiedAt && existingPhone.passwordHash && await bcrypt.compare(d.password, existingPhone.passwordHash)) {
        await sendRegistrationOtp(phone, email, existingPhone.name);
        return NextResponse.json({ ok: true, status: 'pending_verification', message: 'A new verification code has been sent to your email address.' });
      }
      return NextResponse.json({ error: 'This mobile number is already associated with a customer record. Contact support to verify ownership.' }, { status: 409 });
    }

    if (await Customer.exists({ email })) return NextResponse.json({ error: 'This email address is already registered.' }, { status: 409 });

    const passwordHash = await bcrypt.hash(d.password, 12);
    await Customer.create({ name: d.name, phone, email, passwordHash, emailVerifiedAt: null });
    await sendRegistrationOtp(phone, email, d.name);

    return NextResponse.json({ ok: true, status: 'pending_verification', message: 'A verification code has been sent to your email address.' }, { status: 201 });
  } catch (error) {
    console.error('[CUSTOMER_REGISTER_ERROR]', error instanceof Error ? { name: error.name, message: error.message, code: (error as NodeJS.ErrnoException).code, command: (error as NodeJS.ErrnoException & { command?: string }).command, responseCode: (error as { responseCode?: number }).responseCode } : 'Unknown registration error');
    return NextResponse.json({ error: 'Registration could not be completed. Please try again or request a new verification code.' }, { status: 503 });
  }
}
