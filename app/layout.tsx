import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Inter, Quicksand } from 'next/font/google';
import { AnnouncementBar } from '@/components/AnnouncementBar';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import './globals.css';

const quicksand = Quicksand({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-quicksand',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ),
  title: {
    default: 'PrintedByMicah — Affordable & Adorable UAAP Custom Merch',
    template: '%s | PrintedByMicah',
  },
  description:
    'Made-to-order UAAP Season 89 stickers, magnets, acrylic keyrings, and custom tops by PrintedByMicah. Strictly no rush orders. Ships nationwide via J&T Express, GrabExpress & Lalamove.',
  icons: {
    icon: '/images/logo/logo-pictorial.png',
    apple: '/images/logo/logo-pictorial.png',
  },
  openGraph: {
    title: 'PrintedByMicah — Affordable & Adorable UAAP Custom Merch',
    description:
      'Made-to-order UAAP Season 89 stickers, fridge magnets, acrylic keyrings, and custom tops printed fresh in Quezon City.',
    type: 'website',
    siteName: 'PrintedByMicah',
    images: [
      {
        url: '/images/logo/logo-combination.png',
        width: 800,
        height: 800,
        alt: 'PrintedByMicah Est. 2025 — Affordable and Adorable',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'PrintedByMicah — Affordable & Adorable UAAP Custom Merch',
    description:
      'Made-to-order UAAP Season 89 stickers, magnets, acrylic keyrings, and custom tops.',
    images: ['/images/logo/logo-combination.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${quicksand.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#FFF9F3] font-sans text-black">
        <AnnouncementBar />
        <Suspense
          fallback={
            <header className="sticky top-0 z-40 h-16 w-full border-b border-black bg-[#FFF9F3]" />
          }
        >
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
