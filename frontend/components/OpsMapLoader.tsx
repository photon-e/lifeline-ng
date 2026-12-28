'use client';

import dynamic from 'next/dynamic';

const OpsMapLoader = dynamic(() => import('./OpsMap'), {
  ssr: false,
  loading: () => <div className='flex h-72 items-center justify-center rounded-2xl border border-white/10 bg-slate-900 text-sm text-slate-400'>Loading map…</div>,
});

export default OpsMapLoader;
