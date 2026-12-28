'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity,
  HeartHandshake,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import { fetchProfile, getAccessToken, logout, type AuthUser } from '../lib/api';

const navLinks = [
  { href: '/', label: 'Home', icon: Activity },
  { href: '/emergency', label: 'SOS', icon: Siren },
  { href: '/responder', label: 'Responder', icon: ShieldAlert },
  { href: '/admin', label: 'Admin', icon: LayoutDashboard },
  { href: '/donate', label: 'Donate', icon: HeartHandshake },
];

export default function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    if (!getAccessToken()) {
      setUser(null);
      return;
    }
    fetchProfile()
      .then(setUser)
      .catch(() => setUser(null));
  }, [pathname]);

  const onLogout = () => {
    logout();
    setUser(null);
    router.push('/');
  };

  return (
    <header className='sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur'>
      <div className='mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3'>
        <Link href='/' className='text-lg font-semibold tracking-tight text-white'>
          Lifeline NG
        </Link>

        <nav className='hidden items-center gap-1 md:flex'>
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition ${
                  active ? 'bg-cyan-400 text-slate-950' : 'text-slate-200 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon size={15} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className='flex items-center gap-2'>
          {user ? (
            <div className='hidden items-center gap-2 sm:flex'>
              <span className='rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300'>
                {user.username} · {user.role}
              </span>
              <button type='button' onClick={onLogout} className='btn-secondary px-3 py-1.5 text-sm'>
                <LogOut size={15} />
                Logout
              </button>
            </div>
          ) : (
            <Link href='/login' className='btn-primary hidden px-3 py-1.5 text-sm sm:inline-flex'>
              <LogIn size={15} />
              Login
            </Link>
          )}
          <button
            type='button'
            className='inline-flex rounded-full border border-white/10 p-2 text-white md:hidden'
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className='border-t border-white/10 px-4 py-3 md:hidden'>
          <nav className='grid gap-2'>
            {navLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className='inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-100'
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
            {user ? (
              <button type='button' onClick={onLogout} className='btn-secondary w-full'>
                Logout {user.username}
              </button>
            ) : (
              <Link href='/login' className='btn-primary w-full'>
                Login
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
