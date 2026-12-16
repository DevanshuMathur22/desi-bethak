'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';

export default function AdminSetup() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, setupSecret })
      });
      const data = await res.json();
      if (!res.ok) throw new Error([data.error || 'Admin setup failed', ...(data.fields || []).map((f: {field:string;message:string}) => `${f.field}: ${f.message}`)].join(' — '));
      router.replace('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin setup failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="loginPage">
      <div className="loginCard">
        <Link href="/" className="brand">
          <span className="brandMark">DB</span>
          <span><b>DESI BETHAK</b><small>THE TEAM’S TABLE</small></span>
        </Link>
        <div className="loginIcon"><ShieldCheck /></div>
        <h1>Create <em>admin.</em></h1>
        <p>Set up the initial restaurant administrator account.</p>
        <form onSubmit={submit}>
          <label>Full name<input required minLength={2} maxLength={80} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>
          <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label>
          <label>Password<input type="password" required minLength={12} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" /></label>
          <label>One-time setup secret<input type="password" required value={setupSecret} onChange={e => setSetupSecret(e.target.value)} autoComplete="off" /></label>
          {error && <div className="formError">{error}</div>}
          <button className="button buttonDark full" disabled={busy}>{busy ? 'Creating account…' : 'Create admin'} <ArrowUpRight size={16} /></button>
        </form>
        <small className="loginFoot">This setup can only be completed once.</small>
      </div>
    </div>
  );
}
