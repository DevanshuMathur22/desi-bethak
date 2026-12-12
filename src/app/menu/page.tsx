'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Search, Plus, Minus, UtensilsCrossed, ArrowUpRight, X, Sparkles, ShoppingBag } from 'lucide-react';
import { Item, useCart } from '@/components/CartProvider';

type Category = { _id: string; name: string; slug: string };

export default function MenuPage() {
  const [products, setProducts] = useState<Item[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Item | null>(null);
  const [cartNotice, setCartNotice] = useState('');
  const { count, subtotal, items, add, set } = useCart();

  useEffect(() => {
    fetch('/api/menu')
      .then(r => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(d => {
        setProducts(d.products.map((p: Item & { id?: string }) => ({ ...p, _id: p._id || p.id || p.name })));
        setCats(d.categories);
      })
      .catch(() => setError('Our menu is taking a little break. Please try again soon.'))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(
    () => products.filter(p =>
      (cat === 'all' || p.category?.slug === cat) &&
      p.name.toLowerCase().includes(q.toLowerCase())
    ),
    [products, cat, q]
  );

  const featured = shown.filter(p => p.featured);
  const regular = shown.filter(p => !p.featured);
  const featuredNames = ['Desi Bethak Special', 'Paneer Butter Masala', 'Afghani Momos'];
  const orderedFeatured = featuredNames
    .map(name => featured.find(p => p.name === name))
    .filter((p): p is Item => Boolean(p));
  const isOverview = cat === 'all' && !q.trim();
  const categoryCounts = cats.map(c => {
    const categoryProducts = products.filter(p => p.category?.slug === c.slug);
    return { ...c, count: categoryProducts.length, image: categoryProducts.find(p => p.image)?.image };
  });

  useEffect(() => {
    if (!cartNotice) return;
    const timer = window.setTimeout(() => setCartNotice(''), 2200);
    return () => window.clearTimeout(timer);
  }, [cartNotice]);

  return (
    <main className="min-h-screen bg-[#142D25] px-4 py-6 pb-28 text-[#F0EBDD] md:px-8 md:py-9">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#285343] pb-5 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-[9px] font-semibold tracking-[0.25em] text-[#E5B83F]">THE DESI BETHAK MENU</p>
            <h1 className="font-serif text-3xl tracking-tight md:text-4xl">Find your <i>favourite.</i></h1>
          </div>
          <label className="flex w-full items-center gap-3 border-b border-[#789184] pb-2.5 md:max-w-xs">
            <Search size={17} className="text-[#E5B83F]" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search dishes..." aria-label="Search menu" className="w-full bg-transparent text-sm outline-none placeholder:text-[#D0D8D0]" />
            {q && <button onClick={() => setQ('')} aria-label="Clear search"><X size={15} /></button>}
          </label>
        </div>

        {!isOverview && (
          <div className="sticky top-16 z-30 lg:top-[72px] -mx-4 mb-6 border-y border-[#789184]/40 bg-[#142D25]/95 px-4 py-3 backdrop-blur-md md:mx-0 md:rounded-md md:border md:px-3">
            <div className="flex snap-x gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button onClick={() => setCat('all')} className="shrink-0 rounded-full border border-[#E5B83F] bg-[#E5B83F] px-4 py-2 text-[11px] font-semibold text-[#142D25]">All categories</button>
              {cats.map(c => (
                <button key={c.slug} onClick={() => setCat(c.slug)} aria-pressed={cat === c.slug} className={`shrink-0 rounded-full border px-4 py-2 text-[11px] transition ${cat === c.slug ? 'border-[#E5B83F] bg-[#E5B83F] font-semibold text-[#142D25]' : 'border-[#789184] text-[#F0EBDD] hover:border-[#E5B83F]'}`}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {!isOverview && (
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[9px] font-semibold tracking-[0.2em] text-[#E5B83F]">{cat === 'all' ? 'ALL DISHES' : cats.find(c => c.slug === cat)?.name?.toUpperCase()}</p>
            {!loading && !error && <p className="text-[11px] text-[#E5B83F]">{shown.length} dishes</p>}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-sm bg-[#1D4033]" />)}</div>
        ) : error ? (
          <div className="py-16 text-center"><p className="font-serif text-xl">{error}</p><button onClick={() => location.reload()} className="mt-4 underline">Try again</button></div>
        ) : isOverview ? (
          <div className="space-y-10">
            <section>
              <div className="mb-5 flex items-end justify-between">
                <div>
                  <p className="text-[9px] font-semibold tracking-[0.22em] text-[#E5B83F]">BROWSE BY CATEGORY</p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl">What are you craving?</h2>
                </div>
                <span className="text-[10px] text-[#C3D0C3]">{products.length} dishes</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {categoryCounts.map(c => (
                  <button key={c.slug} onClick={() => setCat(c.slug)} className="group relative min-h-44 overflow-hidden rounded-md border border-[#789184] bg-[#1D4033] text-left text-[#F0EBDD] transition hover:-translate-y-1 hover:border-[#E5B83F] hover:shadow-xl sm:min-h-52">
                    {c.image ? <Image src={c.image} alt={c.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="absolute inset-0 flex items-center justify-center text-[#E5B83F]/50"><UtensilsCrossed size={38} strokeWidth={1.2} /></div>}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101D18] via-[#101D18]/25 to-black/5" />
                    <span className="absolute right-3 top-3 rounded-full bg-[#F0EBDD]/95 px-2.5 py-1 text-[10px] font-semibold text-[#142D25]">{c.count} dishes</span>
                    <span className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                      <span className="block font-serif text-lg font-semibold sm:text-xl">{c.name}</span>
                      <span className="mt-1 block line-clamp-1 text-[10px] text-[#E5E1D4]">{products.filter(p => p.category?.slug === c.slug).slice(0, 2).map(p => p.name).join(' · ') || 'Explore our menu'}</span>
                      <span className="mt-3 flex items-center justify-between border-t border-white/30 pt-2 text-[9px] font-bold tracking-[0.14em] text-[#E5B83F]">EXPLORE CATEGORY <ArrowUpRight size={14} /></span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
            {orderedFeatured.length > 0 && (
              <section>
                <div className="mb-5">
                  <p className="text-[9px] font-semibold tracking-[0.22em] text-[#E5B83F]">HANDPICKED FOR YOU</p>
                  <h2 className="mt-1 font-serif text-2xl sm:text-3xl">Bethak favourites.</h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {orderedFeatured.map(p => <MenuCard key={p._id} p={p} onDetails={() => setSelectedProduct(p)} onAdded={setCartNotice} />)}
                </div>
              </section>
            )}
            <button onClick={() => setCat('all')} className="w-full rounded-md border border-[#B9973D] bg-[#E5B83F] px-5 py-3 text-xs font-bold tracking-wider text-[#142D25] transition hover:bg-[#F0D77D]">
              VIEW ALL DISHES <ArrowUpRight className="ml-1 inline" size={14} />
            </button>
          </div>
        ) : shown.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {regular.map((p, i) => (
              <div key={p._id} className="contents">
                <MenuCard p={p} onDetails={() => setSelectedProduct(p)} onAdded={setCartNotice} />
                {(i + 1) % 8 === 0 && orderedFeatured.length > Math.floor(i / 8) && (
                  <div className="col-span-full">
                    <FeaturedDish p={orderedFeatured[Math.floor(i / 8)]} />
                  </div>
                )}
              </div>
            ))}
            {regular.length < 8 && orderedFeatured.length > 0 && (
              <div className="col-span-full">
                <FeaturedDish p={orderedFeatured[0]} />
              </div>
            )}
            {regular.length >= 8 && regular.length % 8 !== 0 && orderedFeatured.length > Math.floor(regular.length / 8) && (
              <div className="col-span-full">
                <FeaturedDish p={orderedFeatured[Math.floor(regular.length / 8)]} />
              </div>
            )}
          </div>
        ) : (
          <div className="py-16 text-center">
            <UtensilsCrossed className="mx-auto mb-4 text-[#E5B83F]" size={25} />
            <p className="font-serif text-2xl">No dishes found.</p>
            <button onClick={() => { setQ(''); setCat('all'); }} className="mt-3 text-xs underline">Clear filters</button>
          </div>
        )}
      </div>
      {cartNotice && (
        <div role="status" className="fixed right-4 top-24 z-[90] flex items-center gap-2 rounded-md border border-[#B9973D] bg-[#F0EBDD] px-4 py-3 text-sm font-semibold text-[#142D25] shadow-xl">
          <span className="grid size-6 place-items-center rounded-full bg-[#1D4033] text-[#E5B83F]">✓</span>
          {cartNotice} added to your bag
        </div>
      )}
      {selectedProduct && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={() => setSelectedProduct(null)}>
          <section role="dialog" aria-modal="true" aria-label={`${selectedProduct.name} details`} className="relative w-full max-w-md overflow-hidden rounded-lg border border-[#B9973D] bg-[#F0EBDD] text-[#142D25] shadow-2xl" onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelectedProduct(null)} aria-label="Close details" className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-[#142D25] text-[#F0EBDD]"><X size={17} /></button>
            <div className="relative h-56 bg-[#1D4033]">
              {selectedProduct.image ? <Image src={selectedProduct.image} alt={selectedProduct.name} fill sizes="(max-width: 448px) 100vw, 448px" className="object-cover" /> : <div className="flex h-full items-center justify-center text-[#E5B83F]"><UtensilsCrossed size={42} /></div>}
            </div>
            <div className="p-5">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#92701D]">{selectedProduct.category?.name || 'KITCHEN'}</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold">{selectedProduct.name}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#48564D]">{selectedProduct.description || 'Freshly prepared in our kitchen.'}</p>
              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="font-serif text-xl font-semibold">{selectedProduct.price === null ? 'Price to confirm' : `₹${selectedProduct.price.toLocaleString('en-IN')}`}</span>
                {selectedProduct.available === false || (selectedProduct.stock != null && selectedProduct.stock <= 0) ? (
                  <span className="rounded-full bg-[#E8D8CF] px-4 py-2 text-xs font-bold text-[#8B3024]">SOLD OUT</span>
                ) : selectedProduct.price === null ? (
                  <a href="tel:+918002011603" className="rounded-full bg-[#142D25] px-4 py-2 text-xs font-bold text-white">CALL TO CONFIRM</a>
                ) : items[selectedProduct._id]?.quantity ? (
                  <div className="flex items-center gap-3 rounded-full border border-[#789184] px-3 py-2">
                    <button onClick={() => set(selectedProduct._id, items[selectedProduct._id].quantity - 1)} aria-label="Decrease quantity"><Minus size={14} /></button>
                    <span className="min-w-4 text-center text-sm font-bold">{items[selectedProduct._id].quantity}</span>
                    <button disabled={selectedProduct.stock != null && items[selectedProduct._id].quantity >= selectedProduct.stock} onClick={() => set(selectedProduct._id, items[selectedProduct._id].quantity + 1)} aria-label="Increase quantity" className="disabled:opacity-30"><Plus size={14} /></button>
                  </div>
                ) : (
                  <button onClick={() => add(selectedProduct)} className="rounded-full bg-[#142D25] px-5 py-2.5 text-xs font-bold text-white">ADD TO BAG</button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#B9973D] bg-[#142D25]/95 p-3 text-[#F0EBDD] shadow-[0_-8px_25px_rgba(0,0,0,0.2)] backdrop-blur-md md:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-bold"><ShoppingBag size={14} /> {count} {count === 1 ? 'ITEM' : 'ITEMS'}</p>
              <p className="mt-0.5 text-sm font-semibold text-[#E5B83F]">₹{subtotal.toLocaleString('en-IN')}</p>
            </div>
            <a href="/checkout" className="rounded-full bg-[#E5B83F] px-5 py-3 text-xs font-bold tracking-wide text-[#142D25]">VIEW CART <ArrowUpRight className="ml-1 inline" size={14} /></a>
          </div>
        </div>
      )}
    </main>
  );
}

function DishImage({ p, large = false }: { p: Item; large?: boolean }) {
  return (
    <div className={`relative shrink-0 overflow-hidden rounded-sm border border-[#789184] bg-[#1D4033] ${large ? 'h-24 w-24 sm:h-32 sm:w-32' : 'h-[72px] w-[72px] sm:h-[80px] sm:w-[80px]'}`}>
      {p.image ? (
        <Image src={p.image} alt={p.name} fill sizes={large ? '128px' : '76px'} className="object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#E5B83F]">
          <UtensilsCrossed size={large ? 25 : 19} strokeWidth={1.3} />
          <span className="text-[7px] tracking-[0.15em]">BETHAK</span>
        </div>
      )}
    </div>
  );
}

function MenuCard({ p, onDetails, onAdded }: { p: Item; onDetails: () => void; onAdded?: (name: string) => void }) {
  const { add, items, set } = useCart();
  const qty = items[p._id]?.quantity || 0;
  const unavailable = p.available === false || (p.stock != null && p.stock <= 0);
  const stockLimit = p.stock != null && qty >= p.stock;

  return (
    <article className="group flex min-w-0 items-center gap-2 rounded-md border border-[#B8BBA5] bg-[#F0EBDD] p-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A17B1D] hover:shadow-[0_8px_22px_rgba(0,0,0,0.12)] sm:gap-2.5 sm:p-2.5">
      <DishImage p={p} />
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <p className="mb-1 truncate text-[8px] font-bold uppercase tracking-[0.18em] text-[#92701D]">{p.category?.name || 'KITCHEN'}</p>
        <button onClick={onDetails} className="line-clamp-2 text-left font-serif text-[13px] font-semibold leading-[1.35] tracking-[-0.02em] text-[#142D25] hover:underline sm:text-[14px]">{p.name}</button>
        {(p.priceNeedsVerification || p.nameNeedsVerification) && <p className="mt-1 text-[8px] leading-3 text-[#E5B83F]">{p.priceNeedsVerification ? 'Price to confirm' : 'Name to confirm'}</p>}
        <div className="mt-2 flex items-center justify-between gap-1">
          <span className="font-serif text-[15px] font-semibold tracking-tight text-[#1D4033]">{p.price === null ? '—' : `₹${p.price.toLocaleString('en-IN')}`}</span>
          {p.price === null ? (
            <a href="tel:+918002011603" className="text-[8px] font-semibold text-[#92701D]">CALL</a>
          ) : unavailable ? (
            <span className="rounded-full bg-[#E8D8CF] px-2.5 py-1.5 text-[8px] font-bold text-[#8B3024]">SOLD OUT</span>
          ) : qty ? (
            <div className="flex items-center gap-1 rounded-full border border-[#789184] bg-white/40 px-1 py-0.5">
              <button className="grid size-6 place-items-center rounded-full text-[#142D25] transition hover:bg-[#E5B83F]" onClick={() => set(p._id, qty - 1)} aria-label={`Remove one ${p.name}`}><Minus size={11} /></button>
              <span className="min-w-4 text-center text-[10px] font-bold tabular-nums text-[#142D25]">{qty}</span>
              <button disabled={stockLimit} className="grid size-6 place-items-center rounded-full text-[#142D25] transition hover:bg-[#E5B83F] disabled:opacity-30" onClick={() => set(p._id, qty + 1)} aria-label={`Add one ${p.name}`}><Plus size={11} /></button>
            </div>
          ) : (
            <button onClick={() => { add(p); onAdded?.(p.name); }} className="flex items-center gap-1 rounded-full bg-[#142D25] px-3 py-1.5 text-[8px] font-bold tracking-[0.12em] text-[#F0EBDD] transition-all hover:bg-[#A17B1D] hover:text-white"><Plus size={11} /> ADD</button>
          )}
        </div>
      </div>
    </article>
  );
}

function FeaturedDish({ p }: { p: Item }) {
  const { add, items, set } = useCart();
  const qty = items[p._id]?.quantity || 0;

  return (
    <section className="my-2 grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-md border border-[#B9973D] bg-gradient-to-r from-[#142D25] via-[#19372C] to-[#1D4033] p-3.5 text-[#F0EBDD] shadow-[0_8px_24px_rgba(0,0,0,0.12)] sm:grid-cols-[128px_minmax(0,1fr)_auto] sm:gap-6 sm:p-5">
      <DishImage p={p} large />
      <div className="min-w-0 flex-1">
        <p className="mb-1 flex items-center gap-1.5 text-[8px] font-semibold tracking-[0.2em] text-[#E5B83F]"><Sparkles size={11} /> THE BETHAK SPECIAL</p>
        <h2 className="font-serif text-[16px] font-semibold leading-snug tracking-tight sm:text-[18px]">{p.name}</h2>
        <p className="mt-1 text-[10px] text-[#C3D0C3]">A featured favourite from our kitchen.</p>
        <div className="mt-3 flex items-center gap-4">
          <span className="font-serif text-[16px] font-semibold tracking-tight text-[#E5B83F]">{p.price === null ? 'Price to confirm' : `₹${p.price.toLocaleString('en-IN')}`}</span>
          {p.price !== null && (qty ? (
            <div className="flex items-center gap-3 border border-[#E5B83F] px-3 py-1.5">
              <button onClick={() => set(p._id, qty - 1)} aria-label={`Remove one ${p.name}`}><Minus size={12} /></button>
              <span className="text-xs tabular-nums">{qty}</span>
              <button onClick={() => set(p._id, qty + 1)} aria-label={`Add one ${p.name}`}><Plus size={12} /></button>
            </div>
          ) : (
            <button onClick={() => add(p)} className="flex items-center gap-1.5 bg-[#E5B83F] px-3 py-2 text-[9px] font-semibold tracking-wider text-[#142D25] hover:bg-[#F0D77D]"><Plus size={12} /> ADD TO BAG</button>
          ))}
        </div>
      </div>
      <ArrowUpRight className="hidden shrink-0 text-[#E5B83F] sm:block" size={20} />
    </section>
  );
}
