import type { AccountColor, AccountIcon, AccountType, CategoryInput, PaymentMethod } from '@/types/finance';

export const ACCOUNT_TYPES: { value: AccountType; label: string; description: string }[] = [
  { value: 'Bank', label: 'Bank', description: 'Rekening tabungan & giro bank' },
  { value: 'E-Wallet', label: 'E-Wallet', description: 'GoPay, OVO, DANA, ShopeePay' },
  { value: 'Cash', label: 'Cash (Tunai)', description: 'Uang tunai di dompet' },
  { value: 'Investasi', label: 'Investasi', description: 'Reksa dana, saham, obligasi, crypto' },
];

export const ACCOUNT_COLORS: {
  value: AccountColor;
  label: string;
  bgClass: string;
  softBgClass: string;
  textClass: string;
  ringClass: string;
}[] = [
  {
    value: 'blue',
    label: 'Biru Laut',
    bgClass: 'bg-gradient-to-br from-blue-500 to-sky-400',
    softBgClass: 'bg-blue-500/15',
    textClass: 'text-blue-600',
    ringClass: 'ring-blue-400',
  },
  {
    value: 'indigo',
    label: 'Indigo',
    bgClass: 'bg-gradient-to-br from-indigo-500 to-blue-500',
    softBgClass: 'bg-indigo-500/15',
    textClass: 'text-indigo-600',
    ringClass: 'ring-indigo-400',
  },
  {
    value: 'cyan',
    label: 'Cyan Es',
    bgClass: 'bg-gradient-to-br from-cyan-500 to-teal-400',
    softBgClass: 'bg-cyan-500/15',
    textClass: 'text-cyan-600',
    ringClass: 'ring-cyan-400',
  },
  {
    value: 'emerald',
    label: 'Hijau Mint',
    bgClass: 'bg-gradient-to-br from-emerald-500 to-teal-500',
    softBgClass: 'bg-emerald-500/15',
    textClass: 'text-emerald-600',
    ringClass: 'ring-emerald-400',
  },
  {
    value: 'violet',
    label: 'Ungu Lembut',
    bgClass: 'bg-gradient-to-br from-violet-500 to-purple-500',
    softBgClass: 'bg-violet-500/15',
    textClass: 'text-violet-600',
    ringClass: 'ring-violet-400',
  },
  {
    value: 'amber',
    label: 'Kuning Emas',
    bgClass: 'bg-gradient-to-br from-amber-500 to-orange-400',
    softBgClass: 'bg-amber-500/15',
    textClass: 'text-amber-600',
    ringClass: 'ring-amber-400',
  },
  {
    value: 'rose',
    label: 'Merah Mawar',
    bgClass: 'bg-gradient-to-br from-rose-500 to-pink-500',
    softBgClass: 'bg-rose-500/15',
    textClass: 'text-rose-600',
    ringClass: 'ring-rose-400',
  },
];

export const ACCOUNT_ICONS: { value: AccountIcon; label: string }[] = [
  { value: 'landmark', label: 'Bank' },
  { value: 'wallet', label: 'Dompet' },
  { value: 'smartphone', label: 'E-Wallet' },
  { value: 'banknote', label: 'Tunai' },
  { value: 'trending-up', label: 'Investasi' },
  { value: 'credit-card', label: 'Kartu' },
  { value: 'piggy-bank', label: 'Tabungan' },
];

export const PAYMENT_METHODS: PaymentMethod[] = ['QRIS', 'Transfer', 'Cash', 'Lainnya'];

export const DEFAULT_CATEGORIES: CategoryInput[] = [
  // Pemasukan
  { name: 'Gaji', type: 'income', icon: 'briefcase', color: '#10B981' },
  { name: 'Freelance', type: 'income', icon: 'laptop', color: '#3B82F6' },
  { name: 'Dividen/Imbal Hasil', type: 'income', icon: 'trending-up', color: '#6366F1' },
  { name: 'Bonus & Hadiah', type: 'income', icon: 'gift', color: '#06B6D4' },
  { name: 'Pemasukan Lainnya', type: 'income', icon: 'plus-circle', color: '#8B5CF6' },

  // Pengeluaran
  { name: 'Makanan & Minuman', type: 'expense', icon: 'utensils', color: '#F59E0B' },
  { name: 'Transportasi', type: 'expense', icon: 'car', color: '#3B82F6' },
  { name: 'Belanja', type: 'expense', icon: 'shopping-bag', color: '#8B5CF6' },
  { name: 'Tagihan & Utilitas', type: 'expense', icon: 'zap', color: '#06B6D4' },
  { name: 'Hiburan', type: 'expense', icon: 'film', color: '#EC4899' },
  { name: 'Kesehatan', type: 'expense', icon: 'heart-pulse', color: '#EF4444' },
  { name: 'Pengeluaran Lainnya', type: 'expense', icon: 'tag', color: '#64748B' },
];

export const CATEGORY_ICON_OPTIONS = [
  'utensils',
  'car',
  'shopping-bag',
  'zap',
  'film',
  'heart-pulse',
  'briefcase',
  'laptop',
  'trending-up',
  'gift',
  'home',
  'graduation-cap',
  'plane',
  'coffee',
  'tag',
];

export const CATEGORY_COLOR_OPTIONS = [
  '#3B82F6',
  '#6366F1',
  '#06B6D4',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#EF4444',
  '#64748B',
];

export const CHART_COLORS = [
  '#3B82F6',
  '#6366F1',
  '#06B6D4',
  '#8B5CF6',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#64748B',
];
