'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, LogOut, MapPin, Package, UserRound, Plus, Pencil, Trash2, Star, X } from 'lucide-react';

type Customer = { id: string; name: string; phone: string; email?: string; emailVerifiedAt?: string };
type Address = { _id: string; label?: string; line1: string; line2?: string; city: string; pincode: string; landmark?: string; isDefault?: boolean };
type Order = { _id: string; orderId?: string; total?: number; status: string; paymentMethod?: string; paymentStatus?: string; fulfillment?: string; createdAt: string; items?: { name: string; quantity: number; total: number }[] };
type AccountData = { customer: Customer; addresses: Address[]; orders: Order[] };
type AddressForm = { label: string; line1: string; line2: string; city: string; pincode: string; landmark: string; isDefault: boolean };

const emptyAddress: AddressForm = { label: 'Home', line1: '', line2: '', city: '', pincode: '', landmark: '', isDefault: false };

export default function AccountPage() {
  const [data, setData] = useState<AccountData | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState('');
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [form, setForm] = useState<AddressForm>(emptyAddress);
  const router = useRouter();

  async function loadAccount() {
    const response = await fetch('/api/customer/me', { cache: 'no-store' });
    const result = await response.json();
    if (response.status === 401) {
      router.replace('/account/login');
      return;
    }
    if (!response.ok) throw new Error(result.error || 'Unable to load your account.');
    setData(result);
  }

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let loaded = false;
    async function refresh() {
      if (!active || inFlight || document.visibilityState === 'hidden') return;
      inFlight = true;
      try {
        const response = await fetch('/api/customer/me', { cache: 'no-store' });
        const result = await response.json();
        if (response.status === 401) {
          router.replace('/account/login');
          return;
        }
        if (!response.ok) throw new Error(result.error || 'Unable to load your account.');
        if (active) {
          setData(result);
          loaded = true;
          setError('');
        }
      } catch (err) {
        if (active && !loaded) setError(err instanceof Error ? err.message : 'Unable to load your account.');
      } finally {
        inFlight = false;
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 3000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router]);

  function startEdit(address?: Address) {
    setAddressFormOpen(true);
    setEditing(address?._id || '');
    setForm(address ? {
      label: address.label || '',
      line1: address.line1,
      line2: address.line2 || '',
      city: address.city,
      pincode: address.pincode,
      landmark: address.landmark || '',
      isDefault: Boolean(address.isDefault)
    } : { ...emptyAddress });
    setError('');
    setMessage('');
  }

  async function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(editing ? `/api/customer/addresses/${editing}` : '/api/customer/addresses', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save address.');
      setEditing('');
      setAddressFormOpen(false);
      setForm({ ...emptyAddress });
      await loadAccount();
      setMessage(editing ? 'Address updated.' : 'Address saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save address.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteAddress(id: string) {
    if (!window.confirm('Delete this saved address?')) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(`/api/customer/addresses/${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to delete address.');
      await loadAccount();
      if (editing === id) startEdit();
      setMessage('Address deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete address.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      const response = await fetch('/api/customer/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Unable to sign out.');
      router.replace('/account/login');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign out.');
      setBusy(false);
    }
  }

  if (error && !data) return <main className="checkoutEmpty"><p className="formError">{error}</p><Link href="/account/login" className="button buttonDark">Sign in <ArrowUpRight size={16}/></Link></main>;
  if (!data) return <main className="checkoutEmpty"><p>Loading your account…</p></main>;

  const { customer, addresses, orders } = data;

  return (
    <main className="checkoutPage">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="sectionKicker"><span>YOUR DESI BETHAK ACCOUNT</span></div>
        <button onClick={logout} disabled={busy} className="button buttonDark"><LogOut size={15}/>{busy ? 'Signing out…' : 'Sign out'}</button>
      </div>

      <header className="checkoutHeading">
        <h1>Welcome, <em>{customer.name.split(' ')[0]}.</em></h1>
        <p>Manage your profile, delivery addresses and orders.</p>
      </header>

      {error && <p className="formError mb-4" role="alert">{error}</p>}
      {message && <p className="mb-4 text-sm text-[#285343]" role="status">{message}</p>}

      <section className="grid gap-5 md:grid-cols-2">
        <article className="formSection">
          <div className="formSectionTitle"><UserRound size={19}/><div><h2>Your profile</h2><p>Personal account information</p></div></div>
          <div className="grid gap-3 text-sm">
            <p><strong>Name:</strong> {customer.name}</p>
            <p><strong>Mobile:</strong> {customer.phone}</p>
            <p><strong>Email:</strong> {customer.email || 'Not provided'}</p>
            <p><strong>Email verification:</strong> {customer.emailVerifiedAt ? 'Verified' : 'Pending verification'}</p>
          </div>
        </article>

        <article className="formSection">
          <div className="flex items-center justify-between gap-3">
            <div className="formSectionTitle"><MapPin size={19}/><div><h2>Saved addresses</h2><p>Your delivery locations</p></div></div>
            <button type="button" onClick={() => startEdit()} className="button buttonDark"><Plus size={15}/>Add</button>
          </div>

          {addresses.length ? addresses.map(address => (
            <div key={address._id} className="border-t border-[#142D25]/10 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{address.label || 'Delivery address'} {address.isDefault && <span className="text-xs text-[#A17B1D]"> · Default</span>}</strong>
                <div className="flex gap-3">
                  <button type="button" disabled={busy} onClick={() => startEdit(address)} aria-label="Edit address"><Pencil size={16}/></button>
                  <button type="button" disabled={busy} onClick={() => deleteAddress(address._id)} aria-label="Delete address"><Trash2 size={16}/></button>
                </div>
              </div>
              <p className="mt-1 text-[#78847A]">{[address.line1, address.line2, address.landmark, address.city, address.pincode].filter(Boolean).join(', ')}</p>
              {!address.isDefault && <button type="button" disabled={busy} onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  const response = await fetch(`/api/customer/addresses/${address._id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...address, isDefault: true })
                  });
                  const result = await response.json();
                  if (!response.ok) throw new Error(result.error || 'Unable to set default address.');
                  await loadAccount();
                  setMessage('Default address updated.');
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Unable to update address.');
                } finally {
                  setBusy(false);
                }
              }} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#285343]"><Star size={13}/> Set as default</button>}
            </div>
          )) : <p className="py-4 text-sm text-[#78847A]">No saved addresses yet. Add your first delivery address.</p>}

          {addressFormOpen ? (
            <form onSubmit={saveAddress} className="mt-4 grid gap-3 border-t border-[#142D25]/10 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{editing ? 'Edit address' : 'New address'}</h3>
                <button type="button" onClick={() => { setAddressFormOpen(false); setEditing(''); }} aria-label="Close address form"><X size={17}/></button>
              </div>
              <label>Address label<input required maxLength={40} value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} placeholder="Home, Work, etc."/></label>
              <label>House number / Street<input required minLength={3} maxLength={160} value={form.line1} onChange={e => setForm({ ...form, line1: e.target.value })} placeholder="House, building, street"/></label>
              <label>Area / Locality<input maxLength={160} value={form.line2} onChange={e => setForm({ ...form, line2: e.target.value })} placeholder="Area or neighbourhood"/></label>
              <div className="grid grid-cols-2 gap-3">
                <label>City<input required minLength={2} maxLength={80} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })}/></label>
                <label>PIN code<input required inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={form.pincode} onChange={e => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} placeholder="6 digits"/></label>
              </div>
              <label>Landmark<input maxLength={120} value={form.landmark} onChange={e => setForm({ ...form, landmark: e.target.value })} placeholder="Optional"/></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isDefault} onChange={e => setForm({ ...form, isDefault: e.target.checked })}/> Set as default address</label>
              <div className="flex gap-2">
                <button disabled={busy} className="button buttonDark">{busy ? 'Saving…' : editing ? 'Save changes' : 'Save address'}</button>
                <button type="button" disabled={busy} onClick={() => { setAddressFormOpen(false); setEditing(''); }} className="button">Cancel</button>
              </div>
            </form>
          ) : null}
        </article>
      </section>

      <section className="mt-8">
        <div className="sectionHeader">
          <div><div className="sectionKicker"><span>YOUR ORDER HISTORY</span></div><h2>Past <em>orders.</em></h2></div>
          <Link href="/menu" className="textLink">Explore menu <ArrowUpRight size={15}/></Link>
        </div>
        {orders.length ? (
          <div className="grid gap-4">
            {orders.map(order => (
              <article key={order._id} className="formSection">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><strong>{order.orderId || `Order ${order._id.slice(-6)}`}</strong><p className="mt-1 text-xs text-[#78847A]">{new Date(order.createdAt).toLocaleDateString('en-IN')}</p></div>
                  <span className="status">{order.status.replaceAll('_', ' ')}</span>
                </div>
                <div className="mt-4 flex flex-wrap justify-between gap-3 border-t border-[#142D25]/10 pt-3 text-sm">
                  <span>{order.items?.length || 0} items · {order.fulfillment || 'Order'}</span>
                  <strong>₹{(order.total || 0).toLocaleString('en-IN')}</strong>
                </div>
                <p className="mt-2 text-xs text-[#78847A]">Payment: {order.paymentMethod || '—'} · {order.paymentStatus || '—'}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="formSection text-center">
            <Package className="mx-auto mb-3 text-[#A17B1D]" size={28}/>
            <h3 className="font-serif text-xl text-[#142D25]">No verified orders yet</h3>
            <p className="my-3 text-sm text-[#78847A]">Orders placed while signed in will appear here once account ownership is verified.</p>
            <Link href="/menu" className="button buttonDark">Browse the menu <ArrowUpRight size={15}/></Link>
          </div>
        )}
      </section>
    </main>
  );
}
