import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import AppHeader from '../components/AppHeader';

export const metadata: Metadata = {
  title: 'Lifeline NG',
  description: 'Emergency reporting and responder dispatch for Nigeria.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en'>
      <body>
        <AppHeader />
        <main className='mx-auto min-h-[calc(100vh-140px)] w-full max-w-6xl px-4 py-8'>{children}</main>
        <footer className='border-t border-white/10 bg-slate-950/80'>
          <div className='mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-slate-400 md:flex-row md:items-center md:justify-between'>
            <p>Designed for faster emergency response in Nigeria.</p>
            <div className='flex flex-wrap items-center gap-3'>
              <Link href='/privacy' className='text-cyan-300 hover:underline'>
                Privacy
              </Link>
              <p>© {new Date().getFullYear()} Lifeline NG.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
