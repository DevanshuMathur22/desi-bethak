import { NextRequest, NextResponse } from 'next/server';
import { isSameOriginRequest } from '@/lib/customer-auth/origin';
import { clearCustomerCookie, revokeCustomerSession } from '@/lib/customer-auth/session';

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  try {
    await revokeCustomerSession(req);
    const response = NextResponse.json({ ok: true });
    clearCustomerCookie(response);
    return response;
  } catch {
    return NextResponse.json({ error: 'Unable to sign out.' }, { status: 503 });
  }
}
