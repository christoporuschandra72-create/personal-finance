'use client';

import React, { useState } from 'react';
import { ArrowRight, Database, Lock, Mail, Sparkles, User, Wallet } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';

export function AuthView() {
  const { signIn, signUp, signInDemo, storageMode } = useFinance();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        const res = await signUp(email, password, name);
        if (res.needsEmailConfirmation) {
          setInfoMessage(
            'Pendaftaran berhasil! Silakan cek inbox email Anda untuk mengonfirmasi akun sebelum Sign In.'
          );
          setMode('signin');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan autentikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInDemo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke Mode Demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="glass-hero mb-4 flex h-16 w-16 items-center justify-center rounded-3xl text-white">
            <Wallet className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">BlueFlow Finance</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola dompet, investasi, dan anggaran pribadi dengan jernih.
          </p>
          <div className="glass-card-subtle mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-blue-700">
            <Database className="h-3.5 w-3.5" />
            {storageMode === 'supabase'
              ? 'Terhubung ke Supabase Cloud'
              : 'Mode Preview (LocalStorage Fallback)'}
          </div>
        </div>

        {/* Auth Glass Card */}
        <div className="glass-card rounded-3xl p-6 sm:p-7">
          {/* Tab Switcher */}
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-200/50 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`rounded-xl py-2 text-sm font-semibold transition ${
                mode === 'signin'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`rounded-xl py-2 text-sm font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' ? (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="glass-input w-full rounded-2xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="glass-input w-full rounded-2xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Kata Sandi</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="glass-input w-full rounded-2xl py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            ) : null}

            {infoMessage ? (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/80 px-3.5 py-2.5 text-xs font-medium text-blue-700">
                {infoMessage}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 text-sm font-semibold text-white shadow-[0_10px_25px_rgba(59,130,246,0.35)] transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60"
            >
              <span>{submitting ? 'Memproses...' : mode === 'signin' ? 'Masuk' : 'Buat Akun'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {storageMode === 'local' ? (
            <div className="mt-5 border-t border-slate-200/70 pt-5">
              <button
                type="button"
                onClick={handleDemo}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/75 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100/80 active:scale-[0.99]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Coba Mode Demo</span>
              </button>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-slate-500">
                Supabase belum dikonfigurasi pada <code className="font-mono">.env</code>. Mode Demo
                menyimpan seluruh data Anda secara lokal di browser.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
