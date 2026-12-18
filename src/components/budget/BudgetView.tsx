'use client';

import React, { useMemo, useState } from 'react';
import { Pencil, PieChart, Plus, Trash2 } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { DynamicIcon } from '@/components/ui/IconMap';
import { useFinance } from '@/context/FinanceContext';
import {
  formatIDR,
  formatMonthLabel,
  formatNumberInput,
  getCurrentMonthISO,
  parseRupiahInput,
} from '@/lib/format';
import type { Budget } from '@/types/finance';

export function BudgetView() {
  const { budgets, categories, transactions, hideBalances, saveBudget, removeBudget, showToast } =
    useFinance();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [limitDisplay, setLimitDisplay] = useState('');
  const [saving, setSaving] = useState(false);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const monthOptions = useMemo(() => {
    const set = new Set<string>([getCurrentMonthISO()]);
    for (const b of budgets) set.add(b.month);
    for (const tx of transactions) {
      if (tx.date?.length >= 7) set.add(tx.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [budgets, transactions]);

  const monthBudgets = useMemo(() => {
    return budgets
      .filter((b) => b.month === selectedMonth)
      .map((b) => {
        const category = categories.find((c) => c.id === b.category_id);
        const spent = transactions
          .filter(
            (tx) =>
              tx.type === 'expense' &&
              tx.category_id === b.category_id &&
              tx.date.startsWith(selectedMonth)
          )
          .reduce((sum, tx) => sum + tx.amount, 0);
        const pct = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
        return { budget: b, category, spent, pct };
      })
      .sort((a, b) => b.pct - a.pct);
  }, [budgets, categories, transactions, selectedMonth]);

  const { totalBudgeted, totalSpent, totalPct } = useMemo(() => {
    const budgeted = monthBudgets.reduce((sum, item) => sum + item.budget.amount, 0);
    const spent = monthBudgets.reduce((sum, item) => sum + item.spent, 0);
    const pct = budgeted > 0 ? Math.round((spent / budgeted) * 100) : 0;
    return { totalBudgeted: budgeted, totalSpent: spent, totalPct: pct };
  }, [monthBudgets]);

  const openCreateModal = () => {
    setEditingBudget(null);
    const unbudgeted = expenseCategories.find(
      (cat) => !monthBudgets.some((mb) => mb.budget.category_id === cat.id)
    );
    setCategoryId(unbudgeted?.id ?? expenseCategories[0]?.id ?? '');
    setLimitDisplay('');
    setModalOpen(true);
  };

  const openEditModal = (b: Budget) => {
    setEditingBudget(b);
    setCategoryId(b.category_id);
    setLimitDisplay(formatNumberInput(String(Math.round(b.amount))));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parseRupiahInput(limitDisplay);
    if (!categoryId) {
      showToast('Pilih kategori pengeluaran terlebih dahulu.', 'warning');
      return;
    }
    if (limit <= 0) {
      showToast('Masukkan batas anggaran lebih dari Rp 0.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await saveBudget({
        category_id: categoryId,
        amount: limit,
        month: selectedMonth,
      });
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan anggaran.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeBudget(id);
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus anggaran.', 'error');
    }
  };

  const getBarColorClass = (pct: number) => {
    if (pct >= 100) return 'bg-gradient-to-r from-rose-500 to-red-600';
    if (pct >= 80) return 'bg-gradient-to-r from-amber-400 to-orange-500';
    return 'bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-600';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Budget</h1>
          <p className="text-xs text-slate-500">Kontrol batas pengeluaran per kategori</p>
        </div>
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          aria-label="Pilih bulan anggaran"
          className="glass-input rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700"
        >
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {formatMonthLabel(m)}
            </option>
          ))}
        </select>
      </header>

      {/* Monthly Budget Summary Card */}
      <section className="glass-card rounded-[26px] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Monthly Budget</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {hideBalances ? 'Rp ••••••••' : formatIDR(totalBudgeted)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">Terpakai</p>
            <p className="mt-1 text-base font-bold text-slate-800 sm:text-lg">
              {hideBalances ? 'Rp ••••••' : formatIDR(totalSpent)}
            </p>
          </div>
        </div>

        {/* Summary Progress Bar */}
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200/75">
          <div
            className={`h-full rounded-full transition-all duration-500 ${getBarColorClass(totalPct)}`}
            style={{ width: `${Math.min(100, totalPct)}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-xs">
          <span
            className={`font-semibold ${
              totalPct >= 100
                ? 'text-rose-600'
                : totalPct >= 80
                ? 'text-amber-600'
                : 'text-blue-600'
            }`}
          >
            {totalPct}% dari anggaran terpakai
          </span>
          <span className="text-slate-500">
            Sisa:{' '}
            <strong className="text-slate-800">
              {hideBalances ? '••••' : formatIDR(Math.max(0, totalBudgeted - totalSpent))}
            </strong>
          </span>
        </div>
      </section>

      {/* Categories Budget List */}
      <section className="glass-card rounded-[26px] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Categories</h2>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1 rounded-full bg-blue-500/12 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-500/20"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Atur Budget</span>
          </button>
        </div>

        {monthBudgets.length === 0 ? (
          <div className="glass-card-subtle flex flex-col items-center rounded-2xl px-5 py-10 text-center">
            <div className="mb-3 flex h-13 w-13 items-center justify-center rounded-2xl bg-blue-500/12 text-blue-600">
              <PieChart className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Belum Ada Anggaran</h3>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              Tetapkan batas pengeluaran bulanan untuk setiap kategori agar keuangan tetap terjaga.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.3)]"
            >
              <Plus className="h-4 w-4" />
              <span>+ Tambah Budget Kategori</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {monthBudgets.map(({ budget, category, spent, pct }) => (
              <div
                key={budget.id}
                className="glass-card-subtle rounded-2xl p-4 transition hover:bg-white/75"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: `${category?.color ?? '#3B82F6'}22`,
                        color: category?.color ?? '#2563EB',
                      }}
                    >
                      <DynamicIcon name={category?.icon ?? 'tag'} className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {category?.name ?? 'Kategori'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {hideBalances
                          ? '•••• / ••••'
                          : `${formatIDR(spent)} / ${formatIDR(budget.amount)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        pct >= 100
                          ? 'text-rose-600'
                          : pct >= 80
                          ? 'text-amber-600'
                          : 'text-slate-800'
                      }`}
                    >
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(budget)}
                      aria-label={`Edit budget ${category?.name ?? ''}`}
                      className="rounded-xl bg-white/80 p-1.5 text-slate-500 transition hover:text-blue-600"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/75">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getBarColorClass(
                      pct
                    )}`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add/Edit Budget Modal */}
      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? 'Edit Anggaran Kategori' : 'Atur Anggaran Kategori'}
        subtitle={`Bulan ${formatMonthLabel(selectedMonth)}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Kategori Pengeluaran
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={Boolean(editingBudget)}
              required
              className="glass-input w-full rounded-2xl px-4 py-3 text-sm font-medium text-slate-900 disabled:opacity-70"
            >
              {expenseCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Batas Anggaran Bulanan (Rp)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                required
                value={limitDisplay}
                onChange={(e) => setLimitDisplay(formatNumberInput(e.target.value))}
                placeholder="1.000.000"
                className="glass-input w-full rounded-2xl py-3 pl-11 pr-4 text-sm font-bold text-slate-900"
              />
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            {editingBudget ? (
              <button
                type="button"
                onClick={() => handleDelete(editingBudget.id)}
                className="flex items-center justify-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 rounded-2xl border border-slate-200 bg-white/75 py-3 text-sm font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.35)] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </GlassModal>
    </div>
  );
}
