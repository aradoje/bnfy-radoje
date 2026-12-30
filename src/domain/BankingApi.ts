import type { Transaction } from './Transaction.js';
import type { UserId } from './UserId.js';

export class BankingApiUnavailable extends Error {
  override readonly name = 'BankingApiUnavailable';
}

export class UserNotFound extends Error {
  override readonly name = 'UserNotFound';
}

export interface BankingApi {
  /** Throws UserNotFound or BankingApiUnavailable. */
  fetchTransactions(userId: UserId): Promise<Transaction[]>;
}
