import type { FastifyInstance } from 'fastify';
import { test as base } from 'vitest';
import { buildApp } from '../../src/app.js';
import type { Transaction } from '../../src/domain/Transaction.js';

class FakeBank {
  private transactions: Transaction[] = [];

  returns(...transactions: Transaction[]): void {
    this.transactions = transactions;
  }

  async fetchTransactions(): Promise<Transaction[]> {
    return this.transactions;
  }
}

export const test = base.extend<{ bank: FakeBank; app: FastifyInstance }>({
  bank: async ({}, use) => {
    await use(new FakeBank());
  },
  app: async ({ bank }, use) => {
    const app = buildApp({ logger: false }, bank);
    await use(app);
    await app.close();
  },
});
