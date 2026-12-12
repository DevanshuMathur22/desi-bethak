import { NextRequest, NextResponse } from 'next/server';
import { clearCustomerCookie, revokeCustomerSession } from '@/lib/customer-auth/session';

export async function POST(req: NextRequest) {
  try {
    await revokeCustomerSession(req);
    const response = NextResponse.json({ ok: true });
    clearCustomerCookie(response);
    return response;
  } catch {
    return NextResponse.json({ error: 'Unable to sign out.' }, { status: 503 });
  }
}
