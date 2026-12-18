'use client';

import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { DynamicIcon } from '@/components/ui/IconMap';
import { useFinance } from '@/context/FinanceContext';
import { ACCOUNT_COLORS, ACCOUNT_ICONS, ACCOUNT_TYPES } from '@/lib/constants';
import { formatNumberInput, parseRupiahInput } from '@/lib/format';
import type { Account, AccountColor, AccountIcon, AccountType } from '@/types/finance';

interface AccountFormModalProps {
  open: boolean;
  onClose: () => void;
  editingAccount?: Account | null;
}

export function AccountFormModal({ open, onClose, editingAccount }: AccountFormModalProps) {
  const { addAccount, editAccount, showToast } = useFinance();

  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('Bank');
  const [balanceDisplay, setBalanceDisplay] = useState('');
  const [color, setColor] = useState<AccountColor>('blue');
  const [icon, setIcon] = useState<AccountIcon>('landmark');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingAccount) {
      setName(editingAccount.name);
      setType(editingAccount.type);
      setBalanceDisplay(
        editingAccount.initial_balance > 0
          ? formatNumberInput(String(Math.round(editingAccount.initial_balance)))
          : ''
      );
      setColor(editingAccount.color);
      setIcon(editingAccount.icon);
    } else {
      setName('');
      setType('Bank');
      setBalanceDisplay('');
      setColor('blue');
      setIcon('landmark');
    }
  }, [open, editingAccount]);

  const handleTypeSelect = (selected: AccountType) => {
    setType(selected);
    if (!editingAccount) {
      if (selected === 'Bank') setIcon('landmark');
      else if (selected === 'E-Wallet') setIcon('smartphone');
      else if (selected === 'Cash') setIcon('banknote');
      else if (selected === 'Investasi') setIcon('trending-up');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Nama akun wajib diisi.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const initialBalance = parseRupiahInput(balanceDisplay);
      if (editingAccount) {
        await editAccount(editingAccount.id, {
          name,
          type,
          initial_balance: initialBalance,
          color,
          icon,
        });
      } else {
        await addAccount({
          name,
          type,
          initial_balance: initialBalance,
          color,
          icon,
        });
      }
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan akun.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title={editingAccount ? 'Edit Akun / Dompet' : 'Tambah Akun / Dompet'}
      subtitle={
        editingAccount
          ? 'Perbarui detail akun atau saldo awal Anda.'
          : 'Tambahkan rekening bank, e-wallet, uang tunai, atau akun investasi.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Nama Akun</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: BRI, Bank Jago, OVO, Kas Tunai, Bibit"
            className="glass-input w-full rounded-2xl px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Tipe Akun</label>
          <div className="grid grid-cols-2 gap-2">
            {ACCOUNT_TYPES.map((item) => {
              const active = type === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => handleTypeSelect(item.value)}
                  className={`rounded-2xl border p-3 text-left transition ${
                    active
                      ? 'border-blue-500 bg-blue-50/90 shadow-sm'
                      : 'border-white/70 bg-white/55 hover:bg-white/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{item.label}</span>
                    {active ? <Check className="h-3.5 w-3.5 text-blue-600" /> : null}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-tight text-slate-500">
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Saldo Awal (Rp)
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">
              Rp
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={balanceDisplay}
              onChange={(e) => setBalanceDisplay(formatNumberInput(e.target.value))}
              placeholder="0"
              className="glass-input w-full rounded-2xl py-3 pl-11 pr-4 text-sm font-semibold text-slate-900 placeholder:text-slate-400"
            />
          </div>
          {editingAccount ? (
            <p className="mt-1 text-[11px] text-slate-500">
              Mengubah saldo awal akan otomatis menyesuaikan saldo saat ini dengan selisihnya.
            </p>
          ) : null}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Warna Aksen</label>
          <div className="flex flex-wrap gap-2.5">
            {ACCOUNT_COLORS.map((c) => {
              const selected = color === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  title={c.label}
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${c.bgClass} text-white transition ${
                    selected ? 'scale-110 ring-2 ring-blue-600 ring-offset-2' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  {selected ? <Check className="h-4 w-4" /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Ikon Kartu</label>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {ACCOUNT_ICONS.map((ic) => {
              const selected = icon === ic.value;
              return (
                <button
                  key={ic.value}
                  type="button"
                  onClick={() => setIcon(ic.value)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border p-2 transition ${
                    selected
                      ? 'border-blue-500 bg-blue-50 text-blue-600'
                      : 'border-white/70 bg-white/55 text-slate-600 hover:bg-white/85'
                  }`}
                >
                  <DynamicIcon name={ic.value} className="h-4 w-4" />
                  <span className="text-[10px] font-medium">{ic.label}</span>
                </button>
              );
            })}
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
            {saving ? 'Menyimpan...' : editingAccount ? 'Simpan Perubahan' : 'Tambah Akun'}
          </button>
        </div>
      </form>
    </GlassModal>
  );
}
