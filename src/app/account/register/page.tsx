'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, UserRoundPlus } from 'lucide-react';

export default function CustomerRegister() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm(current => ({ ...current, [field]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch('/api/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Registration is unavailable.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration is unavailable.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="loginPage">
      <section className="loginCard">
        <Link href="/" className="brand">
          <span className="brandMark">DB</span>
          <span><b>DESI BETHAK</b><small>CREATE YOUR ACCOUNT</small></span>
        </Link>
        <div className="loginIcon"><UserRoundPlus /></div>
        <h1>Join the <em>table.</em></h1>
        <p>Create an account to manage your profile, addresses and orders.</p>

        {submitted ? (
          <div className="whatsappNote">Your registration request has been received.</div>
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

        <p className="loginFoot">Email verification is required before an account can be activated. Registration is temporarily unavailable until email delivery is configured.</p>
        <p className="loginFoot">Already registered? <Link href="/account/login" className="font-bold text-[#1D4033] underline">Sign in</Link></p>
      </section>
    </main>
  );
}
