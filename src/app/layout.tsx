import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/components/CartProvider';
import { ConditionalNavbar } from '@/components/ConditionalNavbar';
import { ToastProvider } from '@/components/ToastProvider';

export const metadata: Metadata = {
  title: 'Desi Bethak — A table set for everyone',
  description: 'Thoughtfully made Indian favourites, ready for your table. Order from Desi Bethak for pickup or delivery.',
  metadataBase: new URL('https://desibethak.example'),
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <ToastProvider />
          <ConditionalNavbar />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
