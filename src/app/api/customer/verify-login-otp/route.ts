import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Customer, OtpChallenge } from '@/lib/models';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { verifyOtpHash } from '@/lib/customer-auth/email';
import { consumeCustomerAuthLimit } from '@/lib/customer-auth/rate-limit';
import { issueCustomerSession } from '@/lib/customer-auth/session';

const schema = z.object({
  identifier: z.string().trim().min(3).max(254),
  code: z.string().regex(/^\d{6}$/)
});

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter your six-digit login code.' }, { status: 400 });

  const raw = parsed.data.identifier;
  const identifier = raw.includes('@') ? raw.toLowerCase().trim() : raw.replace(/\D/g, '');
  const digits = identifier.replace(/\D/g, '');
  const phone = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!identifier.includes('@') && !/^[6-9]\d{9}$/.test(phone)) {
    return NextResponse.json({ error: 'Invalid phone number or email.' }, { status: 400 });
  }

  let challengeId: unknown = null;
  let consumedAt: Date | null = null;

  try {
    const limit = await consumeCustomerAuthLimit('verify-login-otp', identifier, 10, 60 * 60 * 1000);
    if (!limit.allowed) return NextResponse.json({ error: 'Too many verification attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });

    await connectDB();
    const customer = identifier.includes('@')
      ? await Customer.findOne({ email: identifier, emailVerifiedAt: { $ne: null } })
      : await Customer.findOne({ phone, emailVerifiedAt: { $ne: null } });

    if (!customer?.passwordHash || !customer.email) {
      return NextResponse.json({ error: 'The login code is invalid or expired. Request a new code.' }, { status: 400 });
    }

    const now = new Date();
    const challenges = await OtpChallenge.find({
      phone: customer.phone, email: customer.email, purpose: 'login',
      consumedAt: { $exists: false },
      expiresAt: { $gt: now },
      attempts: { $lt: 5 }
    }).sort({ createdAt: -1 });

    if (!challenges.length) return NextResponse.json({ error: 'The login code is invalid or expired. Request a new code.' }, { status: 400 });

    const actual = Buffer.from(verifyOtpHash(customer.phone, customer.email, parsed.data.code), 'hex');
    const challenge = challenges.find(item => {
      const expected = Buffer.from(item.codeHash, 'hex');
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    });

    if (!challenge) {
      await OtpChallenge.updateMany(
        { _id: { $in: challenges.map(item => item._id) }, attempts: { $lt: 5 }, consumedAt: { $exists: false } },
        { $inc: { attempts: 1 } }
      );
      return NextResponse.json({ error: 'Incorrect login code.' }, { status: 400 });
    }

    consumedAt = new Date();
    const consumed = await OtpChallenge.updateOne(
      { _id: challenge._id, codeHash: challenge.codeHash, attempts: { $lt: 5 }, consumedAt: { $exists: false }, expiresAt: { $gt: consumedAt } },
      { $set: { consumedAt } }
    );
    if (!consumed.modifiedCount) return NextResponse.json({ error: 'The login code is no longer valid. Request a new code.' }, { status: 400 });
    challengeId = challenge._id;

    const response = NextResponse.json({ ok: true });
    try {
      await issueCustomerSession(String(customer._id), req.headers.get('user-agent') || '', response);
    } catch {
      await OtpChallenge.updateOne({ _id: challengeId, consumedAt }, { $unset: { consumedAt: 1 } }).catch(() => undefined);
      challengeId = null;
      return NextResponse.json({ error: 'OTP login is temporarily unavailable. You can retry your code.' }, { status: 503 });
    }

    await OtpChallenge.updateMany(
      { phone: customer.phone, email: customer.email, purpose: 'login', _id: { $ne: challengeId }, consumedAt: { $exists: false } },
      { $set: { consumedAt: new Date() } }
    ).catch(() => undefined);

    return response;
  } catch {
    if (challengeId && consumedAt) {
      await OtpChallenge.updateOne({ _id: challengeId, consumedAt }, { $unset: { consumedAt: 1 } }).catch(() => undefined);
    }
    return NextResponse.json({ error: 'OTP login is temporarily unavailable. You can retry your code.' }, { status: 503 });
  }
}
