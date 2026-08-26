import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Coventry BioScholar',
  description:
    "Academic search and document clustering for Coventry University's Centre for Healthcare and Community Transformation publications.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-ink antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-hairline bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-muted sm:px-6">
            Coventry BioScholar &mdash; a student project for the Centre for Healthcare and Community
            Transformation.{' '}
            <a
              href="https://pureportal.coventry.ac.uk/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-deep-blue hover:underline"
            >
              View the Centre on PurePortal ↗
            </a>{' '}
            &middot; <Link href="/about" className="text-deep-blue hover:underline">About this project</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
