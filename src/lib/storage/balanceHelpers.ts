import type { Account, Transaction, TransactionInput } from '@/types/finance';

export interface AccountDelta {
  accountId: string;
  balanceDelta: number;
  investedDelta: number;
}

export function computeTransactionDeltas(
  tx: Pick<Transaction, 'type' | 'amount' | 'account_id' | 'to_account_id'>,
  accountsById: Map<string, Account>,
  direction: 1 | -1
): AccountDelta[] {
  const deltas = new Map<string, { balanceDelta: number; investedDelta: number }>();

  const addDelta = (accountId: string, balanceDelta: number, investedDelta = 0) => {
    const curr = deltas.get(accountId) ?? { balanceDelta: 0, investedDelta: 0 };
    curr.balanceDelta += balanceDelta;
    curr.investedDelta += investedDelta;
    deltas.set(accountId, curr);
  };

  const amount = Number(tx.amount) * direction;

  if (tx.type === 'income') {
    addDelta(tx.account_id, amount, 0);
  } else if (tx.type === 'expense') {
    addDelta(tx.account_id, -amount, 0);
  } else if (tx.type === 'transfer' && tx.to_account_id) {
    const fromAcc = accountsById.get(tx.account_id);
    const toAcc = accountsById.get(tx.to_account_id);

    const fromInvestedDelta = fromAcc?.type === 'Investasi' ? -amount : 0;
    const toInvestedDelta = toAcc?.type === 'Investasi' ? amount : 0;

    addDelta(tx.account_id, -amount, fromInvestedDelta);
    addDelta(tx.to_account_id, amount, toInvestedDelta);
  }

  return Array.from(deltas.entries()).map(([accountId, d]) => ({
    accountId,
    balanceDelta: d.balanceDelta,
    investedDelta: d.investedDelta,
  }));
}

export function applyDeltasToAccountMap(
  accountsById: Map<string, Account>,
  deltas: AccountDelta[],
  nowISO: string
): Account[] {
  const updated: Account[] = [];
  for (const delta of deltas) {
    const acc = accountsById.get(delta.accountId);
    if (!acc) continue;
    const nextAcc: Account = {
      ...acc,
      balance: Number(acc.balance) + delta.balanceDelta,
      invested_amount: Math.max(0, Number(acc.invested_amount) + delta.investedDelta),
      updated_at: nowISO,
    };
    accountsById.set(acc.id, nextAcc);
    updated.push(nextAcc);
  }
  return updated;
}

export function validateTransactionInput(input: TransactionInput): string | null {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return 'Nominal harus lebih besar dari Rp 0.';
  }
  if (!input.account_id) {
    return 'Pilih akun terlebih dahulu.';
  }
  if (input.type === 'transfer') {
    if (!input.to_account_id) {
      return 'Pilih akun tujuan transfer.';
    }
    if (input.account_id === input.to_account_id) {
      return 'Akun asal dan akun tujuan tidak boleh sama.';
    }
  }
  if (!input.date) {
    return 'Tanggal transaksi wajib diisi.';
  }
  return null;
}
