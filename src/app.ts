import Fastify, { type FastifyInstance } from 'fastify';
import { GetReliabilityHandler } from './app/GetReliability.js';
import { SyncTransactionsHandler } from './app/SyncTransactions.js';
import type { BankingApi } from './domain/BankingApi.js';
import { ReliabilityScorer } from './domain/ReliabilityScorer.js';
import { type BankingApiConfig, HttpBankingApi } from './infra/banking/HttpBankingApi.js';
import { registerErrorHandling } from './infra/http/errorHandling.js';
import { registerReliabilityRoute } from './infra/http/reliabilityRoute.js';
import { registerSyncTransactionsRoute } from './infra/http/syncTransactionsRoute.js';
import { InMemoryMerchantCategoryRepository } from './infra/persistence/InMemoryMerchantCategoryRepository.js';
import { InMemorySyncRepository } from './infra/persistence/InMemorySyncRepository.js';
import { InMemoryTransactionRepository } from './infra/persistence/InMemoryTransactionRepository.js';

export interface AppConfig {
  logger: boolean;
  /** First day to sync, YYYY-MM-DD. */
  dataFrom: string;
  bankingApi: BankingApiConfig;
}

export function buildApp(
  config: AppConfig,
  bankingApi: BankingApi = new HttpBankingApi(config.bankingApi),
): FastifyInstance {
  const app = Fastify({ logger: config.logger });
  const transactions = new InMemoryTransactionRepository();
  const syncs = new InMemorySyncRepository();
  const merchantCategories = new InMemoryMerchantCategoryRepository();

  registerErrorHandling(app);
  registerSyncTransactionsRoute(
    app,
    new SyncTransactionsHandler(bankingApi, transactions, syncs, merchantCategories),
    config.dataFrom,
  );
  registerReliabilityRoute(
    app,
    new GetReliabilityHandler(syncs, transactions, merchantCategories, new ReliabilityScorer()),
  );

  return app;
}
