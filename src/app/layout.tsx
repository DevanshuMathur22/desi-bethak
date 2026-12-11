import type { Metadata } from 'next'; import './globals.css'; import { Storefront } from '@/components/Storefront';
export const metadata: Metadata = { title: 'Desi Bethak — A table set for everyone', description: 'Thoughtfully made Indian favourites, ready for your table. Order from Desi Bethak for pickup or delivery.', metadataBase: new URL('https://desibethak.example') };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><Storefront>{children}</Storefront></body></html>; }
