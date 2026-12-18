'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Info, Sparkles } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { useFinance } from '@/context/FinanceContext';
import { PAYMENT_METHODS } from '@/lib/constants';
import { formatIDR, formatNumberInput, getTodayISO, parseRupiahInput } from '@/lib/format';
import type { PaymentMethod, Transaction, TransactionType } from '@/types/finance';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  editingTransaction?: Transaction | null;
}

export function TransactionModal({
  open,
  onClose,
  editingTransaction,
}: TransactionModalProps) {
  const { accounts, categories, addCategory, addTransaction, editTransaction, showToast } =
    useFinance();

  const [type, setType] = useState<TransactionType>('expense');
  const [amountDisplay, setAmountDisplay] = useState('');
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [manualCategoryLabel, setManualCategoryLabel] = useState('');
  const [saveAsNewCategory, setSaveAsNewCategory] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === 'income'),
    [categories]
  );
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  useEffect(() => {
    if (!open) return;
    setSaveAsNewCategory(false);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountDisplay(formatNumberInput(String(Math.round(editingTransaction.amount))));
      setAccountId(editingTransaction.account_id);
      setToAccountId(editingTransaction.to_account_id ?? '');
      setCategoryId(editingTransaction.category_id ?? '');
      setPaymentMethod(editingTransaction.payment_method ?? 'QRIS');
      setDate(editingTransaction.date);

      const cat = categories.find((c) => c.id === editingTransaction.category_id);
      const isOtherCat = Boolean(cat && cat.name.toLowerCase().includes('lainnya'));
      if (isOtherCat && editingTransaction.note) {
        const parts = editingTransaction.note.split(' — ');
        setManualCategoryLabel(parts[0] ?? '');
        setNote(parts.slice(1).join(' — '));
      } else {
        setManualCategoryLabel('');
        setNote(editingTransaction.note);
      }
    } else {
      setType('expense');
      setAmountDisplay('');
      setAccountId(accounts[0]?.id ?? '');
      setToAccountId(accounts[1]?.id ?? '');
      setCategoryId(expenseCategories[0]?.id ?? '');
      setManualCategoryLabel('');
      setPaymentMethod('QRIS');
      setDate(getTodayISO());
      setNote('');
    }
  }, [open, editingTransaction, accounts, categories, expenseCategories]);

  const handleTabChange = (nextType: TransactionType) => {
    setType(nextType);
    setManualCategoryLabel('');
    setSaveAsNewCategory(false);
    if (nextType === 'income') {
      if (!incomeCategories.some((c) => c.id === categoryId)) {
        setCategoryId(incomeCategories[0]?.id ?? '');
      }
    } else if (nextType === 'expense') {
      if (!expenseCategories.some((c) => c.id === categoryId)) {
        setCategoryId(expenseCategories[0]?.id ?? '');
      }
    } else if (nextType === 'transfer') {
      if (!toAccountId || toAccountId === accountId) {
        const alternative = accounts.find((a) => a.id !== accountId);
        setToAccountId(alternative?.id ?? '');
      }
    }
  };

  const selectedToAccount = accounts.find((a) => a.id === toAccountId);
  const activeCategories = type === 'income' ? incomeCategories : expenseCategories;
  const selectedCategory = activeCategories.find((c) => c.id === categoryId);
  const isManualOtherCategory =
    type !== 'transfer' && Boolean(selectedCategory?.name.toLowerCase().includes('lainnya'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseRupiahInput(amountDisplay);
    if (amount <= 0) {
      showToast('Masukkan nominal lebih dari Rp 0.', 'warning');
      return;
    }
    if (!accountId) {
      showToast('Pilih akun terlebih dahulu.', 'warning');
      return;
    }
    if (type === 'transfer') {
      if (accounts.length < 2) {
        showToast('Tambahkan minimal 2 akun untuk melakukan Transfer / Top-Up.', 'warning');
        return;
      }
      if (!toAccountId || toAccountId === accountId) {
        showToast('Pilih akun tujuan yang berbeda dari akun asal.', 'warning');
        return;
      }
    }

    const trimmedManual = manualCategoryLabel.trim();
    if (isManualOtherCategory && !trimmedManual) {
      showToast(
        `Silakan ketik manual nama ${type === 'income' ? 'pemasukan' : 'pengeluaran'} lainnya.`,
        'warning'
      );
      return;
    }

    setSaving(true);
    try {
      let resolvedCategoryId = type === 'transfer' ? null : categoryId || null;
      let resolvedNote = note.trim();

      if (isManualOtherCategory && trimmedManual) {
        if (saveAsNewCategory) {
          const existingMatch = activeCategories.find(
            (c) => c.name.toLowerCase() === trimmedManual.toLowerCase()
          );
          if (existingMatch) {
            resolvedCategoryId = existingMatch.id;
          } else {
            const createdCat = await addCategory({
              name: trimmedManual,
              type: type === 'income' ? 'income' : 'expense',
              icon: type === 'income' ? 'plus-circle' : 'tag',
              color: type === 'income' ? '#10B981' : '#3B82F6',
            });
            resolvedCategoryId = createdCat.id;
          }
        } else {
          resolvedNote = resolvedNote ? `${trimmedManual} — ${resolvedNote}` : trimmedManual;
        }
      }

      const payload = {
        type,
        amount,
        account_id: accountId,
        to_account_id: type === 'transfer' ? toAccountId : null,
        category_id: resolvedCategoryId,
        payment_method: type === 'expense' ? paymentMethod : null,
        date,
        note: resolvedNote,
      };

      if (editingTransaction) {
        await editTransaction(editingTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaksi' : 'Catat Cepat Transaksi'}
      subtitle="Saldo akun akan diperbarui secara otomatis."
    >
      {/* 3 Main Tabs */}
      <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/60 p-1">
        <button
          type="button"
          onClick={() => handleTabChange('income')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition ${
            type === 'income'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ArrowDownLeft className="h-3.5 w-3.5" />
          <span>Pemasukan</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('expense')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition ${
            type === 'expense'
              ? 'bg-rose-500 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
          <span>Pengeluaran</span>
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('transfer')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-semibold transition ${
            type === 'transfer'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          <span>Transfer</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Nominal */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Nominal (Rp)</label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-slate-500">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              required
              value={amountDisplay}
              onChange={(e) => setAmountDisplay(formatNumberInput(e.target.value))}
              placeholder="0"
              className="glass-input w-full rounded-2xl py-3.5 pl-12 pr-4 text-lg font-bold text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Account Selection */}
        {type === 'transfer' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Akun Asal</label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                required
                className="glass-input w-full rounded-2xl px-3.5 py-3 text-xs font-semibold text-slate-900"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({formatIDR(acc.balance, { compact: true })})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Akun Tujuan</label>
              <select
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                required
                className="glass-input w-full rounded-2xl px-3.5 py-3 text-xs font-semibold text-slate-900"
              >
                <option value="">Pilih tujuan...</option>
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.type})
                    </option>
                  ))}
              </select>
            </div>
          </div>
        ) : (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              {type === 'income' ? 'Akun Tujuan (Uang Masuk)' : 'Akun Sumber (Uang Keluar)'}
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              required
              className="glass-input w-full rounded-2xl px-4 py-3 text-sm font-medium text-slate-900"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} — {formatIDR(acc.balance)}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Transfer Helper Info */}
        {type === 'transfer' ? (
          <div className="flex items-start gap-2 rounded-2xl border border-blue-200/80 bg-blue-50/75 px-3.5 py-2.5 text-[11px] leading-relaxed text-blue-800">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
            <span>
              {selectedToAccount?.type === 'Investasi'
                ? 'Top-up ke akun Investasi otomatis menambah Modal Investasi dan tidak dihitung sebagai pengeluaran.'
                : 'Transfer / Top-Up antar akun tidak dihitung sebagai pemasukan atau pengeluaran bulanan.'}
            </span>
          </div>
        ) : null}

        {/* Category (Income & Expense) */}
        {type !== 'transfer' ? (
          <div className="space-y-2.5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setManualCategoryLabel('');
                  setSaveAsNewCategory(false);
                }}
                required
                className="glass-input w-full rounded-2xl px-4 py-3 text-sm font-medium text-slate-900"
              >
                {activeCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {isManualOtherCategory ? (
              <div className="glass-card-subtle space-y-2.5 rounded-2xl border-blue-200/80 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    Ketik Manual {type === 'income' ? 'Pemasukan' : 'Pengeluaran'} Lainnya
                  </span>
                </div>
                <input
                  type="text"
                  required
                  value={manualCategoryLabel}
                  onChange={(e) => setManualCategoryLabel(e.target.value)}
                  placeholder={
                    type === 'income'
                      ? 'Contoh: Jual barang bekas, Cashback, Bunga bank'
                      : 'Contoh: Parkir, Donasi, Biaya admin, Laundry'
                  }
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
                />
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={saveAsNewCategory}
                    onChange={(e) => setSaveAsNewCategory(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Simpan juga sebagai kategori baru di daftar kategori</span>
                </label>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Payment Method Chips (Expense only) */}
        {type === 'expense' ? (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Metode Pembayaran
            </label>
            <div className="flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((method) => {
                const selected = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'border border-white/80 bg-white/65 text-slate-600 hover:bg-white'
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Date & Note */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Tanggal</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Catatan {isManualOtherCategory ? '(Opsional)' : ''}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === 'transfer'
                  ? 'Contoh: Top-up Reksa Dana'
                  : isManualOtherCategory
                  ? 'Detail tambahan...'
                  : 'Contoh: Kopi pagi'
              }
              className="glass-input w-full rounded-2xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-slate-200/80 bg-white/70 py-3 text-sm font-semibold text-slate-700 transition hover:bg-white"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.35)] transition hover:brightness-105 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
