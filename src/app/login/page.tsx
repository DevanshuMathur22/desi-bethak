'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { ArrowUpRight, LockKeyhole, MailCheck } from 'lucide-react';

type GoogleCredential = { credential: string };
type GoogleWindow = Window & {
  google?: {
    accounts: {
      id: {
        initialize: (options: { client_id: string; callback: (response: GoogleCredential) => void }) => void;
        renderButton: (element: HTMLElement, options: { theme: string; size: string; width: number; text: string }) => void;
      };
    };
  };
};

export default function CustomerLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'password' | 'request-otp' | 'verify-otp'>('password');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [googleCredential, setGoogleCredential] = useState('');
  const [googlePhone, setGooglePhone] = useState('');
  const [needsPhone, setNeedsPhone] = useState(false);
  const router = useRouter();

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

  async function completeGoogleLogin(credential: string, phone?: string) {
    setBusy(true);
    setError('');
    try {
      const data = await request('/api/customer/google', { credential, ...(phone ? { phone } : {}) });
      if (data.needsPhone) {
        setGoogleCredential(credential);
        setNeedsPhone(true);
        setNotice(data.message);
        return;
      }
      setGoogleCredential('');
      router.replace('/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!googleReady) return;
    const googleWindow = window as GoogleWindow;
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const target = document.getElementById('google-signin-button');
    if (!clientId || !googleWindow.google || !target) {
      setError('Google sign-in is not configured correctly.');
      return;
    }
    googleWindow.google.accounts.id.initialize({
      client_id: clientId,
      callback: response => void completeGoogleLogin(response.credential)
    });
    target.innerHTML = '';
    googleWindow.google.accounts.id.renderButton(target, { theme: 'outline', size: 'large', width: 320, text: 'continue_with' });
  }, [googleReady]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await request('/api/auth/unified-login', { identifier, password });
      router.replace(data.redirect);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function sendOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await request('/api/customer/request-login-otp', { identifier });
      setMode('verify-otp');
      setNotice(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send login code.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await request('/api/customer/verify-login-otp', { identifier, code });
      router.replace('/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify login code.');
    } finally {
      setBusy(false);
    }
  }

  async function finishGoogleRegistration(e: React.FormEvent) {
    e.preventDefault();
    if (!googleCredential) return;
    await completeGoogleLogin(googleCredential, googlePhone);
  }

  return (
    <main className="loginPage">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={() => setGoogleReady(true)} />
      <section className="loginCard">
        <Link href="/" className="brand">
          <span className="brandMark">DB</span>
          <span><b>DESI BETHAK</b><small>YOUR TABLE. YOUR ACCOUNT.</small></span>
        </Link>
        <div className="loginIcon">{mode === 'verify-otp' ? <MailCheck /> : <LockKeyhole />}</div>
        <h1>{needsPhone ? <>Complete your <em>account.</em></> : mode === 'verify-otp' ? <>Verify your <em>login.</em></> : <>Welcome <em>back.</em></>}</h1>
        <p>{needsPhone ? 'Enter your mobile number to finish creating your account.' : mode === 'verify-otp' ? 'Enter the six-digit code sent to your registered email address.' : 'Sign in to view your profile, addresses and orders.'}</p>

        {needsPhone ? (
          <form onSubmit={finishGoogleRegistration}>
            <label>Indian mobile number
              <input value={googlePhone} onChange={e => setGooglePhone(e.target.value)} required inputMode="tel" autoComplete="tel" placeholder="Enter 10-digit mobile number" />
            </label>
            {notice && <div className="whatsappNote">{notice}</div>}
            {error && <div className="formError">{error}</div>}
            <button className="button buttonDark full" disabled={busy || !googleCredential}>
              {busy ? 'Creating account…' : 'Continue'} <ArrowUpRight size={16} />
            </button>
            <button type="button" className="button full" disabled={busy} onClick={() => { setNeedsPhone(false); setGoogleCredential(''); setGooglePhone(''); setError(''); setNotice(''); }}>Back to sign in</button>
          </form>
        ) : mode === 'password' ? (
          <>
            <div id="google-signin-button" className="flex justify-center min-h-10 mb-4" />
            <div className="text-center text-sm text-gray-500 mb-4">OR SIGN IN WITH EMAIL OR PHONE</div>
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
              <button type="button" className="button full" disabled={busy || !identifier.trim()} onClick={() => { setError(''); setNotice(''); setMode('request-otp'); }}>
                Login with OTP via Email
              </button>
            </form>
          </>
        ) : mode === 'request-otp' ? (
          <form onSubmit={sendOtp}>
            <label>Registered phone number or email
              <input value={identifier} onChange={e => setIdentifier(e.target.value)} required autoComplete="username" placeholder="Enter phone or email" />
            </label>
            {error && <div className="formError">{error}</div>}
            <button className="button buttonDark full" disabled={busy || !identifier.trim()}>
              {busy ? 'Sending code…' : 'Send login code'} <ArrowUpRight size={16} />
            </button>
            <button type="button" className="button full" disabled={busy} onClick={() => { setMode('password'); setError(''); }}>Back to password login</button>
          </form>
        ) : (
          <form onSubmit={verifyOtp}>
            <label>Six-digit login code
              <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required minLength={6} maxLength={6} placeholder="Enter verification code" />
            </label>
            {error && <div className="formError">{error}</div>}
            {notice && <div className="whatsappNote">{notice}</div>}
            <button className="button buttonDark full" disabled={busy || code.length !== 6}>
              {busy ? 'Verifying…' : 'Verify & Sign In'} <ArrowUpRight size={16} />
            </button>
            <button type="button" className="button full" disabled={busy} onClick={() => { setMode('request-otp'); setCode(''); setError(''); setNotice(''); }}>Request another code</button>
            <button type="button" className="button full" disabled={busy} onClick={() => { setMode('password'); setCode(''); setError(''); setNotice(''); }}>Back to password login</button>
          </form>
        )}

        <p className="loginFoot">New to Desi Bethak? <Link href="/account/register" className="font-bold text-[#1D4033] underline">Create an account</Link></p>
      </section>
    </main>
  );
}
