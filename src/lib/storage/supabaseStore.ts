import { DEFAULT_CATEGORIES } from '@/lib/constants';
import {
  applyDeltasToAccountMap,
  computeTransactionDeltas,
  validateTransactionInput,
} from '@/lib/storage/balanceHelpers';
import type { AuthSessionResult, StorageProvider } from '@/lib/storage/types';
import { getSupabaseClient } from '@/lib/supabase/client';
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

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase belum dikonfigurasi.');
  }
  return client;
}

function normalizeAccount(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    name: String(row.name),
    type: row.type as Account['type'],
    balance: Number(row.balance ?? 0),
    initial_balance: Number(row.initial_balance ?? 0),
    invested_amount: Number(row.invested_amount ?? 0),
    color: (row.color as Account['color']) ?? 'blue',
    icon: (row.icon as Account['icon']) ?? 'landmark',
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    type: row.type as Transaction['type'],
    amount: Number(row.amount ?? 0),
    account_id: String(row.account_id),
    to_account_id: row.to_account_id ? String(row.to_account_id) : null,
    category_id: row.category_id ? String(row.category_id) : null,
    payment_method: (row.payment_method as Transaction['payment_method']) ?? null,
    date: String(row.date),
    note: String(row.note ?? ''),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeBudget(row: Record<string, unknown>): Budget {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    category_id: String(row.category_id),
    amount: Number(row.amount ?? 0),
    month: String(row.month),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

async function applyAccountUpdates(userId: string, updatedAccounts: Account[]): Promise<void> {
  if (updatedAccounts.length === 0) return;
  const supabase = requireClient();
  for (const acc of updatedAccounts) {
    const { error } = await supabase
      .from('accounts')
      .update({
        balance: acc.balance,
        invested_amount: acc.invested_amount,
      })
      .eq('id', acc.id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  }
}

export const supabaseStorageProvider: StorageProvider = {
  mode: 'supabase',

  async getCurrentUser(): Promise<UserProfile | null> {
    const supabase = requireClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    const metaName =
      typeof data.user.user_metadata?.full_name === 'string'
        ? data.user.user_metadata.full_name
        : data.user.email?.split('@')[0] ?? 'Pengguna';
    return {
      id: data.user.id,
      email: data.user.email ?? '',
      name: metaName,
    };
  },

  async signIn(email: string, password: string): Promise<AuthSessionResult> {
    const supabase = requireClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) return { user: null };
    const metaName =
      typeof data.user.user_metadata?.full_name === 'string'
        ? data.user.user_metadata.full_name
        : data.user.email?.split('@')[0] ?? 'Pengguna';
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? '',
        name: metaName,
      },
    };
  },

  async signUp(email: string, password: string, name: string): Promise<AuthSessionResult> {
    const supabase = requireClient();
    const cleanName = name.trim() || email.split('@')[0];
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: cleanName },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.session || !data.user) {
      return { user: null, needsEmailConfirmation: true };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? '',
        name: cleanName,
      },
    };
  },

  async signInDemo(): Promise<UserProfile> {
    throw new Error('Mode Demo tersedia saat Supabase belum dikonfigurasi.');
  },

  async signOut(): Promise<void> {
    const supabase = requireClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },

  async fetchSnapshot(userId: string): Promise<FinanceSnapshot> {
    const supabase = requireClient();
    const [accRes, catRes, txRes, budRes] = await Promise.all([
      supabase.from('accounts').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      supabase.from('categories').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
      supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('budgets').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    ]);

    if (accRes.error) throw new Error(accRes.error.message);
    if (catRes.error) throw new Error(catRes.error.message);
    if (txRes.error) throw new Error(txRes.error.message);
    if (budRes.error) throw new Error(budRes.error.message);

    let categories = (catRes.data ?? []) as Category[];
    if (categories.length === 0) {
      const payload = DEFAULT_CATEGORIES.map((c) => ({
        user_id: userId,
        name: c.name,
        type: c.type,
        icon: c.icon,
        color: c.color,
      }));
      const { data: insertedCats, error: insertCatErr } = await supabase
        .from('categories')
        .insert(payload)
        .select('*');
      if (!insertCatErr && insertedCats) {
        categories = insertedCats as Category[];
      }
    }

    return {
      accounts: (accRes.data ?? []).map((r) => normalizeAccount(r as Record<string, unknown>)),
      categories,
      transactions: (txRes.data ?? []).map((r) => normalizeTransaction(r as Record<string, unknown>)),
      budgets: (budRes.data ?? []).map((r) => normalizeBudget(r as Record<string, unknown>)),
    };
  },

  async createAccount(userId: string, input: AccountInput): Promise<Account> {
    const supabase = requireClient();
    const initialBal = Number(input.initial_balance) || 0;
    const { data, error } = await supabase
      .from('accounts')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        type: input.type,
        balance: initialBal,
        initial_balance: initialBal,
        invested_amount: input.type === 'Investasi' ? initialBal : 0,
        color: input.color,
        icon: input.icon,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return normalizeAccount(data as Record<string, unknown>);
  },

  async updateAccount(userId: string, id: string, input: Partial<AccountInput>): Promise<Account> {
    const supabase = requireClient();
    const { data: existingRow, error: fetchErr } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();
    if (fetchErr || !existingRow) throw new Error('Akun tidak ditemukan.');

    const existing = normalizeAccount(existingRow as Record<string, unknown>);
    const nextInitial =
      input.initial_balance !== undefined ? Number(input.initial_balance) : existing.initial_balance;
    const balanceDiff = nextInitial - existing.initial_balance;
    const nextType = input.type ?? existing.type;

    const { data, error } = await supabase
      .from('accounts')
      .update({
        name: input.name !== undefined ? input.name.trim() : existing.name,
        type: nextType,
        initial_balance: nextInitial,
        balance: existing.balance + balanceDiff,
        invested_amount:
          nextType === 'Investasi' ? Math.max(0, existing.invested_amount + balanceDiff) : 0,
        color: input.color ?? existing.color,
        icon: input.icon ?? existing.icon,
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return normalizeAccount(data as Record<string, unknown>);
  },

  async updateInvestmentValue(userId: string, id: string, newMarketValue: number): Promise<Account> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('accounts')
      .update({ balance: Math.max(0, Number(newMarketValue)) })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return normalizeAccount(data as Record<string, unknown>);
  },

  async deleteAccount(userId: string, id: string): Promise<void> {
    const supabase = requireClient();
    const { error } = await supabase.from('accounts').delete().eq('id', id).eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  async createCategory(userId: string, input: CategoryInput): Promise<Category> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        type: input.type,
        icon: input.icon,
        color: input.color,
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Category;
  },

  async deleteCategory(userId: string, id: string): Promise<void> {
    const supabase = requireClient();
    const { error } = await supabase.from('categories').delete().eq('id', id).eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  async createTransaction(userId: string, input: TransactionInput): Promise<Transaction> {
    const validationError = validateTransactionInput(input);
    if (validationError) throw new Error(validationError);

    const supabase = requireClient();
    const { data: accRows, error: accErr } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', userId);
    if (accErr) throw new Error(accErr.message);

    const accountsById = new Map(
      (accRows ?? []).map((r) => {
        const acc = normalizeAccount(r as Record<string, unknown>);
        return [acc.id, acc];
      })
    );

    const { data: inserted, error: insErr } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type: input.type,
        amount: Number(input.amount),
        account_id: input.account_id,
        to_account_id: input.type === 'transfer' ? (input.to_account_id ?? null) : null,
        category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
        payment_method: input.type === 'expense' ? (input.payment_method ?? 'QRIS') : null,
        date: input.date,
        note: input.note.trim(),
      })
      .select('*')
      .single();
    if (insErr) throw new Error(insErr.message);

    const tx = normalizeTransaction(inserted as Record<string, unknown>);
    const deltas = computeTransactionDeltas(tx, accountsById, 1);
    const updatedAccounts = applyDeltasToAccountMap(accountsById, deltas, new Date().toISOString());
    await applyAccountUpdates(userId, updatedAccounts);

    return tx;
  },

  async updateTransaction(userId: string, id: string, input: TransactionInput): Promise<Transaction> {
    const validationError = validateTransactionInput(input);
    if (validationError) throw new Error(validationError);

    const supabase = requireClient();
    const [{ data: existingRow, error: txErr }, { data: accRows, error: accErr }] = await Promise.all([
      supabase.from('transactions').select('*').eq('id', id).eq('user_id', userId).single(),
      supabase.from('accounts').select('*').eq('user_id', userId),
    ]);

    if (txErr || !existingRow) throw new Error('Transaksi tidak ditemukan.');
    if (accErr) throw new Error(accErr.message);

    const existing = normalizeTransaction(existingRow as Record<string, unknown>);
    const accountsById = new Map(
      (accRows ?? []).map((r) => {
        const acc = normalizeAccount(r as Record<string, unknown>);
        return [acc.id, acc];
      })
    );

    const { data: updatedRow, error: updErr } = await supabase
      .from('transactions')
      .update({
        type: input.type,
        amount: Number(input.amount),
        account_id: input.account_id,
        to_account_id: input.type === 'transfer' ? (input.to_account_id ?? null) : null,
        category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
        payment_method: input.type === 'expense' ? (input.payment_method ?? 'QRIS') : null,
        date: input.date,
        note: input.note.trim(),
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (updErr) throw new Error(updErr.message);

    const nextTx = normalizeTransaction(updatedRow as Record<string, unknown>);
    const now = new Date().toISOString();
    const revUpdated = applyDeltasToAccountMap(
      accountsById,
      computeTransactionDeltas(existing, accountsById, -1),
      now
    );
    const fwdUpdated = applyDeltasToAccountMap(
      accountsById,
      computeTransactionDeltas(nextTx, accountsById, 1),
      now
    );

    const merged = new Map<string, Account>();
    for (const acc of [...revUpdated, ...fwdUpdated]) merged.set(acc.id, acc);
    await applyAccountUpdates(userId, Array.from(merged.values()));

    return nextTx;
  },

  async deleteTransaction(userId: string, id: string): Promise<void> {
    const supabase = requireClient();
    const [{ data: existingRow, error: txErr }, { data: accRows, error: accErr }] = await Promise.all([
      supabase.from('transactions').select('*').eq('id', id).eq('user_id', userId).single(),
      supabase.from('accounts').select('*').eq('user_id', userId),
    ]);
    if (txErr || !existingRow) return;
    if (accErr) throw new Error(accErr.message);

    const existing = normalizeTransaction(existingRow as Record<string, unknown>);
    const accountsById = new Map(
      (accRows ?? []).map((r) => {
        const acc = normalizeAccount(r as Record<string, unknown>);
        return [acc.id, acc];
      })
    );

    const { error: delErr } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (delErr) throw new Error(delErr.message);

    const updatedAccounts = applyDeltasToAccountMap(
      accountsById,
      computeTransactionDeltas(existing, accountsById, -1),
      new Date().toISOString()
    );
    await applyAccountUpdates(userId, updatedAccounts);
  },

  async upsertBudget(userId: string, input: BudgetInput): Promise<Budget> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('budgets')
      .upsert(
        {
          user_id: userId,
          category_id: input.category_id,
          amount: Number(input.amount),
          month: input.month,
        },
        { onConflict: 'user_id,category_id,month' }
      )
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return normalizeBudget(data as Record<string, unknown>);
  },

  async deleteBudget(userId: string, id: string): Promise<void> {
    const supabase = requireClient();
    const { error } = await supabase.from('budgets').delete().eq('id', id).eq('user_id', userId);
    if (error) throw new Error(error.message);
  },
};
