import type { Transaction } from '../src/domain/Transaction.js';

export function aTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'txn_1',
    accountId: 'acc_1',
    accountType: 'checking',
    amountCents: -3359,
    date: new Date('2025-09-20'),
    merchantCategoryCode: '5812',
    ...overrides,
  };
}
