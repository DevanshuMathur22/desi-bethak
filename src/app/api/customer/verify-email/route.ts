import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Customer, OtpChallenge } from '@/lib/models';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { verifyOtpHash } from '@/lib/customer-auth/email';
import { consumeCustomerAuthLimit } from '@/lib/customer-auth/rate-limit';

const schema = z.object({
  phone: z.string().trim().min(10).max(16),
  email: z.string().trim().email().max(254),
  code: z.string().regex(/^\d{6}$/)
});

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter the six-digit verification code.' }, { status: 400 });

  const digits = parsed.data.phone.replace(/\D/g, '');
  const phone = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  const email = parsed.data.email.toLowerCase().trim();
  if (!/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: 'Invalid mobile number.' }, { status: 400 });

  let challengeId: unknown = null;
  let consumedAt: Date | null = null;
  let verificationCommitted = false;

  try {
    const limit = await consumeCustomerAuthLimit('verify-email', `${phone}:${email}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) return NextResponse.json({ error: 'Too many verification attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });

    await connectDB();
    const now = new Date();
    const challenges = await OtpChallenge.find({
      phone, email, purpose: 'registration',
      consumedAt: { $exists: false },
      expiresAt: { $gt: now },
      attempts: { $lt: 5 }
    }).sort({ createdAt: -1 });

    if (!challenges.length) return NextResponse.json({ error: 'The code has expired or is no longer valid. Request a new code.' }, { status: 400 });

    const actual = Buffer.from(verifyOtpHash(phone, email, parsed.data.code), 'hex');
    const challenge = challenges.find(item => {
      const expected = Buffer.from(item.codeHash, 'hex');
      return expected.length === actual.length && timingSafeEqual(expected, actual);
    });

    if (!challenge) {
      await OtpChallenge.updateMany(
        { _id: { $in: challenges.map(item => item._id) }, attempts: { $lt: 5 }, consumedAt: { $exists: false } },
        { $inc: { attempts: 1 } }
      );
      return NextResponse.json({ error: 'Incorrect verification code.' }, { status: 400 });
    }

    consumedAt = new Date();
    const consumed = await OtpChallenge.updateOne(
      { _id: challenge._id, codeHash: challenge.codeHash, attempts: { $lt: 5 }, consumedAt: { $exists: false }, expiresAt: { $gt: consumedAt } },
      { $set: { consumedAt } }
    );
    if (!consumed.modifiedCount) return NextResponse.json({ error: 'The code is no longer valid. Request a new code.' }, { status: 400 });
    challengeId = challenge._id;

    const updated = await Customer.updateOne(
      { phone, email, emailVerifiedAt: null },
      { $set: { emailVerifiedAt: new Date() } }
    );
    const alreadyVerified = updated.modifiedCount === 0 && await Customer.exists({ phone, email, emailVerifiedAt: { $ne: null } });

    if (!updated.modifiedCount && !alreadyVerified) {
      await OtpChallenge.updateOne({ _id: challengeId, consumedAt }, { $unset: { consumedAt: 1 } });
      challengeId = null;
      return NextResponse.json({ error: 'Customer verification could not be completed.' }, { status: 409 });
    }

    verificationCommitted = true;
    await OtpChallenge.updateMany(
      { phone, email, purpose: 'registration', _id: { $ne: challengeId }, consumedAt: { $exists: false } },
      { $set: { consumedAt: new Date() } }
    ).catch(() => undefined);

    return NextResponse.json({ ok: true, message: 'Email verified. You can now sign in.' });
  } catch {
    if (!verificationCommitted && challengeId && consumedAt) {
      await OtpChallenge.updateOne({ _id: challengeId, consumedAt }, { $unset: { consumedAt: 1 } }).catch(() => undefined);
    }
    return NextResponse.json({ error: 'Verification is temporarily unavailable. You can retry your code.' }, { status: 503 });
  }
}
