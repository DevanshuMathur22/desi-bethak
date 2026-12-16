import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { Admin } from '@/lib/models';
import { createSession } from '@/lib/auth';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email and password' }, { status: 400 });

  try {
    await connectDB();
    const email = parsed.data.email.toLowerCase();
    const admin = await Admin.findOne({ email });
    if (!admin || admin.active===false || !(await bcrypt.compare(parsed.data.password, admin.passwordHash))) {
      return NextResponse.json({ error: 'Email or password is incorrect' }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true, mustChangePassword: !!admin.mustChangePassword });
    res.cookies.set('admin_session', await createSession(email), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Sign in is temporarily unavailable' }, { status: 503 });
  }
}
