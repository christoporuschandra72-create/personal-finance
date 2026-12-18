'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  ChevronRight,
  CreditCard,
  Eye,
  EyeOff,
  PiggyBank,
  Plus,
  Settings,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { DynamicIcon } from '@/components/ui/IconMap';
import { GlassModal } from '@/components/ui/GlassModal';
import { useFinance } from '@/context/FinanceContext';
import { ACCOUNT_COLORS, CHART_COLORS } from '@/lib/constants';
import {
  formatIDR,
  formatMonthLabel,
  getCurrentMonthISO,
  getTimeGreeting,
} from '@/lib/format';
import type { Account } from '@/types/finance';

interface HomeDashboardProps {
  onOpenAddAccount: () => void;
  onSelectAccount: (account: Account) => void;
  onNavigateProfile: () => void;
}

export function HomeDashboard({
  onOpenAddAccount,
  onSelectAccount,
  onNavigateProfile,
}: HomeDashboardProps) {
  const { user, accounts, transactions, categories, budgets, hideBalances, toggleHideBalances } =
    useFinance();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthISO());
  const [notifOpen, setNotifOpen] = useState(false);

  const greeting = getTimeGreeting();

  const { totalNetWorth, liquidTotal, investmentTotal } = useMemo(() => {
    let liquid = 0;
    let invest = 0;
    for (const acc of accounts) {
      if (acc.type === 'Investasi') {
        invest += acc.balance;
      } else {
        liquid += acc.balance;
      }
    }
    return {
      totalNetWorth: liquid + invest,
      liquidTotal: liquid,
      investmentTotal: invest,
    };
  }, [accounts]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>([getCurrentMonthISO()]);
    for (const tx of transactions) {
      if (tx.date?.length >= 7) set.add(tx.date.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const { totalMonthSpending, spendingBreakdown } = useMemo(() => {
    const monthExpenses = transactions.filter(
      (tx) => tx.type === 'expense' && tx.date.startsWith(selectedMonth)
    );
    const byCategory = new Map<string, number>();
    let sum = 0;

    for (const tx of monthExpenses) {
      sum += tx.amount;
      const key = tx.category_id ?? 'uncategorized';
      byCategory.set(key, (byCategory.get(key) ?? 0) + tx.amount);
    }

    const items = Array.from(byCategory.entries())
      .map(([catId, amount], idx) => {
        const cat = categories.find((c) => c.id === catId);
        return {
          id: catId,
          name: cat?.name ?? 'Lainnya',
          amount,
          color: cat?.color ?? CHART_COLORS[idx % CHART_COLORS.length],
          percentage: sum > 0 ? Math.round((amount / sum) * 100) : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return { totalMonthSpending: sum, spendingBreakdown: items };
  }, [transactions, categories, selectedMonth]);

  const budgetAlerts = useMemo(() => {
    const currentMonth = getCurrentMonthISO();
    const monthBudgets = budgets.filter((b) => b.month === currentMonth);
    return monthBudgets
      .map((b) => {
        const spent = transactions
          .filter(
            (t) =>
              t.type === 'expense' &&
              t.category_id === b.category_id &&
              t.date.startsWith(currentMonth)
          )
          .reduce((acc, t) => acc + t.amount, 0);
        const pct = b.amount > 0 ? (spent / b.amount) * 100 : 0;
        const catName = categories.find((c) => c.id === b.category_id)?.name ?? 'Kategori';
        return { id: b.id, catName, spent, limit: b.amount, pct };
      })
      .filter((item) => item.pct >= 80);
  }, [budgets, transactions, categories]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <p className="text-xs font-medium text-slate-500">{greeting},</p>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {user?.name ?? 'Pengguna'} 👋
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label="Notifikasi"
            className="glass-card relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:scale-105"
          >
            <Bell className="h-4.5 w-4.5" />
            {budgetAlerts.length > 0 ? (
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            ) : null}
          </button>
          <button
            type="button"
            onClick={onNavigateProfile}
            aria-label="Pengaturan & Profil"
            className="glass-card flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition hover:scale-105"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* Hero Card: Total Balance */}
      <section className="glass-hero relative overflow-hidden rounded-[28px] p-5 text-white sm:p-6">
        <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-72 rotate-12 rounded-full bg-white/25 blur-xl" />
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-sky-200/25 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-indigo-300/30 blur-2xl" />

        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-white/85">Total Balance</span>
              <button
                type="button"
                onClick={toggleHideBalances}
                aria-label={hideBalances ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-white/90 transition hover:bg-white/25"
              >
                {hideBalances ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>

            <p className="mt-1.5 text-3xl font-bold tracking-tight sm:text-4xl">
              {hideBalances ? 'Rp ••••••••' : formatIDR(totalNetWorth)}
            </p>
            <p className="mt-1 text-xs text-white/80">
              Total kekayaan bersih dari {accounts.length} akun
            </p>
          </div>

          <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/20 backdrop-blur-md">
            <CreditCard className="h-6 w-6 text-white" />
          </div>
        </div>

        {/* Liquid vs Investment Breakdown */}
        <div className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/25 pt-4">
          <div className="rounded-2xl bg-white/15 px-3.5 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80">
              <PiggyBank className="h-3.5 w-3.5" />
              <span>Uang Likuid</span>
            </div>
            <p className="mt-0.5 text-sm font-bold text-white sm:text-base">
              {hideBalances ? 'Rp ••••••' : formatIDR(liquidTotal)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 px-3.5 py-2.5 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Aset Investasi</span>
            </div>
            <p className="mt-0.5 text-sm font-bold text-white sm:text-base">
              {hideBalances ? 'Rp ••••••' : formatIDR(investmentTotal)}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Grid (Responsive: 1 col mobile, 2 cols desktop) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Accounts & Wallets */}
        <section className="glass-card rounded-[26px] p-5">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Accounts &amp; Wallets</h2>
            <button
              type="button"
              onClick={onOpenAddAccount}
              className="inline-flex items-center gap-1 rounded-full bg-blue-500/12 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Akun</span>
            </button>
          </div>

          {accounts.length === 0 ? (
            <div className="glass-card-subtle flex flex-col items-center rounded-2xl px-5 py-8 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/15 to-indigo-500/15 text-blue-600">
                <Wallet className="h-7 w-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Belum Ada Akun / Dompet</h3>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                Mulai kelola keuangan Anda dengan menambahkan rekening bank, e-wallet, uang tunai,
                atau akun investasi pertama.
              </p>
              <button
                type="button"
                onClick={onOpenAddAccount}
                className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.3)] transition hover:brightness-105"
              >
                <Plus className="h-4 w-4" />
                <span>+ Tambah Akun</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {accounts.map((acc) => {
                const colorMeta =
                  ACCOUNT_COLORS.find((c) => c.value === acc.color) ?? ACCOUNT_COLORS[0];
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onSelectAccount(acc)}
                    className="glass-card-subtle flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition hover:bg-white/80 active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${colorMeta.softBgClass} ${colorMeta.textClass}`}
                      >
                        <DynamicIcon name={acc.icon} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{acc.name}</p>
                        <p className="text-[11px] font-medium text-slate-500">{acc.type}</p>
                      </div>
                    </div>

                    <div className="ml-2 flex items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900">
                        {hideBalances ? 'Rp ••••••' : formatIDR(acc.balance)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Spending Overview */}
        <section className="glass-card rounded-[26px] p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">Spending Overview</h2>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Pilih bulan pengeluaran"
              className="glass-input rounded-full px-3 py-1 text-xs font-semibold text-slate-700"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m === getCurrentMonthISO() ? 'Bulan Ini' : formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>

          {spendingBreakdown.length === 0 ? (
            <div className="glass-card-subtle flex flex-col items-center justify-center rounded-2xl px-5 py-10 text-center">
              <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10 text-blue-600">
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-slate-800">Belum Ada Pengeluaran</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Catat pengeluaran pada {formatMonthLabel(selectedMonth)} melalui tombol + di bawah
                untuk melihat grafik persentase per kategori.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              {/* Donut Chart */}
              <div className="relative h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={spendingBreakdown}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {spendingBreakdown.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatIDR(value)}
                      contentStyle={{
                        background: 'rgba(255,255,255,0.92)',
                        borderRadius: '14px',
                        border: '1px solid rgba(255,255,255,0.8)',
                        boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                  <span className="text-[10px] font-medium text-slate-500">Total Spent</span>
                  <span className="mt-0.5 text-xs font-bold text-slate-900">
                    {hideBalances ? 'Rp ••••' : formatIDR(totalMonthSpending, { compact: true })}
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="w-full flex-1 space-y-2">
                {spendingBreakdown.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate font-medium text-slate-700">{item.name}</span>
                    </div>
                    <div className="ml-2 flex shrink-0 items-center gap-2">
                      <span className="text-slate-500">
                        {hideBalances ? '•••' : formatIDR(item.amount, { compact: true })}
                      </span>
                      <span className="w-9 text-right font-bold text-slate-900">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Notification Modal */}
      <GlassModal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notifikasi & Pengingat"
        subtitle="Status anggaran bulan ini"
      >
        {budgetAlerts.length === 0 ? (
          <div className="glass-card-subtle rounded-2xl p-5 text-center text-xs text-slate-600">
            Semua anggaran bulan ini masih aman terkendali. Belum ada peringatan baru.
          </div>
        ) : (
          <div className="space-y-2.5">
            {budgetAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-2xl border p-3.5 text-xs ${
                  alert.pct >= 100
                    ? 'border-rose-200 bg-rose-50/85 text-rose-800'
                    : 'border-amber-200 bg-amber-50/85 text-amber-800'
                }`}
              >
                <p className="font-bold">
                  {alert.catName}: {Math.round(alert.pct)}% terpakai
                </p>
                <p className="mt-0.5">
                  Terpakai {formatIDR(alert.spent)} dari batas {formatIDR(alert.limit)}.
                </p>
              </div>
            ))}
          </div>
        )}
      </GlassModal>
    </div>
  );
}
