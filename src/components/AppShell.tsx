'use client';

import React, { useMemo, useState } from 'react';
import { Loader2, Plus, Wallet } from 'lucide-react';
import { AccountDetailModal } from '@/components/accounts/AccountDetailModal';
import { AccountFormModal } from '@/components/accounts/AccountFormModal';
import { AuthView } from '@/components/auth/AuthView';
import { BudgetView } from '@/components/budget/BudgetView';
import { HomeDashboard } from '@/components/dashboard/HomeDashboard';
import { BottomNav, type NavTab } from '@/components/layout/BottomNav';
import { ProfileView } from '@/components/profile/ProfileView';
import { TransactionModal } from '@/components/transactions/TransactionModal';
import { TransactionsView } from '@/components/transactions/TransactionsView';
import { GlassModal } from '@/components/ui/GlassModal';
import { ToastBanner } from '@/components/ui/ToastBanner';
import { useFinance } from '@/context/FinanceContext';
import type { Account, Transaction } from '@/types/finance';

export function AppShell() {
  const { user, authLoading, accounts } = useFinance();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [accountFormOpen, setAccountFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [needAccountPromptOpen, setNeedAccountPromptOpen] = useState(false);

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) ?? null,
    [accounts, selectedAccountId]
  );

  const handleOpenAddAccount = () => {
    setEditingAccount(null);
    setAccountFormOpen(true);
  };

  const handleEditAccount = (account: Account) => {
    setEditingAccount(account);
    setAccountFormOpen(true);
  };

  const handlePressAddTransaction = () => {
    if (accounts.length === 0) {
      setNeedAccountPromptOpen(true);
      return;
    }
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4">
        <div className="glass-card flex flex-col items-center rounded-3xl px-8 py-7 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm font-semibold text-slate-700">Memuat BlueFlow...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastBanner />

      {!user ? (
        <AuthView />
      ) : (
        <div className="min-h-screen">
          <main className="mx-auto w-full max-w-lg px-4 pb-36 pt-4 md:max-w-3xl lg:max-w-5xl lg:px-6">
            {activeTab === 'home' ? (
              <HomeDashboard
                onOpenAddAccount={handleOpenAddAccount}
                onSelectAccount={(acc) => setSelectedAccountId(acc.id)}
                onNavigateProfile={() => setActiveTab('profile')}
              />
            ) : null}

            {activeTab === 'transactions' ? (
              <TransactionsView onEditTransaction={handleEditTransaction} />
            ) : null}

            {activeTab === 'budget' ? <BudgetView /> : null}

            {activeTab === 'profile' ? (
              <ProfileView
                onOpenAddAccount={handleOpenAddAccount}
                onSelectAccount={(acc) => setSelectedAccountId(acc.id)}
              />
            ) : null}
          </main>

          <BottomNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onPressAdd={handlePressAddTransaction}
          />

          <AccountFormModal
            open={accountFormOpen}
            onClose={() => {
              setAccountFormOpen(false);
              setEditingAccount(null);
            }}
            editingAccount={editingAccount}
          />

          <AccountDetailModal
            account={selectedAccount}
            onClose={() => setSelectedAccountId(null)}
            onEdit={handleEditAccount}
          />

          <TransactionModal
            open={txModalOpen}
            onClose={() => {
              setTxModalOpen(false);
              setEditingTx(null);
            }}
            editingTransaction={editingTx}
          />

          <GlassModal
            open={needAccountPromptOpen}
            onClose={() => setNeedAccountPromptOpen(false)}
            title="Tambahkan Akun Terlebih Dahulu"
            subtitle="Anda belum memiliki dompet atau rekening aktif."
          >
            <div className="flex flex-col items-center py-2 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-600">
                <Wallet className="h-7 w-7" />
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                Untuk mulai mencatat pemasukan, pengeluaran, atau transfer, silakan buat minimal 1
                akun (Bank, E-Wallet, Cash, atau Investasi) terlebih dahulu.
              </p>
              <div className="mt-5 flex w-full gap-2.5">
                <button
                  type="button"
                  onClick={() => setNeedAccountPromptOpen(false)}
                  className="flex-1 rounded-2xl border border-slate-200 bg-white/75 py-3 text-xs font-semibold text-slate-700"
                >
                  Nanti Saja
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNeedAccountPromptOpen(false);
                    handleOpenAddAccount();
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(59,130,246,0.35)]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Akun</span>
                </button>
              </div>
            </div>
          </GlassModal>
        </div>
      )}
    </>
  );
}
