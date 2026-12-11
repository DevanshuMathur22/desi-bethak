import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
const secret = new TextEncoder().encode(process.env.AUTH_SECRET || 'development-secret-change-before-deploying');
export async function createSession(sub: string) { return new SignJWT({ role: 'admin' }).setProtectedHeader({ alg: 'HS256' }).setSubject(sub).setIssuedAt().setExpirationTime('8h').sign(secret); }
export async function isAdmin() { const token = (await cookies()).get('admin_session')?.value; if (!token) return false; try { const { payload } = await jwtVerify(token, secret); return payload.role === 'admin'; } catch { return false; } }
