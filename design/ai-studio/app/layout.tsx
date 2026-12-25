import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';

export const metadata: Metadata = {
  title: 'GiftCityDekho — GIFT City Property Directory',
  description:
    'Discover RERA-registered residential and commercial properties across GIFT City, Gandhinagar with block maps, floor plans, and advisor enquiries.',
  openGraph: {
    title: 'GiftCityDekho — GIFT City Property Directory',
    description:
      'Discover RERA-registered residential and commercial properties across GIFT City, Gandhinagar with block maps, floor plans, and advisor enquiries.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GiftCityDekho — GIFT City Property Directory',
    description:
      'Discover RERA-registered residential and commercial properties across GIFT City, Gandhinagar with block maps, floor plans, and advisor enquiries.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="font-body antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
