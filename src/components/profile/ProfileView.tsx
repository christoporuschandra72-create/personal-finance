'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Database,
  Download,
  LogOut,
  Plus,
  Tags,
  Trash2,
  Wallet,
} from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { DynamicIcon } from '@/components/ui/IconMap';
import { useFinance } from '@/context/FinanceContext';
import {
  ACCOUNT_COLORS,
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
} from '@/lib/constants';
import { formatIDR, getTodayISO } from '@/lib/format';
import type { Account, CategoryType } from '@/types/finance';

interface ProfileViewProps {
  onOpenAddAccount: () => void;
  onSelectAccount: (account: Account) => void;
}

function escapeCsvField(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function ProfileView({ onOpenAddAccount, onSelectAccount }: ProfileViewProps) {
  const {
    user,
    storageMode,
    accounts,
    categories,
    transactions,
    hideBalances,
    addCategory,
    removeCategory,
    signOut,
    showToast,
  } = useFinance();

  const [accountsModalOpen, setAccountsModalOpen] = useState(false);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);

  const [catTab, setCatTab] = useState<CategoryType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('tag');
  const [newCatColor, setNewCatColor] = useState('#3B82F6');
  const [savingCat, setSavingCat] = useState(false);

  const initials = useMemo(() => {
    const name = user?.name?.trim() || 'BF';
    const parts = name.split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }, [user]);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === catTab),
    [categories, catTab]
  );

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      showToast('Nama kategori wajib diisi.', 'warning');
      return;
    }
    setSavingCat(true);
    try {
      await addCategory({
        name: newCatName,
        type: catTab,
        icon: newCatIcon,
        color: newCatColor,
      });
      setNewCatName('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah kategori.', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleExportCSV = () => {
    if (transactions.length === 0) {
      showToast('Belum ada transaksi untuk diekspor.', 'warning');
      return;
    }

    const header = [
      'Tanggal',
      'Tipe',
      'Nominal (IDR)',
      'Akun Asal',
      'Akun Tujuan',
      'Kategori',
      'Metode Pembayaran',
      'Catatan',
    ];

    const rows = transactions.map((tx) => {
      const fromAcc = accounts.find((a) => a.id === tx.account_id)?.name ?? '';
      const toAcc = tx.to_account_id
        ? accounts.find((a) => a.id === tx.to_account_id)?.name ?? ''
        : '';
      const cat = tx.category_id
        ? categories.find((c) => c.id === tx.category_id)?.name ?? ''
        : '';

      return [
        escapeCsvField(tx.date),
        escapeCsvField(tx.type),
        String(tx.amount),
        escapeCsvField(fromAcc),
        escapeCsvField(toAcc),
        escapeCsvField(cat),
        escapeCsvField(tx.payment_method ?? ''),
        escapeCsvField(tx.note ?? ''),
      ].join(',');
    });

    const csvContent = `\uFEFF${header.map(escapeCsvField).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `blueflow-transaksi-${getTodayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Laporan CSV berhasil diunduh.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="pt-1">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Profile</h1>
        <p className="text-xs text-slate-500">Pengaturan akun, kategori, dan ekspor data</p>
      </header>

      {/* User Info Card */}
      <section className="glass-card rounded-[26px] p-5">
        <div className="flex items-center gap-4">
          <div className="glass-hero flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold text-slate-900">{user?.name}</h2>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-blue-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
              <Database className="h-3 w-3" />
              <span>
                {storageMode === 'supabase'
                  ? 'Supabase Cloud Sync'
                  : user?.isDemo
                  ? 'Mode Demo (LocalStorage)'
                  : 'Mode Lokal (LocalStorage)'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Settings Menu */}
      <section className="glass-card divide-y divide-white/60 overflow-hidden rounded-[26px]">
        <button
          type="button"
          onClick={() => setAccountsModalOpen(true)}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-white/45"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-600">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Kelola Akun &amp; Dompet</p>
              <p className="text-xs text-slate-500">{accounts.length} akun terdaftar</p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => setCategoriesModalOpen(true)}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-white/45"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600">
              <Tags className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Kelola Kategori</p>
              <p className="text-xs text-slate-500">
                {categories.length} kategori pemasukan &amp; pengeluaran
              </p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={handleExportCSV}
          className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-white/45"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Export CSV</p>
              <p className="text-xs text-slate-500">
                Unduh laporan {transactions.length} transaksi (.csv)
              </p>
            </div>
          </div>
          <ChevronRight className="h-4.5 w-4.5 text-slate-400" />
        </button>
      </section>

      {/* Sign Out */}
      <button
        type="button"
        onClick={signOut}
        className="glass-card flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50/80"
      >
        <LogOut className="h-4.5 w-4.5" />
        <span>Sign Out</span>
      </button>

      {/* Manage Accounts Modal */}
      <GlassModal
        open={accountsModalOpen}
        onClose={() => setAccountsModalOpen(false)}
        title="Kelola Akun & Dompet"
        subtitle="Klik akun untuk melihat detail, edit, atau hapus."
      >
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              setAccountsModalOpen(false);
              onOpenAddAccount();
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 text-xs font-semibold text-white shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Akun Baru</span>
          </button>

          {accounts.length === 0 ? (
            <div className="glass-card-subtle rounded-2xl p-6 text-center text-xs text-slate-500">
              Belum ada akun atau dompet yang ditambahkan.
            </div>
          ) : (
            <div className="space-y-2">
              {accounts.map((acc) => {
                const colorMeta =
                  ACCOUNT_COLORS.find((c) => c.value === acc.color) ?? ACCOUNT_COLORS[0];
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setAccountsModalOpen(false);
                      onSelectAccount(acc);
                    }}
                    className="glass-card-subtle flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition hover:bg-white/85"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${colorMeta.softBgClass} ${colorMeta.textClass}`}
                      >
                        <DynamicIcon name={acc.icon} className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{acc.name}</p>
                        <p className="text-[11px] text-slate-500">{acc.type}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-800">
                      {hideBalances ? 'Rp ••••••' : formatIDR(acc.balance)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </GlassModal>

      {/* Manage Categories Modal */}
      <GlassModal
        open={categoriesModalOpen}
        onClose={() => setCategoriesModalOpen(false)}
        title="Kelola Kategori"
        subtitle="Tambah atau hapus kategori pemasukan dan pengeluaran."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 rounded-2xl bg-slate-200/60 p-1">
            <button
              type="button"
              onClick={() => setCatTab('expense')}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                catTab === 'expense' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => setCatTab('income')}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                catTab === 'income' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
              }`}
            >
              Pemasukan
            </button>
          </div>

          <form onSubmit={handleCreateCategory} className="glass-card-subtle space-y-3 rounded-2xl p-3.5">
            <p className="text-xs font-bold text-slate-800">Tambah Kategori Baru</p>
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nama kategori (mis. Kopi, Kos, Bonus)"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900"
            />

            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_ICON_OPTIONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setNewCatIcon(ic)}
                  className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                    newCatIcon === ic
                      ? 'border-blue-500 bg-blue-50 text-blue-600'
                      : 'border-white/70 bg-white/60 text-slate-600'
                  }`}
                >
                  <DynamicIcon name={ic} className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_COLOR_OPTIONS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setNewCatColor(col)}
                  className={`h-6 w-6 rounded-full transition ${
                    newCatColor === col ? 'scale-110 ring-2 ring-blue-600 ring-offset-1' : ''
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={savingCat}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{savingCat ? 'Menambah...' : 'Tambah Kategori'}</span>
            </button>
          </form>

          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {filteredCategories.map((cat) => (
              <div
                key={cat.id}
                className="glass-card-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${cat.color}22`, color: cat.color }}
                  >
                    <DynamicIcon name={cat.icon} className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">{cat.name}</span>
                </div>

                <button
                  type="button"
                  onClick={() => removeCategory(cat.id)}
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </GlassModal>
    </div>
  );
}
