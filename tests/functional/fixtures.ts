import type { FastifyInstance } from 'fastify';
import { test as base } from 'vitest';
import { buildApp } from '../../src/app.js';
import type { MerchantCategory } from '../../src/domain/MerchantCategory.js';
import type { Transaction } from '../../src/domain/Transaction.js';
import { HttpBankingApi } from '../../src/infra/banking/HttpBankingApi.js';
import { FakeBankHttp } from '../bankHttp.js';

export const config = {
  logger: false,
  dataFrom: '2025-09-01',
  bankingApi: { baseUrl: 'http://bank.test', apiKey: 'test', retries: 0 },
};

class FakeBank {
  private transactions: Transaction[] = [];
  private error: Error | null = null;

  returns(...transactions: Transaction[]): void {
    this.transactions = transactions;
  }

  failsWith(error: Error): void {
    this.error = error;
  }

  async fetchTransactions(): Promise<Transaction[]> {
    if (this.error) {
      throw this.error;
    }
    return this.transactions;
  }

  async fetchMerchantCategories(): Promise<MerchantCategory[]> {
    return [
      { code: '9001', group: 'income' },
      { code: '9002', group: 'income' },
      { code: '6513', group: 'essential' },
    ];
  }
}

export const test = base.extend<{ bank: FakeBank; app: FastifyInstance }>({
  bank: async ({}, use) => {
    await use(new FakeBank());
  },
  app: async ({ bank }, use) => {
    const app = buildApp(config, bank);
    await use(app);
    await app.close();
  },
});

/** Runs the real banking client; only its HTTP calls are faked. */
export const testWithBankHttp = base.extend<{ bankHttp: FakeBankHttp; app: FastifyInstance }>({
  bankHttp: async ({}, use) => {
    await use(new FakeBankHttp());
  },
  app: async ({ bankHttp }, use) => {
    const app = buildApp(config, new HttpBankingApi(config.bankingApi, bankHttp.fetch));
    await use(app);
    await app.close();
  },
});
