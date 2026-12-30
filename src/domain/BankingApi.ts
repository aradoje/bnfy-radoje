import type { Transaction } from './Transaction.js';
import type { UserId } from './UserId.js';

export interface BankingApi {
  fetchTransactions(userId: UserId): Promise<Transaction[]>;
}
