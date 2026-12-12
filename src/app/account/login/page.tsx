'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';

export default function CustomerLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to sign in.');
      router.replace('/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="loginPage">
      <section className="loginCard">
        <Link href="/" className="brand">
          <span className="brandMark">DB</span>
          <span><b>DESI BETHAK</b><small>YOUR TABLE. YOUR ACCOUNT.</small></span>
        </Link>
        <div className="loginIcon"><LockKeyhole /></div>
        <h1>Welcome <em>back.</em></h1>
        <p>Sign in to view your profile, addresses and orders.</p>
        <form onSubmit={submit}>
          <label>Phone number or email
            <input value={identifier} onChange={e => setIdentifier(e.target.value)} required autoComplete="username" placeholder="Enter phone or email" />
          </label>
          <label>Password
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter your password" />
          </label>
          {error && <div className="formError">{error}</div>}
          <button className="button buttonDark full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'} <ArrowUpRight size={16} />
          </button>
        </form>
        <p className="loginFoot">Email OTP login is not available yet because email delivery has not been configured.</p>
        <p className="loginFoot">New to Desi Bethak? <Link href="/account/register" className="font-bold text-[#1D4033] underline">Create an account</Link></p>
      </section>
    </main>
  );
}
