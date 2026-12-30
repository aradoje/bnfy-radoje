import Fastify, { type FastifyInstance } from 'fastify';
import { SyncTransactionsHandler } from './app/SyncTransactions.js';
import type { BankingApi } from './domain/BankingApi.js';
import { DummyBankingApi } from './infra/banking/DummyBankingApi.js';
import { registerErrorHandling } from './infra/http/errorHandling.js';
import { registerSyncTransactionsRoute } from './infra/http/syncTransactionsRoute.js';
import { InMemoryTransactionRepository } from './infra/persistence/InMemoryTransactionRepository.js';

export interface AppConfig {
  logger: boolean;
}

export function buildApp(
  config: AppConfig,
  bankingApi: BankingApi = new DummyBankingApi(),
): FastifyInstance {
  const app = Fastify({ logger: config.logger });
  const transactions = new InMemoryTransactionRepository();

  registerErrorHandling(app);
  registerSyncTransactionsRoute(app, new SyncTransactionsHandler(bankingApi, transactions));

  return app;
}
