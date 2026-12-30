import type { BankingApi } from '../../domain/BankingApi.js';
import type { Transaction } from '../../domain/Transaction.js';

export class DummyBankingApi implements BankingApi {
  async fetchTransactions(): Promise<Transaction[]> {
    return [
      {
        id: 'txn_00001',
        accountId: 'acc_1001_chk',
        amountCents: 250000,
        currency: 'EUR',
        date: new Date('2025-09-01'),
        description: 'SALARY SEPTEMBER',
        merchantCategoryCode: '0000',
        merchantName: 'Employer',
        type: 'credit',
      },
      {
        id: 'txn_00017',
        accountId: 'acc_1001_chk',
        amountCents: -3359,
        currency: 'EUR',
        date: new Date('2025-09-20'),
        description: 'RESTAURANT SUSHI BAR',
        merchantCategoryCode: '5812',
        merchantName: 'Sushi Bar',
        type: 'debit',
      },
      {
        id: 'txn_00018',
        accountId: 'acc_1001_sav',
        amountCents: -1250,
        currency: 'EUR',
        date: new Date('2025-09-22'),
        description: 'GROCERY STORE',
        merchantCategoryCode: '5411',
        merchantName: 'Grocery Store',
        type: 'debit',
      },
    ];
  }
}
