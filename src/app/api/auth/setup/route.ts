import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { Admin, Settings } from '@/lib/models';
import { createSession } from '@/lib/auth';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
  setupSecret: z.string().min(32).max(256)
});

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Validation failed', fields: parsed.error.issues.map(issue => ({ field: issue.path.join('.'), message: issue.message })) }, { status: 400 });

  const configuredSecret = process.env.ADMIN_SETUP_SECRET;
  if (!configuredSecret) return NextResponse.json({ error: 'Admin setup is not configured' }, { status: 503 });

  const supplied = Buffer.from(parsed.data.setupSecret);
  const expected = Buffer.from(configuredSecret);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return NextResponse.json({ error: 'Invalid setup secret' }, { status: 403 });
  }

  let claimed = false;
  try {
    await connectDB();
    if (await Admin.exists({}) || await Settings.exists({ key: 'admin_setup_completed' })) {
      return NextResponse.json({ error: 'Admin setup has already been completed' }, { status: 409 });
    }

    await Settings.create({ key: 'admin_setup_completed', value: true });
    claimed = true;

    const email = parsed.data.email.toLowerCase();
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await Admin.create({ name: parsed.data.name, email, passwordHash, role: 'admin' });

    const res = NextResponse.json({ ok: true });
    res.cookies.set('admin_session', await createSession(email), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60
    });
    return res;
  } catch {
    if (claimed) {
      try {
        if (!(await Admin.exists({}))) await Settings.deleteOne({ key: 'admin_setup_completed' });
      } catch {}
    }
    return NextResponse.json({ error: 'Admin setup failed. Check server configuration and try again.' }, { status: 503 });
  }
}
