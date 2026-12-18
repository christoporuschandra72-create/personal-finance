'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { DynamicIcon } from '@/components/ui/IconMap';
import { useFinance } from '@/context/FinanceContext';
import { ACCOUNT_COLORS } from '@/lib/constants';
import { formatDateGroupLabel, formatIDR, formatNumberInput, parseRupiahInput } from '@/lib/format';
import type { Account } from '@/types/finance';

interface AccountDetailModalProps {
  account: Account | null;
  onClose: () => void;
  onEdit: (account: Account) => void;
}

export function AccountDetailModal({ account, onClose, onEdit }: AccountDetailModalProps) {
  const { transactions, categories, hideBalances, updateInvestmentValue, removeAccount, showToast } =
    useFinance();

  const [showValuationForm, setShowValuationForm] = useState(false);
  const [marketValueInput, setMarketValueInput] = useState('');
  const [updatingValue, setUpdatingValue] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!account) return;
    setShowValuationForm(false);
    setConfirmDelete(false);
    setMarketValueInput(
      account.balance > 0 ? formatNumberInput(String(Math.round(account.balance))) : ''
    );
  }, [account]);

  const relatedTransactions = useMemo(() => {
    if (!account) return [];
    return transactions
      .filter((t) => t.account_id === account.id || t.to_account_id === account.id)
      .slice(0, 5);
  }, [account, transactions]);

  if (!account) return null;

  const colorMeta = ACCOUNT_COLORS.find((c) => c.value === account.color) ?? ACCOUNT_COLORS[0];
  const isInvestment = account.type === 'Investasi';
  const totalGainLoss = account.balance - account.invested_amount;
  const gainLossPct =
    account.invested_amount > 0 ? (totalGainLoss / account.invested_amount) * 100 : 0;

  const parsedNewMarket = parseRupiahInput(marketValueInput);
  const previewGainFromCurrent = parsedNewMarket - account.balance;
  const previewTotalGain = parsedNewMarket - account.invested_amount;

  const handleSaveValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingValue(true);
    try {
      await updateInvestmentValue(account.id, parsedNewMarket);
      setShowValuationForm(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui nilai investasi.', 'error');
    } finally {
      setUpdatingValue(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await removeAccount(account.id);
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus akun.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <GlassModal
      open={Boolean(account)}
      onClose={onClose}
      title={account.name}
      subtitle={`Tipe: ${account.type}`}
    >
      <div className="space-y-4">
        {/* Account Card Banner */}
        <div className={`rounded-3xl ${colorMeta.bgClass} p-5 text-white shadow-lg`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md">
                <DynamicIcon name={account.icon} className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xs font-medium text-white/80">{account.type}</p>
                <p className="text-base font-bold">{account.name}</p>
              </div>
            </div>
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold">
              Aktif
            </span>
          </div>

          <div className="mt-5">
            <p className="text-xs text-white/80">
              {isInvestment ? 'Nilai Pasar Saat Ini' : 'Saldo Terkini'}
            </p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight">
              {hideBalances ? 'Rp ••••••••' : formatIDR(account.balance)}
            </p>
          </div>
        </div>

        {/* Investment Gain / Loss Module */}
        {isInvestment ? (
          <div className="glass-card-subtle rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">Modal Diinvestasikan</p>
                <p className="text-sm font-bold text-slate-900">
                  {hideBalances ? 'Rp ••••••' : formatIDR(account.invested_amount)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-slate-500">Untung / Rugi (Gain/Loss)</p>
                <div
                  className={`inline-flex items-center gap-1 text-sm font-bold ${
                    totalGainLoss >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {totalGainLoss >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {hideBalances
                      ? '••••'
                      : `${formatIDR(totalGainLoss, { showSign: true })} (${
                          gainLossPct >= 0 ? '+' : ''
                        }${gainLossPct.toFixed(1)}%)`}
                  </span>
                </div>
              </div>
            </div>

            {!showValuationForm ? (
              <button
                type="button"
                onClick={() => setShowValuationForm(true)}
                className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-105"
              >
                <TrendingUp className="h-4 w-4" />
                <span>Update Nilai Saat Ini</span>
              </button>
            ) : (
              <form onSubmit={handleSaveValuation} className="mt-3.5 space-y-3 border-t border-slate-200/70 pt-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nilai Pasar Terbaru (Rp)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={marketValueInput}
                      onChange={(e) => setMarketValueInput(formatNumberInput(e.target.value))}
                      className="glass-input w-full rounded-xl py-2.5 pl-10 pr-3 text-sm font-semibold text-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-xs">
                  <span className="text-slate-600">Selisih dari nilai tercatat:</span>
                  <span
                    className={`font-bold ${
                      previewGainFromCurrent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {formatIDR(previewGainFromCurrent, { showSign: true })}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-xs">
                  <span className="text-slate-600">Total Gain/Loss vs Modal:</span>
                  <span
                    className={`font-bold ${
                      previewTotalGain >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {formatIDR(previewTotalGain, { showSign: true })}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowValuationForm(false)}
                    className="flex-1 rounded-xl border border-slate-200 bg-white/75 py-2 text-xs font-semibold text-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={updatingValue}
                    className="flex-1 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {updatingValue ? 'Menyimpan...' : 'Simpan Nilai'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : null}

        {/* Recent Activity on This Account */}
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Aktivitas Terakhir
          </h3>
          {relatedTransactions.length === 0 ? (
            <div className="glass-card-subtle rounded-2xl p-4 text-center text-xs text-slate-500">
              Belum ada transaksi pada akun ini.
            </div>
          ) : (
            <div className="space-y-2">
              {relatedTransactions.map((tx) => {
                const cat = categories.find((c) => c.id === tx.category_id);
                const isIncomingTransfer = tx.type === 'transfer' && tx.to_account_id === account.id;
                const isPositive = tx.type === 'income' || isIncomingTransfer;

                return (
                  <div
                    key={tx.id}
                    className="glass-card-subtle flex items-center justify-between rounded-2xl px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">
                        {tx.note || cat?.name || (tx.type === 'transfer' ? 'Transfer / Top-Up' : 'Transaksi')}
                      </p>
                      <p className="text-[11px] text-slate-500">{formatDateGroupLabel(tx.date)}</p>
                    </div>
                    <span
                      className={`ml-3 shrink-0 text-xs font-bold ${
                        tx.type === 'transfer'
                          ? 'text-blue-600'
                          : isPositive
                          ? 'text-emerald-600'
                          : 'text-rose-600'
                      }`}
                    >
                      {hideBalances
                        ? '••••'
                        : formatIDR(isPositive ? tx.amount : -tx.amount, { showSign: true })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        {!confirmDelete ? (
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(account);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-blue-200 bg-blue-50/80 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Akun</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5">
            <p className="text-xs font-semibold text-rose-800">
              Hapus akun &ldquo;{account.name}&rdquo;? Seluruh transaksi terkait akun ini juga akan ikut dihapus.
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-xl bg-white py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus Akun'}
              </button>
            </div>
          </div>
        )}
      </div>
    </GlassModal>
  );
}
