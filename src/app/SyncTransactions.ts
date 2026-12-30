import type { BankingApi } from '../domain/BankingApi.js';
import type { Transaction } from '../domain/Transaction.js';
import type { TransactionRepository } from '../domain/TransactionRepository.js';
import { UserId } from '../domain/UserId.js';

export interface SyncTransactionsCommand {
  userId: string;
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
  ) {}

  async handle(command: SyncTransactionsCommand): Promise<SyncTransactionsResult> {
    const userId = new UserId(command.userId);
    const fetched = await this.bankingApi.fetchTransactions(userId);
    const newTransactions = await this.transactions.save(userId, fetched);

    return {
      userId: userId.value,
      syncedAccounts: new Set(fetched.map(({ accountId }) => accountId)).size,
      newTransactions,
      duplicateTransactions: fetched.length - newTransactions,
      syncedFrom: this.earliestDate(fetched),
    };
  }

  private earliestDate(transactions: Transaction[]): Date | null {
    const dates = transactions.map((transaction) => transaction.date);
    dates.sort((a, b) => a.getTime() - b.getTime());
    return dates[0] ?? null;
  }
}
