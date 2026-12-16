'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, Clock3, Heart, MapPin, Menu, Minus, Phone, Plus, Search, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react';
import { useCart, type Item } from '@/components/CartProvider';

type MenuResponse = { products?: (Item & { id?: string })[] };

export function Navbar() {
  const { items, count, subtotal, add, set } = useCart();
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Item[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [customerName, setCustomerName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/customer/me?optional=1', { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (active) setCustomerName(d?.authenticated ? d.customer?.name || 'My Account' : null); })
      .catch(() => { if (active) setCustomerName(null); });
    return () => { active = false; };
  }, [path]);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 35);
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  useEffect(() => {
    try {
      setFavorites(JSON.parse(localStorage.getItem('db-favorites') || '[]'));
    } catch {
      setFavorites([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem('db-favorites', JSON.stringify(favorites));
  }, [favorites, loaded]);

  useEffect(() => {
    if (!query.trim()) {
      setProducts([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/menu');
        if (!response.ok) return;
        const data: MenuResponse = await response.json();
        setProducts((data.products || []).map(p => ({ ...p, _id: p._id || p.id || p.name })).filter(p => p.name.toLowerCase().includes(query.toLowerCase())).slice(0, 6));
      } catch {
        setProducts([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const closeAll = () => {
    setMenuOpen(false);
    setSearchOpen(false);
    setCartOpen(false);
    setFavoritesOpen(false);
  };

  const toggleFavorite = (id: string) => {
    setFavorites(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id]);
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/menu', label: 'Menu' },
    { href: '/#story', label: 'Our Story' },
    { href: '/account', label: customerName ? 'My Account' : 'Sign In' },
  ];

  const favoriteProducts = products.length
    ? products.filter(p => favorites.includes(p._id))
    : [];

  return (
    <>
      <header className={`sticky top-0 z-50 border-b transition-all duration-500 ${scrolled ? "border-[#202622]/10 bg-[#F0EBDD]/80 text-[#202622] shadow-[0_8px_30px_rgba(20,45,37,.10)] backdrop-blur-2xl" : "border-white/10 bg-[#090B09]/95 text-[#F0EBDD] shadow-[0_8px_35px_rgba(0,0,0,.3)] backdrop-blur-2xl"}`}>
        <div className="mx-auto grid h-[64px] max-w-[1500px] grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-10">
          <Link href="/" onClick={closeAll} className="flex shrink-0 items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-full border border-[#E5B83F]/70 bg-white/[0.04] font-serif text-[15px] font-bold tracking-tight text-[#E5B83F]">DB</span>
            <span>
              <span className="block whitespace-nowrap font-serif text-[18px] font-semibold tracking-wide sm:text-[20px]">DESI BETHAK</span>
              <span className={`mt-0.5 block text-[7px] tracking-[.2em] ${scrolled ? "text-[#59645B]" : "text-[#A6A99E]"}`}>INDIAN KITCHEN · EST. WITH LOVE</span>
            </span>
          </Link>

          <nav className="hidden items-center justify-self-center gap-7 md:col-start-2 md:flex lg:gap-9">
            {navLinks.map(item => (
              <Link key={item.href} href={item.href} className={`group relative py-2 text-[12px] transition-colors hover:text-[#E5B83F] ${path === item.href ? 'font-semibold text-[#B18416]' : scrolled ? 'text-[#202622]' : 'text-[#F0EBDD]'}`}>
                {item.label}
                <span className={`absolute bottom-0 left-0 h-[2px] rounded-full bg-[#E5B83F] transition-all duration-300 ${path === item.href ? 'w-full' : 'w-0 group-hover:w-full'}`} />
              </Link>
            ))}
            <a href="tel:+918002011603" className={`flex items-center gap-2 text-[12px] transition hover:text-[#B18416] ${scrolled ? "text-[#202622]" : "text-[#F0EBDD]"}`}>
              <Phone size={14} className="text-[#E5B83F]"/> Contact
            </a>
          </nav>

          <div className="flex shrink-0 items-center justify-self-end gap-1.5 sm:gap-2.5 md:col-start-3">
            <div className="relative">
              <button type="button" aria-label="Search dishes" onClick={() => { setSearchOpen(!searchOpen); setCartOpen(false); setFavoritesOpen(false); }} className={`grid size-9 place-items-center rounded-full border transition sm:size-10 ${searchOpen ? 'border-[#E5B83F] bg-[#E5B83F] text-[#142D25]' : scrolled ? 'border-[#202622]/20 bg-[#202622]/[0.04] text-[#202622] hover:border-[#B18416] hover:bg-[#E5B83F] hover:text-[#142D25]' : 'border-white/15 bg-white/[0.05] text-[#F0EBDD] hover:border-[#E5B83F] hover:bg-[#E5B83F] hover:text-[#142D25]'}`}>
                <Search size={16}/>
              </button>
              {searchOpen && (
                <div className="absolute right-0 top-12 z-[70] w-[min(350px,calc(100vw-28px))] rounded-2xl border border-white/10 bg-[#111713] p-4 shadow-2xl">
                  <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3">
                    <Search size={15} className="shrink-0 text-[#E5B83F]"/>
                    <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your favourite dish..." className="h-11 w-full bg-transparent text-xs text-white outline-none placeholder:text-white/40"/>
                    <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={15}/></button>
                  </div>
                  <div className="mt-3 grid gap-1">
                    {!query.trim() && <p className="px-2 py-3 text-[11px] text-white/50">Search dishes by name.</p>}
                    {query.trim() && products.length === 0 && <p className="px-2 py-3 text-[11px] text-white/50">No matching dishes found.</p>}
                    {products.map(product => (
                      <div key={product._id} className="flex items-center gap-2 rounded-lg px-2 py-2 transition hover:bg-white/[0.07]">
                        <button type="button" onClick={() => { closeAll(); window.location.href = '/menu#catalog-search'; }} className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-xs text-white">{product.name}</span>
                          <span className="text-[10px] text-white/45">{product.price === null ? 'Price to be confirmed' : `₹${product.price}`}</span>
                        </button>
                        <button type="button" aria-label={`Add ${product.name}`} disabled={product.price === null} onClick={() => add(product)} className="grid size-8 place-items-center rounded-full bg-[#E5B83F] text-[#142D25] disabled:opacity-40"><Plus size={15}/></button>
                      </div>
                    ))}
                  </div>
                  <Link href="/menu#catalog-search" onClick={closeAll} className="mt-3 flex items-center justify-center gap-2 border-t border-white/10 pt-3 text-[10px] font-semibold text-[#E5B83F]">Explore full menu <ArrowRight size={13}/></Link>
                </div>
              )}
            </div>

            <div className="relative">
              <button type="button" aria-label="Favourites" onClick={() => { setFavoritesOpen(!favoritesOpen); setCartOpen(false); setSearchOpen(false); }} className={`relative grid size-9 place-items-center rounded-full border transition sm:size-10 ${favoritesOpen ? 'border-[#E5B83F] text-[#E5B83F]' : scrolled ? 'border-[#202622]/20 bg-[#202622]/[0.04] text-[#202622] hover:border-[#B18416] hover:text-[#B18416]' : 'border-white/15 bg-white/[0.05] text-[#F0EBDD] hover:border-[#E5B83F] hover:text-[#E5B83F]'}`}>
                <Heart size={16}/>
                {favorites.length > 0 && <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-[#E5B83F] text-[9px] font-bold text-[#142D25]">{favorites.length}</span>}
              </button>
              {favoritesOpen && (
                <div className="absolute right-0 top-12 z-[70] w-[min(310px,calc(100vw-28px))] rounded-2xl border border-white/10 bg-[#111713] p-4 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-base text-white">Your favourites</span>
                    <span className="text-[10px] text-white/50">{favorites.length} saved</span>
                  </div>
                  {favorites.length === 0 ? <p className="py-5 text-xs text-white/50">Save dishes from the menu to see them here.</p> : (
                    <p className="py-4 text-xs leading-6 text-white/60">Your saved dishes are ready in the menu. Open the menu to view and manage your favourites.</p>
                  )}
                  <Link href="/menu" onClick={closeAll} className="flex items-center justify-center gap-2 rounded-full bg-[#E5B83F] py-3 text-[10px] font-bold text-[#142D25]">VIEW MENU <ArrowRight size={13}/></Link>
                </div>
              )}
            </div>

            <div className="relative">
              <button type="button" aria-label={`Cart with ${count} items`} onClick={() => { setCartOpen(!cartOpen); setSearchOpen(false); setFavoritesOpen(false); }} className={`flex min-h-10 items-center gap-2 rounded-full border px-3 transition ${cartOpen ? 'border-[#E5B83F] text-[#E5B83F]' : scrolled ? 'border-[#202622]/20 bg-[#202622]/[0.04] text-[#202622] hover:border-[#B18416] hover:text-[#B18416]' : 'border-white/15 bg-white/[0.05] text-[#F0EBDD] hover:border-[#E5B83F] hover:text-[#E5B83F]'}`}>
                <ShoppingBag size={17}/>
                <span className="hidden text-[11px] sm:inline">Bag</span>
                <span className="grid size-5 place-items-center rounded-full bg-[#E5B83F] text-[10px] font-bold text-[#142D25]">{count}</span>
              </button>
              {cartOpen && (
                <div className="absolute right-0 top-12 z-[70] w-[min(350px,calc(100vw-28px))] rounded-2xl border border-white/10 bg-[#111713] p-4 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <span className="font-serif text-base text-white">Your bag</span>
                    <span className="text-[10px] text-white/50">{count} items</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {Object.values(items).length === 0 ? <p className="py-7 text-center text-xs text-white/50">Your bag is empty.</p> : Object.entries(items).map(([id, entry]) => (
                      <div key={id} className="flex items-center gap-2 border-b border-white/[0.07] py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs text-white">{entry.product.name}</p>
                          <p className="mt-1 text-[10px] text-[#E5B83F]">₹{(entry.product.price || 0) * entry.quantity}</p>
                        </div>
                        <div className="flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-2 py-1 text-[#F0EBDD]">
                          <button type="button" aria-label="Decrease quantity" onClick={() => set(id, entry.quantity - 1)} className="grid size-7 place-items-center rounded-full text-[#F0EBDD] hover:bg-white/10"><Minus size={14}/></button>
                          <span className="min-w-4 text-center text-xs font-semibold text-[#F0EBDD]">{entry.quantity}</span>
                          <button type="button" aria-label="Increase quantity" onClick={() => set(id, entry.quantity + 1)} className="grid size-7 place-items-center rounded-full text-[#F0EBDD] hover:bg-white/10"><Plus size={14}/></button>
                        </div>
                        <button type="button" aria-label="Remove item" onClick={() => set(id, 0)} className="grid size-8 place-items-center rounded-full text-red-300 hover:bg-red-400/10 hover:text-red-200"><Trash2 size={16}/></button>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between py-4 text-xs">
                    <span className="text-white/60">Subtotal</span>
                    <strong className="text-[#E5B83F]">₹{subtotal.toFixed(2)}</strong>
                  </div>
                  <Link href="/checkout" onClick={closeAll} className="flex items-center justify-center gap-2 rounded-full bg-[#E5B83F] py-3 text-[10px] font-bold text-[#142D25]">GO TO CHECKOUT <ArrowRight size={13}/></Link>
                </div>
              )}
            </div>

            <Link href="/menu" className="hidden h-10 items-center gap-2 rounded-full bg-[#E5B83F] px-5 text-[11px] font-bold text-[#142D25] transition hover:-translate-y-0.5 hover:bg-[#F0D77D] lg:flex">Order Now <ArrowRight size={14}/></Link>
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} className={`grid size-10 place-items-center rounded-full border transition md:hidden ${scrolled ? 'border-[#202622]/20 text-[#202622] hover:border-[#B18416] hover:text-[#B18416]' : 'border-white/15 text-[#F0EBDD] hover:border-[#E5B83F] hover:text-[#E5B83F]'}`}>
              {menuOpen ? <X size={20}/> : <Menu size={20}/>}
            </button>
          </div>
        </div>

        <div className={`hidden h-[28px] items-center justify-center gap-6 border-t md:flex ${scrolled ? 'border-[#202622]/10 bg-[#202622]/[0.03]' : 'border-white/[0.06] bg-white/[0.025]'}`}>
          <span className="flex items-center gap-1.5 text-[9px] tracking-wide ${scrolled ? 'text-[#4E5A50]' : 'text-[#B9BDB2]'}"><Sparkles size={11} className="text-[#E5B83F]"/> Freshly prepared</span>
          <span className="flex items-center gap-1.5 text-[9px] tracking-wide ${scrolled ? 'text-[#4E5A50]' : 'text-[#B9BDB2]'}"><Clock3 size={11} className="text-[#E5B83F]"/> Pickup available</span>
          <span className="flex items-center gap-1.5 text-[9px] tracking-wide ${scrolled ? 'text-[#4E5A50]' : 'text-[#B9BDB2]'}"><MapPin size={11} className="text-[#E5B83F]"/> Home delivery available</span>
          <span className="text-[9px] tracking-wide text-[#E5B83F]">GOOD FOOD. GOOD COMPANY.</span>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-x-0 top-16 z-40 max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-white/10 bg-[#090B09]/95 px-5 pb-8 pt-5 text-[#F0EBDD] shadow-2xl backdrop-blur-2xl md:hidden">
          <p className="mb-4 text-[9px] font-semibold tracking-[.2em] text-[#E5B83F]">WELCOME TO DESI BETHAK</p>
          {navLinks.map(item => (
            <Link key={item.href} href={item.href} onClick={closeAll} className="flex min-h-14 items-center justify-between border-b border-white/10 font-serif text-[20px] transition hover:text-[#E5B83F]">{item.label}<ArrowRight size={17} className="text-[#E5B83F]"/></Link>
          ))}
          <button type="button" onClick={() => { setMenuOpen(false); setSearchOpen(true); }} className="flex min-h-14 w-full items-center justify-between border-b border-white/10 font-serif text-left text-[20px]">Search dishes <Search size={17} className="text-[#E5B83F]"/></button>
          <a href="tel:+918002011603" onClick={closeAll} className="flex min-h-14 items-center justify-between border-b border-white/10 font-serif text-[20px]">Call us <Phone size={17} className="text-[#E5B83F]"/></a>
          <a href="https://wa.me/918002011603" target="_blank" rel="noreferrer" onClick={closeAll} className="flex min-h-14 items-center justify-between border-b border-white/10 font-serif text-[20px]">WhatsApp us <ArrowRight size={17} className="text-[#E5B83F]"/></a>
          <div className="my-5 grid gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <span className="flex items-center gap-2 text-[11px] text-[#D4D8CC]"><Sparkles size={14} className="text-[#E5B83F]"/> Freshly prepared</span>
            <span className="flex items-center gap-2 text-[11px] text-[#D4D8CC]"><Clock3 size={14} className="text-[#E5B83F]"/> Pickup available</span>
            <span className="flex items-center gap-2 text-[11px] text-[#D4D8CC]"><MapPin size={14} className="text-[#E5B83F]"/> Home delivery available</span>
          </div>
          <Link href="/menu" onClick={closeAll} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#E5B83F] text-[11px] font-bold text-[#142D25]">ORDER NOW <ArrowRight size={15}/></Link>
          <Link href="/admin/login" onClick={closeAll} className="mt-5 block text-center text-[10px] text-[#A6A99E]">Restaurant team sign in</Link>
        </div>
      )}

      {searchOpen && <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)} className="fixed inset-0 z-40 cursor-default bg-black/10 md:bg-transparent"/>}
      {cartOpen && <button type="button" aria-label="Close cart" onClick={() => setCartOpen(false)} className="fixed inset-0 z-40 cursor-default bg-black/10 md:bg-transparent"/>}
      {favoritesOpen && <button type="button" aria-label="Close favourites" onClick={() => setFavoritesOpen(false)} className="fixed inset-0 z-40 cursor-default bg-black/10 md:bg-transparent"/>}
    </>
  );
}
