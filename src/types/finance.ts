export type AccountType = 'Bank' | 'E-Wallet' | 'Cash' | 'Investasi';

export type AccountColor =
  | 'blue'
  | 'indigo'
  | 'cyan'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'rose';

export type AccountIcon =
  | 'landmark'
  | 'wallet'
  | 'banknote'
  | 'trending-up'
  | 'credit-card'
  | 'piggy-bank'
  | 'smartphone';

export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  balance: number;
  initial_balance: number;
  invested_amount: number;
  color: AccountColor;
  icon: AccountIcon;
  created_at: string;
  updated_at: string;
}

export type CategoryType = 'income' | 'expense';

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  created_at: string;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export type PaymentMethod = 'QRIS' | 'Transfer' | 'Cash' | 'Lainnya';

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  payment_method: PaymentMethod | null;
  date: string; // YYYY-MM-DD
  note: string;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  month: string; // YYYY-MM
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  isDemo?: boolean;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  initial_balance: number;
  color: AccountColor;
  icon: AccountIcon;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id?: string | null;
  category_id?: string | null;
  payment_method?: PaymentMethod | null;
  date: string;
  note: string;
}

export interface BudgetInput {
  category_id: string;
  amount: number;
  month: string;
}

export interface CategoryInput {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export interface FinanceSnapshot {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
}
