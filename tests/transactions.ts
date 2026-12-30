import type { Transaction } from '../src/domain/Transaction.js';

export function aTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'txn_1',
    accountId: 'acc_1',
    amountCents: -3359,
    currency: 'EUR',
    date: new Date('2025-09-20'),
    description: 'RESTAURANT SUSHI BAR',
    merchantCategoryCode: '5812',
    merchantName: 'Sushi Bar',
    type: 'debit',
    ...overrides,
  };
}
