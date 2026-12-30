import type { BankingApi } from '../domain/BankingApi.js';
import type { MerchantCategoryRepository } from '../domain/MerchantCategoryRepository.js';
import { SyncedWindow } from '../domain/SyncedWindow.js';
import type { SyncRepository } from '../domain/SyncRepository.js';
import type { Transaction } from '../domain/Transaction.js';
import type { TransactionRepository } from '../domain/TransactionRepository.js';
import { UserId } from '../domain/UserId.js';

export interface SyncTransactionsCommand {
  userId: string;
  /** First day to sync, YYYY-MM-DD. */
  from: string;
}

export interface SyncTransactionsResult {
  userId: string;
  syncedAccounts: number;
  newTransactions: number;
  duplicateTransactions: number;
  syncedFrom: Date | null;
}

export class SyncTransactionsHandler {
  constructor(
    private readonly bankingApi: BankingApi,
    private readonly transactions: TransactionRepository,
    private readonly syncs: SyncRepository,
    private readonly merchantCategories: MerchantCategoryRepository,
  ) {}

  async handle(command: SyncTransactionsCommand): Promise<SyncTransactionsResult> {
    const userId = new UserId(command.userId);
    const from = new Date(command.from);
    const to = new Date();
    const fetched = await this.bankingApi.fetchTransactions(userId, from, to);
    const merchantCategories = await this.bankingApi.fetchMerchantCategories();

    await this.merchantCategories.save(merchantCategories);
    const newTransactions = await this.transactions.save(userId, fetched);
    await this.widenSyncedWindow(userId, new SyncedWindow(from, to));

    return {
      userId: userId.value,
      syncedAccounts: new Set(fetched.map(({ accountId }) => accountId)).size,
      newTransactions,
      duplicateTransactions: fetched.length - newTransactions,
      syncedFrom: this.earliestDate(fetched),
    };
  }

  private async widenSyncedWindow(userId: UserId, synced: SyncedWindow): Promise<void> {
    const existing = await this.syncs.find(userId);
    await this.syncs.save(userId, existing?.widenedBy(synced) ?? synced);
  }

  private earliestDate(transactions: Transaction[]): Date | null {
    const dates = transactions.map((transaction) => transaction.date);
    dates.sort((a, b) => a.getTime() - b.getTime());
    return dates[0] ?? null;
  }
}
