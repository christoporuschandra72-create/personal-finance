export function formatIDR(amount: number, options?: { showSign?: boolean; compact?: boolean }): string {
  const absVal = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(absVal);

  if (options?.compact && absVal >= 1_000_000_000) {
    const billions = (absVal / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    const prefix = amount < 0 ? '-' : options?.showSign && amount > 0 ? '+' : '';
    return `${prefix}Rp ${billions} M`;
  }
  if (options?.compact && absVal >= 1_000_000) {
    const millions = (absVal / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    const prefix = amount < 0 ? '-' : options?.showSign && amount > 0 ? '+' : '';
    return `${prefix}Rp ${millions} Jt`;
  }

  if (amount < 0) {
    return `-Rp ${formatted}`;
  }
  if (options?.showSign && amount > 0) {
    return `+Rp ${formatted}`;
  }
  return `Rp ${formatted}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthLabel(monthISO: string): string {
  const [yearStr, monthStr] = monthISO.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthISO;
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
}

export function formatDateGroupLabel(dateISO: string): string {
  const today = getTodayISO();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  if (dateISO === today) return 'Hari Ini';
  if (dateISO === yesterday) return 'Kemarin';

  const [y, m, d] = dateISO.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  const parsed = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function parseRupiahInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

export function formatNumberInput(value: string): string {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('id-ID').format(Number(digits));
}
