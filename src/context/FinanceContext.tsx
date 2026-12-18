'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getStorageProvider } from '@/lib/storage';
import { getSupabaseClient, type SupabaseRuntimeConfig } from '@/lib/supabase/client';
import type {
  Account,
  AccountInput,
  Budget,
  BudgetInput,
  Category,
  CategoryInput,
  Transaction,
  TransactionInput,
  UserProfile,
} from '@/types/finance';

interface ToastState {
  id: number;
  message: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

interface FinanceContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  dataLoading: boolean;
  storageMode: 'supabase' | 'local';
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  hideBalances: boolean;
  toast: ToastState | null;
  toggleHideBalances: () => void;
  showToast: (message: string, variant?: ToastState['variant']) => void;
  clearToast: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<{ needsEmailConfirmation?: boolean }>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;
  addAccount: (input: AccountInput) => Promise<Account>;
  editAccount: (id: string, input: Partial<AccountInput>) => Promise<Account>;
  updateInvestmentValue: (id: string, newMarketValue: number) => Promise<Account>;
  removeAccount: (id: string) => Promise<void>;
  addCategory: (input: CategoryInput) => Promise<Category>;
  removeCategory: (id: string) => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<Transaction>;
  editTransaction: (id: string, input: TransactionInput) => Promise<Transaction>;
  removeTransaction: (id: string) => Promise<void>;
  saveBudget: (input: BudgetInput) => Promise<Budget>;
  removeBudget: (id: string) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

const HIDE_BALANCE_KEY = 'blueflow_hide_balances';

export function FinanceProvider({
  children,
  initialSupabaseConfig,
}: {
  children: React.ReactNode;
  initialSupabaseConfig?: SupabaseRuntimeConfig;
}) {
  const storage = useMemo(
    () => getStorageProvider(initialSupabaseConfig),
    [initialSupabaseConfig]
  );
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [hideBalances, setHideBalances] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, variant: ToastState['variant'] = 'info') => {
    setToast({ id: Date.now(), message, variant });
  }, []);

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem(HIDE_BALANCE_KEY);
    if (saved === 'true') setHideBalances(true);
  }, []);

  const toggleHideBalances = useCallback(() => {
    setHideBalances((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(HIDE_BALANCE_KEY, String(next));
      }
      return next;
    });
  }, []);

  const loadSnapshotForUser = useCallback(
    async (userId: string) => {
      setDataLoading(true);
      try {
        const snapshot = await storage.fetchSnapshot(userId);
        setAccounts(snapshot.accounts);
        setCategories(snapshot.categories);
        setTransactions(snapshot.transactions);
        setBudgets(snapshot.budgets);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat data keuangan.';
        showToast(msg, 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [storage, showToast]
  );

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const currentUser = await storage.getCurrentUser();
        if (!active) return;
        setUser(currentUser);
        if (currentUser) {
          await loadSnapshotForUser(currentUser.id);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    bootstrap();

    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return;
        if (!session?.user) {
          setUser(null);
          setAccounts([]);
          setCategories([]);
          setTransactions([]);
          setBudgets([]);
          return;
        }
        const metaName =
          typeof session.user.user_metadata?.full_name === 'string'
            ? session.user.user_metadata.full_name
            : session.user.email?.split('@')[0] ?? 'Pengguna';
        const profile: UserProfile = {
          id: session.user.id,
          email: session.user.email ?? '',
          name: metaName,
        };
        setUser(profile);
        await loadSnapshotForUser(profile.id);
      });
      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [storage, loadSnapshotForUser]);

  const refreshData = useCallback(async () => {
    if (!user) return;
    await loadSnapshotForUser(user.id);
  }, [user, loadSnapshotForUser]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await storage.signIn(email, password);
      if (res.user) {
        setUser(res.user);
        await loadSnapshotForUser(res.user.id);
        showToast(`Selamat datang kembali, ${res.user.name}!`, 'success');
      }
    },
    [storage, loadSnapshotForUser, showToast]
  );

  const signUp = useCallback(
    async (email: string, password: string, name: string) => {
      const res = await storage.signUp(email, password, name);
      if (res.user) {
        setUser(res.user);
        await loadSnapshotForUser(res.user.id);
        showToast('Akun berhasil dibuat! Mulai dengan menambahkan dompet pertama Anda.', 'success');
      }
      return { needsEmailConfirmation: res.needsEmailConfirmation };
    },
    [storage, loadSnapshotForUser, showToast]
  );

  const signInDemo = useCallback(async () => {
    const demoUser = await storage.signInDemo();
    setUser(demoUser);
    await loadSnapshotForUser(demoUser.id);
    showToast('Masuk ke Mode Demo (Penyimpanan LocalStorage).', 'info');
  }, [storage, loadSnapshotForUser, showToast]);

  const signOut = useCallback(async () => {
    await storage.signOut();
    setUser(null);
    setAccounts([]);
    setCategories([]);
    setTransactions([]);
    setBudgets([]);
    showToast('Anda telah keluar dari akun.', 'info');
  }, [storage, showToast]);

  const addAccount = useCallback(
    async (input: AccountInput) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const created = await storage.createAccount(user.id, input);
      await loadSnapshotForUser(user.id);
      showToast(`Akun "${created.name}" ditambahkan.`, 'success');
      return created;
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const editAccount = useCallback(
    async (id: string, input: Partial<AccountInput>) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const updated = await storage.updateAccount(user.id, id, input);
      await loadSnapshotForUser(user.id);
      showToast(`Akun "${updated.name}" diperbarui.`, 'success');
      return updated;
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const updateInvestmentValue = useCallback(
    async (id: string, newMarketValue: number) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const updated = await storage.updateInvestmentValue(user.id, id, newMarketValue);
      await loadSnapshotForUser(user.id);
      showToast(`Nilai investasi "${updated.name}" diperbarui.`, 'success');
      return updated;
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const removeAccount = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      await storage.deleteAccount(user.id, id);
      await loadSnapshotForUser(user.id);
      showToast('Akun berhasil dihapus.', 'info');
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const addCategory = useCallback(
    async (input: CategoryInput) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const created = await storage.createCategory(user.id, input);
      await loadSnapshotForUser(user.id);
      showToast(`Kategori "${created.name}" ditambahkan.`, 'success');
      return created;
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const removeCategory = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      await storage.deleteCategory(user.id, id);
      await loadSnapshotForUser(user.id);
      showToast('Kategori dihapus.', 'info');
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const addTransaction = useCallback(
    async (input: TransactionInput) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const created = await storage.createTransaction(user.id, input);
      await loadSnapshotForUser(user.id);
      showToast('Transaksi berhasil dicatat.', 'success');
      return created;
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const editTransaction = useCallback(
    async (id: string, input: TransactionInput) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const updated = await storage.updateTransaction(user.id, id, input);
      await loadSnapshotForUser(user.id);
      showToast('Transaksi diperbarui.', 'success');
      return updated;
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const removeTransaction = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      await storage.deleteTransaction(user.id, id);
      await loadSnapshotForUser(user.id);
      showToast('Transaksi dihapus & saldo disesuaikan.', 'info');
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const saveBudget = useCallback(
    async (input: BudgetInput) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const saved = await storage.upsertBudget(user.id, input);
      await loadSnapshotForUser(user.id);
      showToast('Anggaran kategori disimpan.', 'success');
      return saved;
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const removeBudget = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      await storage.deleteBudget(user.id, id);
      await loadSnapshotForUser(user.id);
      showToast('Anggaran kategori dihapus.', 'info');
    },
    [user, storage, loadSnapshotForUser, showToast]
  );

  const value: FinanceContextValue = {
    user,
    authLoading,
    dataLoading,
    storageMode: storage.mode,
    accounts,
    categories,
    transactions,
    budgets,
    hideBalances,
    toast,
    toggleHideBalances,
    showToast,
    clearToast,
    signIn,
    signUp,
    signInDemo,
    signOut,
    refreshData,
    addAccount,
    editAccount,
    updateInvestmentValue,
    removeAccount,
    addCategory,
    removeCategory,
    addTransaction,
    editTransaction,
    removeTransaction,
    saveBudget,
    removeBudget,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance harus digunakan di dalam FinanceProvider.');
  }
  return ctx;
}
