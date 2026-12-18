'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';

export function ToastBanner() {
  const { toast, clearToast } = useFinance();

  if (!toast) return null;

  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />,
    error: <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />,
    warning: <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />,
    info: <Info className="h-4 w-4 shrink-0 text-blue-600" />,
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div className="glass-modal pointer-events-auto flex max-w-md items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-slate-800 shadow-lg">
        {iconMap[toast.variant]}
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={clearToast}
          className="ml-1 rounded-full p-1 text-slate-400 transition hover:bg-slate-200/50 hover:text-slate-700"
          aria-label="Tutup notifikasi"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
