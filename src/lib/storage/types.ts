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

export interface AuthSessionResult {
  user: UserProfile | null;
  needsEmailConfirmation?: boolean;
}

export interface StorageProvider {
  readonly mode: 'supabase' | 'local';
  getCurrentUser(): Promise<UserProfile | null>;
  signIn(email: string, password: string): Promise<AuthSessionResult>;
  signUp(email: string, password: string, name: string): Promise<AuthSessionResult>;
  signInDemo(): Promise<UserProfile>;
  signOut(): Promise<void>;

  fetchSnapshot(userId: string): Promise<FinanceSnapshot>;

  createAccount(userId: string, input: AccountInput): Promise<Account>;
  updateAccount(userId: string, id: string, input: Partial<AccountInput>): Promise<Account>;
  updateInvestmentValue(userId: string, id: string, newMarketValue: number): Promise<Account>;
  deleteAccount(userId: string, id: string): Promise<void>;

  createCategory(userId: string, input: CategoryInput): Promise<Category>;
  deleteCategory(userId: string, id: string): Promise<void>;

  createTransaction(userId: string, input: TransactionInput): Promise<Transaction>;
  updateTransaction(userId: string, id: string, input: TransactionInput): Promise<Transaction>;
  deleteTransaction(userId: string, id: string): Promise<void>;

  upsertBudget(userId: string, input: BudgetInput): Promise<Budget>;
  deleteBudget(userId: string, id: string): Promise<void>;
}
