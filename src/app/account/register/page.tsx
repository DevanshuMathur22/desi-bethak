'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, UserRoundPlus, MailCheck } from 'lucide-react';

export default function CustomerRegister() {
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '', confirmPassword: '' });
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [verified, setVerified] = useState(false);
  const [notice, setNotice] = useState('');

  function update(field: keyof typeof form, value: string) {
    setForm(current => ({ ...current, [field]: value }));
  }

  async function request(path: string, body: object) {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request could not be completed.');
    return data;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await request('/api/customer/register', form);
      setSubmitted(true);
      setNotice('A six-digit verification code has been sent to your email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration is unavailable.');
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await request('/api/customer/verify-email', { phone: form.phone, email: form.email, code });
      setVerified(true);
      setNotice(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const data = await request('/api/customer/resend-verification', { phone: form.phone, email: form.email });
      setNotice(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend the code.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="loginPage">
      <section className="loginCard">
        <Link href="/" className="brand">
          <span className="brandMark">DB</span>
          <span><b>DESI BETHAK</b><small>{verified ? 'EMAIL VERIFIED' : submitted ? 'VERIFY YOUR EMAIL' : 'CREATE YOUR ACCOUNT'}</small></span>
        </Link>
        <div className="loginIcon">{submitted ? <MailCheck /> : <UserRoundPlus />}</div>
        <h1>{verified ? <>You’re <em>verified.</em></> : submitted ? <>Check your <em>email.</em></> : <>Join the <em>table.</em></>}</h1>
        <p>{verified ? 'Your account is active. You can now sign in.' : submitted ? `Enter the six-digit code sent to ${form.email}.` : 'Create an account to manage your profile, addresses and orders.'}</p>

        {verified ? (
          <Link href="/account/login" className="button buttonDark full">Continue to sign in <ArrowUpRight size={16} /></Link>
        ) : submitted ? (
          <form onSubmit={verify}>
            <label>Six-digit verification code
              <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required minLength={6} maxLength={6} placeholder="Enter verification code" />
            </label>
            {error && <div className="formError">{error}</div>}
            {notice && <div className="whatsappNote">{notice}</div>}
            <button className="button buttonDark full" disabled={busy || code.length !== 6}>
              {busy ? 'Verifying…' : 'Verify email'} <ArrowUpRight size={16} />
            </button>
            <button type="button" className="button full" disabled={busy} onClick={resend}>Resend verification code</button>
          </form>
        ) : (
          <form onSubmit={submit}>
            <label>Full name
              <input value={form.name} onChange={e => update('name', e.target.value)} required minLength={2} maxLength={80} autoComplete="name" placeholder="Your full name" />
            </label>
            <label>Mobile number
              <input type="tel" value={form.phone} onChange={e => update('phone', e.target.value)} required minLength={10} maxLength={16} autoComplete="tel" placeholder="Your mobile number" />
            </label>
            <label>Email address
              <input type="email" value={form.email} onChange={e => update('email', e.target.value)} required maxLength={254} autoComplete="email" placeholder="you@example.com" />
            </label>
            <label>Password
              <input type="password" value={form.password} onChange={e => update('password', e.target.value)} required minLength={8} maxLength={128} autoComplete="new-password" placeholder="At least 8 characters" />
            </label>
            <label>Confirm password
              <input type="password" value={form.confirmPassword} onChange={e => update('confirmPassword', e.target.value)} required minLength={8} maxLength={128} autoComplete="new-password" placeholder="Re-enter your password" />
            </label>
            {error && <div className="formError">{error}</div>}
            <button className="button buttonDark full" disabled={busy}>
              {busy ? 'Submitting…' : 'Create account'} <ArrowUpRight size={16} />
            </button>
          </form>
        )}

        <p className="loginFoot">Email verification is required before you can sign in.</p>
        <p className="loginFoot">Already registered? <Link href="/account/login" className="font-bold text-[#1D4033] underline">Sign in</Link></p>
      </section>
    </main>
  );
}
