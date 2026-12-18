import { DEFAULT_CATEGORIES } from '@/lib/constants';
import {
  applyDeltasToAccountMap,
  computeTransactionDeltas,
  validateTransactionInput,
} from '@/lib/storage/balanceHelpers';
import type { AuthSessionResult, StorageProvider } from '@/lib/storage/types';
import type {
  Account,
  AccountInput,
  Budget,
  BudgetInput,
  Category,
  CategoryInput,
  FinanceSnapshot,
  Transaction,
  TransactionInput,
  UserProfile,
} from '@/types/finance';

const USERS_KEY = 'blueflow_local_users_v1';
const SESSION_KEY = 'blueflow_local_session_v1';
const DATA_PREFIX = 'blueflow_local_data_v1_';

interface StoredLocalUser {
  id: string;
  email: string;
  password: string;
  name: string;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function createStarterCategories(userId: string): Category[] {
  const now = new Date().toISOString();
  return DEFAULT_CATEGORIES.map((cat) => ({
    id: generateId(),
    user_id: userId,
    name: cat.name,
    type: cat.type,
    icon: cat.icon,
    color: cat.color,
    created_at: now,
  }));
}

function readUserSnapshot(userId: string): FinanceSnapshot {
  const key = `${DATA_PREFIX}${userId}`;
  const existing = readJson<FinanceSnapshot | null>(key, null);
  if (existing) {
    if (existing.categories.length === 0) {
      const seeded: FinanceSnapshot = {
        ...existing,
        categories: createStarterCategories(userId),
      };
      writeJson(key, seeded);
      return seeded;
    }
    return existing;
  }
  const initial: FinanceSnapshot = {
    accounts: [],
    categories: createStarterCategories(userId),
    transactions: [],
    budgets: [],
  };
  writeJson(key, initial);
  return initial;
}

function writeUserSnapshot(userId: string, snapshot: FinanceSnapshot): void {
  writeJson(`${DATA_PREFIX}${userId}`, snapshot);
}

export const localStorageProvider: StorageProvider = {
  mode: 'local',

  async getCurrentUser(): Promise<UserProfile | null> {
    return readJson<UserProfile | null>(SESSION_KEY, null);
  },

  async signIn(email: string, password: string): Promise<AuthSessionResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const users = readJson<StoredLocalUser[]>(USERS_KEY, []);
    const found = users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );
    if (!found) {
      throw new Error('Email atau kata sandi tidak cocok.');
    }
    const profile: UserProfile = {
      id: found.id,
      email: found.email,
      name: found.name,
      isDemo: false,
    };
    writeJson(SESSION_KEY, profile);
    return { user: profile };
  },

  async signUp(email: string, password: string, name: string): Promise<AuthSessionResult> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password || password.length < 6) {
      throw new Error('Masukkan email valid dan kata sandi minimal 6 karakter.');
    }
    const users = readJson<StoredLocalUser[]>(USERS_KEY, []);
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new Error('Email sudah terdaftar di browser ini. Silakan Sign In.');
    }
    const newUser: StoredLocalUser = {
      id: generateId(),
      email: normalizedEmail,
      password,
      name: name.trim() || normalizedEmail.split('@')[0],
    };
    writeJson(USERS_KEY, [...users, newUser]);
    readUserSnapshot(newUser.id);
    const profile: UserProfile = {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      isDemo: false,
    };
    writeJson(SESSION_KEY, profile);
    return { user: profile };
  },

  async signInDemo(): Promise<UserProfile> {
    const demoProfile: UserProfile = {
      id: 'demo-user-local',
      email: 'demo@blueflow.app',
      name: 'Pengguna Demo',
      isDemo: true,
    };
    readUserSnapshot(demoProfile.id);
    writeJson(SESSION_KEY, demoProfile);
    return demoProfile;
  },

  async signOut(): Promise<void> {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SESSION_KEY);
    }
  },

  async fetchSnapshot(userId: string): Promise<FinanceSnapshot> {
    const snap = readUserSnapshot(userId);
    return {
      ...snap,
      transactions: [...snap.transactions].sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.created_at.localeCompare(a.created_at);
      }),
    };
  },

  async createAccount(userId: string, input: AccountInput): Promise<Account> {
    const snap = readUserSnapshot(userId);
    const now = new Date().toISOString();
    const initialBal = Number(input.initial_balance) || 0;
    const account: Account = {
      id: generateId(),
      user_id: userId,
      name: input.name.trim(),
      type: input.type,
      balance: initialBal,
      initial_balance: initialBal,
      invested_amount: input.type === 'Investasi' ? initialBal : 0,
      color: input.color,
      icon: input.icon,
      created_at: now,
      updated_at: now,
    };
    writeUserSnapshot(userId, {
      ...snap,
      accounts: [...snap.accounts, account],
    });
    return account;
  },

  async updateAccount(userId: string, id: string, input: Partial<AccountInput>): Promise<Account> {
    const snap = readUserSnapshot(userId);
    const now = new Date().toISOString();
    let updatedAccount: Account | null = null;
    const nextAccounts = snap.accounts.map((acc) => {
      if (acc.id !== id) return acc;
      const nextInitial =
        input.initial_balance !== undefined ? Number(input.initial_balance) : acc.initial_balance;
      const balanceDiff = nextInitial - acc.initial_balance;
      const nextType = input.type ?? acc.type;
      updatedAccount = {
        ...acc,
        name: input.name !== undefined ? input.name.trim() : acc.name,
        type: nextType,
        initial_balance: nextInitial,
        balance: acc.balance + balanceDiff,
        invested_amount:
          nextType === 'Investasi'
            ? Math.max(0, acc.invested_amount + balanceDiff)
            : 0,
        color: input.color ?? acc.color,
        icon: input.icon ?? acc.icon,
        updated_at: now,
      };
      return updatedAccount;
    });
    if (!updatedAccount) throw new Error('Akun tidak ditemukan.');
    writeUserSnapshot(userId, { ...snap, accounts: nextAccounts });
    return updatedAccount;
  },

  async updateInvestmentValue(userId: string, id: string, newMarketValue: number): Promise<Account> {
    const snap = readUserSnapshot(userId);
    const now = new Date().toISOString();
    let updatedAccount: Account | null = null;
    const nextAccounts = snap.accounts.map((acc) => {
      if (acc.id !== id) return acc;
      updatedAccount = {
        ...acc,
        balance: Math.max(0, Number(newMarketValue)),
        updated_at: now,
      };
      return updatedAccount;
    });
    if (!updatedAccount) throw new Error('Akun investasi tidak ditemukan.');
    writeUserSnapshot(userId, { ...snap, accounts: nextAccounts });
    return updatedAccount;
  },

  async deleteAccount(userId: string, id: string): Promise<void> {
    const snap = readUserSnapshot(userId);
    writeUserSnapshot(userId, {
      ...snap,
      accounts: snap.accounts.filter((a) => a.id !== id),
      transactions: snap.transactions.filter((t) => t.account_id !== id && t.to_account_id !== id),
    });
  },

  async createCategory(userId: string, input: CategoryInput): Promise<Category> {
    const snap = readUserSnapshot(userId);
    const category: Category = {
      id: generateId(),
      user_id: userId,
      name: input.name.trim(),
      type: input.type,
      icon: input.icon,
      color: input.color,
      created_at: new Date().toISOString(),
    };
    writeUserSnapshot(userId, {
      ...snap,
      categories: [...snap.categories, category],
    });
    return category;
  },

  async deleteCategory(userId: string, id: string): Promise<void> {
    const snap = readUserSnapshot(userId);
    writeUserSnapshot(userId, {
      ...snap,
      categories: snap.categories.filter((c) => c.id !== id),
      budgets: snap.budgets.filter((b) => b.category_id !== id),
      transactions: snap.transactions.map((t) =>
        t.category_id === id ? { ...t, category_id: null } : t
      ),
    });
  },

  async createTransaction(userId: string, input: TransactionInput): Promise<Transaction> {
    const validationError = validateTransactionInput(input);
    if (validationError) throw new Error(validationError);

    const snap = readUserSnapshot(userId);
    const now = new Date().toISOString();
    const tx: Transaction = {
      id: generateId(),
      user_id: userId,
      type: input.type,
      amount: Number(input.amount),
      account_id: input.account_id,
      to_account_id: input.type === 'transfer' ? (input.to_account_id ?? null) : null,
      category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
      payment_method: input.type === 'expense' ? (input.payment_method ?? 'QRIS') : null,
      date: input.date,
      note: input.note.trim(),
      created_at: now,
      updated_at: now,
    };

    const accountsById = new Map(snap.accounts.map((a) => [a.id, a]));
    const deltas = computeTransactionDeltas(tx, accountsById, 1);
    applyDeltasToAccountMap(accountsById, deltas, now);

    writeUserSnapshot(userId, {
      ...snap,
      accounts: Array.from(accountsById.values()),
      transactions: [tx, ...snap.transactions],
    });
    return tx;
  },

  async updateTransaction(userId: string, id: string, input: TransactionInput): Promise<Transaction> {
    const validationError = validateTransactionInput(input);
    if (validationError) throw new Error(validationError);

    const snap = readUserSnapshot(userId);
    const existing = snap.transactions.find((t) => t.id === id);
    if (!existing) throw new Error('Transaksi tidak ditemukan.');

    const now = new Date().toISOString();
    const nextTx: Transaction = {
      ...existing,
      type: input.type,
      amount: Number(input.amount),
      account_id: input.account_id,
      to_account_id: input.type === 'transfer' ? (input.to_account_id ?? null) : null,
      category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
      payment_method: input.type === 'expense' ? (input.payment_method ?? 'QRIS') : null,
      date: input.date,
      note: input.note.trim(),
      updated_at: now,
    };

    const accountsById = new Map(snap.accounts.map((a) => [a.id, a]));
    applyDeltasToAccountMap(accountsById, computeTransactionDeltas(existing, accountsById, -1), now);
    applyDeltasToAccountMap(accountsById, computeTransactionDeltas(nextTx, accountsById, 1), now);

    writeUserSnapshot(userId, {
      ...snap,
      accounts: Array.from(accountsById.values()),
      transactions: snap.transactions.map((t) => (t.id === id ? nextTx : t)),
    });
    return nextTx;
  },

  async deleteTransaction(userId: string, id: string): Promise<void> {
    const snap = readUserSnapshot(userId);
    const existing = snap.transactions.find((t) => t.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const accountsById = new Map(snap.accounts.map((a) => [a.id, a]));
    applyDeltasToAccountMap(accountsById, computeTransactionDeltas(existing, accountsById, -1), now);

    writeUserSnapshot(userId, {
      ...snap,
      accounts: Array.from(accountsById.values()),
      transactions: snap.transactions.filter((t) => t.id !== id),
    });
  },

  async upsertBudget(userId: string, input: BudgetInput): Promise<Budget> {
    const snap = readUserSnapshot(userId);
    const now = new Date().toISOString();
    const existing = snap.budgets.find(
      (b) => b.category_id === input.category_id && b.month === input.month
    );
    if (existing) {
      const updated: Budget = {
        ...existing,
        amount: Number(input.amount),
        updated_at: now,
      };
      writeUserSnapshot(userId, {
        ...snap,
        budgets: snap.budgets.map((b) => (b.id === existing.id ? updated : b)),
      });
      return updated;
    }

    const created: Budget = {
      id: generateId(),
      user_id: userId,
      category_id: input.category_id,
      amount: Number(input.amount),
      month: input.month,
      created_at: now,
      updated_at: now,
    };
    writeUserSnapshot(userId, {
      ...snap,
      budgets: [...snap.budgets, created],
    });
    return created;
  },

  async deleteBudget(userId: string, id: string): Promise<void> {
    const snap = readUserSnapshot(userId);
    writeUserSnapshot(userId, {
      ...snap,
      budgets: snap.budgets.filter((b) => b.id !== id),
    });
  },
};
