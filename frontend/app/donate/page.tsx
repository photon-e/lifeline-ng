'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, getErrorMessage } from '../../lib/api';

const presets = ['1000', '5000', '10000', '25000'];

export default function Donate() {
  const [amount, setAmount] = useState('5000');
  const [donorName, setDonorName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [total, setTotal] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    api
      .get<{ total_donations: string | number; count: number }>('/donations/stats/')
      .then(({ data }) => setTotal(String(data.total_donations)))
      .catch(() => setTotal(null));
  }, [status]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setStatus('error');
      setFeedback('Enter a donation amount greater than zero.');
      return;
    }
    setStatus('loading');
    setFeedback('');
    try {
      await api.post('/donations/', {
        donor_name: donorName.trim() || 'Anonymous',
        email,
        amount: value.toFixed(2),
        message,
      });
      setStatus('success');
      setFeedback('Thank you. Your donation was recorded.');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setFeedback(getErrorMessage(err, 'Donation failed. Check the amount and try again.'));
    }
  };

  return (
    <div className='mx-auto grid max-w-4xl gap-6 md:grid-cols-[1.1fr_0.9fr]'>
      <form className='card space-y-4 p-6' onSubmit={onSubmit}>
        <div>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300'>Support</p>
          <h1 className='text-3xl font-semibold text-white'>Fund response operations</h1>
          <p className='mt-2 text-sm text-slate-300'>Donations help keep responders, dispatch, and hospital coordination available.</p>
        </div>

        <div className='flex flex-wrap gap-2'>
          {presets.map((preset) => (
            <button
              key={preset}
              type='button'
              onClick={() => setAmount(preset)}
              className={`rounded-full px-3 py-1.5 text-sm ${
                amount === preset ? 'bg-cyan-400 text-slate-950' : 'border border-white/10 text-slate-200'
              }`}
            >
              ₦{Number(preset).toLocaleString()}
            </button>
          ))}
        </div>

        <label className='block space-y-1 text-sm text-slate-300'>
          Amount (NGN)
          <input className='field' inputMode='decimal' value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>
        <label className='block space-y-1 text-sm text-slate-300'>
          Name
          <input className='field' value={donorName} onChange={(e) => setDonorName(e.target.value)} placeholder='Anonymous' />
        </label>
        <label className='block space-y-1 text-sm text-slate-300'>
          Email (optional)
          <input className='field' type='email' value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className='block space-y-1 text-sm text-slate-300'>
          Message (optional)
          <textarea className='field min-h-20' value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>

        <button type='submit' disabled={status === 'loading'} className='btn-primary w-full'>
          {status === 'loading' ? 'Recording…' : 'Donate'}
        </button>
        {feedback && (
          <p className={`text-sm ${status === 'error' ? 'text-red-300' : 'text-emerald-300'}`}>{feedback}</p>
        )}
      </form>

      <aside className='card h-fit space-y-3 p-6'>
        <h2 className='text-xl font-semibold text-white'>Impact so far</h2>
        <p className='text-4xl font-bold text-cyan-300'>{total != null ? `₦${Number(total).toLocaleString()}` : '—'}</p>
        <p className='text-sm text-slate-400'>Total recorded donations in this environment.</p>
      </aside>
    </div>
  );
}
