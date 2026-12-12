import { createHash, randomBytes } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Customer, CustomerSession } from '@/lib/models';

const COOKIE = 'customer_session';
const MAX_AGE = 30 * 24 * 60 * 60;
const hash = (value: string) => createHash('sha256').update(value).digest('hex');

export async function issueCustomerSession(customerId: string, userAgent: string, response: NextResponse) {
  await connectDB();
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + MAX_AGE * 1000);
  await CustomerSession.create({ customer: customerId, tokenHash: hash(token), expiresAt, userAgent });
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE
  });
}

export async function getCustomerSession(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  await connectDB();
  const session = await CustomerSession.findOne({
    tokenHash: hash(token),
    $or: [{ revokedAt: null }, { revokedAt: { $exists: false } }],
    expiresAt: { $gt: new Date() }
  }).lean();
  if (!session) return null;
  const customer = await Customer.findById(session.customer)
    .select('_id name phone email emailVerifiedAt')
    .lean();

  if (!customer?.emailVerifiedAt) {
    await CustomerSession.updateOne(
      { _id: session._id, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } }
    );
    return null;
  }

  return { customer, session };
}

export async function revokeCustomerSession(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) return;
  await connectDB();
  await CustomerSession.updateOne(
    { tokenHash: hash(token), $or: [{ revokedAt: null }, { revokedAt: { $exists: false } }] },
    { $set: { revokedAt: new Date() } }
  );
}

export function clearCustomerCookie(response: NextResponse) {
  response.cookies.set(COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
}
