import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Geist_Mono, Inter } from 'next/font/google';
import { AnimatedBackground } from '@/components/layout/AnimatedBackground';
import { ToastProvider } from '@/components/ui/ToastProvider';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'StackVault',
    template: '%s | StackVault',
  },
  description:
    'Secure SaaS project portfolio, infrastructure registry, and AES-256 encrypted credential vault built with Next.js, FastAPI, and MongoDB.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-full bg-canvas text-ink">
        <AnimatedBackground />
        <div className="relative z-10 min-h-screen">
          <ToastProvider>{children}</ToastProvider>
        </div>
      </body>
    </html>
  );
}
