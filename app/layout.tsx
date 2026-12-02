// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['700'],
  style: ['italic'],
  variable: '--font-playfair',
});

export const metadata: Metadata = {
  title: 'Trustbank Amanah — Credit Rewards',
  description: 'Jouw loyalty voucher',
  manifest: '/manifest.json', 
  appleWebApp: {
    capable: true,
    title: 'Amanah',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/web-app-manifest-192x192.png',
    apple: '/web-app-manifest-192x192.png', // iOS pakt het liefst een vierkant icoon
  },
};

export const viewport: Viewport = {
  themeColor: '#1A1F24',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={`${inter.className} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}