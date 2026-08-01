import React from 'react';
import type { Metadata } from 'next';
import './css/globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import Providers from './providers';

export const metadata: Metadata = {
  title: "Sumber Rejeki — Sistem Toko Bangunan",
  description: "Sistem kasir, stok, dan pesanan online Toko Bangunan Sumber Rejeki milik Pak Darto",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🏗️</text></svg>",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
