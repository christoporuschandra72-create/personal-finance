'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { DynamicIcon } from '@/components/ui/IconMap';
import { useFinance } from '@/context/FinanceContext';
import { PAYMENT_METHODS } from '@/lib/constants';
import { formatDateGroupLabel, formatIDR, formatMonthLabel } from '@/lib/format';
import type { PaymentMethod, Transaction, TransactionType } from '@/types/finance';

interface TransactionsViewProps {
  onEditTransaction: (tx: Transaction) => void;
}

type FilterType = 'all' | TransactionType;

export function TransactionsView({ onEditTransaction }: TransactionsViewProps) {
  const { transactions, accounts, categories, hideBalances, removeTransaction, showToast } =
    useFinance();

  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const [accountFilter, setAccountFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      if (tx.date?.length >= 7) set.add(tx.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const activeAdvancedFilterCount = useMemo(() => {
    let count = 0;
    if (accountFilter !== 'all') count++;
    if (categoryFilter !== 'all') count++;
    if (methodFilter !== 'all') count++;
    if (monthFilter !== 'all') count++;
    return count;
  }, [accountFilter, categoryFilter, methodFilter, monthFilter]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (
        accountFilter !== 'all' &&
        tx.account_id !== accountFilter &&
        tx.to_account_id !== accountFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'all' && tx.category_id !== categoryFilter) return false;
      if (methodFilter !== 'all' && tx.payment_method !== methodFilter) return false;
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      return true;
    });
  }, [transactions, typeFilter, accountFilter, categoryFilter, methodFilter, monthFilter]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of filteredTransactions) {
      const list = groups.get(tx.date) ?? [];
      list.push(tx);
      groups.set(tx.date, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [filteredTransactions]);

  const resetFilters = () => {
    setAccountFilter('all');
    setCategoryFilter('all');
    setMethodFilter('all');
    setMonthFilter('all');
  };

  const handleDelete = async (id: string) => {
    try {
      await removeTransaction(id);
      setConfirmDeleteId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus transaksi.', 'error');
    }
  };

  const tabs: { id: FilterType; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'income', label: 'Income' },
    { id: 'expense', label: 'Expense' },
    { id: 'transfer', label: 'Transfer' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Transactions
          </h1>
          <p className="text-xs text-slate-500">
            {filteredTransactions.length} transaksi ditampilkan
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFilterModalOpen(true)}
          className="glass-card relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-white"
        >
          <SlidersHorizontal className="h-4 w-4 text-blue-600" />
          <span>Filter</span>
          {activeAdvancedFilterCount > 0 ? (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
              {activeAdvancedFilterCount}
            </span>
          ) : null}
        </button>
      </header>

      {/* Type Tabs */}
      <div className="glass-card grid grid-cols-4 gap-1 rounded-2xl p-1">
        {tabs.map((tab) => {
          const active = typeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Transaction List Grouped by Date */}
      {groupedByDate.length === 0 ? (
        <div className="glass-card flex flex-col items-center rounded-[26px] px-6 py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/12 text-blue-600">
            <ArrowLeftRight className="h-6 w-6" />
          </div>
          <h2 className="text-sm font-bold text-slate-900">Belum Ada Riwayat Transaksi</h2>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
            {activeAdvancedFilterCount > 0 || typeFilter !== 'all'
              ? 'Tidak ada transaksi yang cocok dengan filter saat ini.'
              : 'Tekan tombol + biru di bawah untuk mencatat pemasukan, pengeluaran, atau transfer pertama Anda.'}
          </p>
          {activeAdvancedFilterCount > 0 ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filter</span>
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([dateKey, items]) => (
            <section key={dateKey} className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                {formatDateGroupLabel(dateKey)}
              </h2>

              <div className="glass-card divide-y divide-white/60 overflow-hidden rounded-[24px]">
                {items.map((tx) => {
                  const category = categories.find((c) => c.id === tx.category_id);
                  const fromAcc = accounts.find((a) => a.id === tx.account_id);
                  const toAcc = accounts.find((a) => a.id === tx.to_account_id);

                  const title =
                    tx.note ||
                    (tx.type === 'transfer'
                      ? `Transfer ke ${toAcc?.name ?? 'Akun'}`
                      : category?.name ?? 'Transaksi');

                  const accountLabel =
                    tx.type === 'transfer'
                      ? `${fromAcc?.name ?? '?'} → ${toAcc?.name ?? '?'}`
                      : `${fromAcc?.name ?? 'Akun'}${category ? ` • ${category.name}` : ''}`;

                  const amountColor =
                    tx.type === 'income'
                      ? 'text-emerald-600'
                      : tx.type === 'expense'
                      ? 'text-rose-600'
                      : 'text-blue-600';

                  const signedAmount =
                    tx.type === 'income'
                      ? formatIDR(tx.amount, { showSign: true })
                      : tx.type === 'expense'
                      ? formatIDR(-tx.amount)
                      : formatIDR(tx.amount);

                  return (
                    <div key={tx.id} className="px-4 py-3.5 transition hover:bg-white/40">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                            style={{
                              backgroundColor:
                                tx.type === 'transfer'
                                  ? 'rgba(59,130,246,0.14)'
                                  : `${category?.color ?? '#3B82F6'}22`,
                              color:
                                tx.type === 'transfer' ? '#2563EB' : category?.color ?? '#2563EB',
                            }}
                          >
                            {tx.type === 'transfer' ? (
                              <ArrowLeftRight className="h-4.5 w-4.5" />
                            ) : (
                              <DynamicIcon name={category?.icon ?? 'tag'} className="h-4.5 w-4.5" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {title}
                              </p>
                              {tx.payment_method ? (
                                <span className="shrink-0 rounded-full bg-blue-500/12 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                  {tx.payment_method}
                                </span>
                              ) : null}
                            </div>
                            <p className="truncate text-[11px] font-medium text-slate-500">
                              {accountLabel}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className={`text-sm font-bold ${amountColor}`}>
                            {hideBalances ? 'Rp ••••••' : signedAmount}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              aria-label="Edit transaksi"
                              className="rounded-lg p-1 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteId((curr) => (curr === tx.id ? null : tx.id))
                              }
                              aria-label="Hapus transaksi"
                              className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {confirmDeleteId === tx.id ? (
                        <div className="mt-2.5 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-xs">
                          <span className="font-medium text-rose-800">
                            Hapus transaksi ini? Saldo akun akan dikembalikan.
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg bg-white px-2.5 py-1 font-semibold text-slate-700"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(tx.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Advanced Filter Modal */}
      <GlassModal
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title="Filter Lanjutan"
        subtitle="Saring riwayat berdasarkan akun, kategori, metode bayar, dan bulan."
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Akun / Dompet
            </label>
            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="glass-input w-full rounded-2xl px-4 py-2.5 text-sm text-slate-900"
            >
              <option value="all">Semua Akun</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Kategori</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="glass-input w-full rounded-2xl px-4 py-2.5 text-sm text-slate-900"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.type === 'income' ? 'Pemasukan' : 'Pengeluaran'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Metode Pembayaran
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMethodFilter('all')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  methodFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'border border-white/80 bg-white/70 text-slate-600'
                }`}
              >
                Semua
              </button>
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethodFilter(m)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    methodFilter === m
                      ? 'bg-blue-600 text-white'
                      : 'border border-white/80 bg-white/70 text-slate-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Bulan</label>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="glass-input w-full rounded-2xl px-4 py-2.5 text-sm text-slate-900"
            >
              <option value="all">Semua Bulan</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setFilterModalOpen(false);
              }}
              className="flex-1 rounded-2xl border border-slate-200 bg-white/75 py-2.5 text-xs font-semibold text-slate-700"
            >
              Reset Filter
            </button>
            <button
              type="button"
              onClick={() => setFilterModalOpen(false)}
              className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 text-xs font-semibold text-white"
            >
              Terapkan
            </button>
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
