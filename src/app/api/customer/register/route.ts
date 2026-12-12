import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { Customer } from '@/lib/models';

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
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' }, { status: 400 });
  }

  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  const email = d.email.toLowerCase().trim();

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });
  }

  try {
    await connectDB();

    if (await Customer.exists({ phone })) {
      return NextResponse.json({ error: 'This mobile number is already associated with a customer record. Contact support to verify ownership.' }, { status: 409 });
    }

    if (await Customer.exists({ email })) {
      return NextResponse.json({ error: 'This email address is already registered.' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(d.password, 12);
    await Customer.create({
      name: d.name,
      phone,
      email,
      passwordHash,
      emailVerifiedAt: null
    });

    return NextResponse.json({
      ok: true,
      status: 'pending_verification',
      message: 'Your account details are saved. Email verification will be available after email delivery is configured.'
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Registration could not be completed. Please try again.' }, { status: 503 });
  }
}
