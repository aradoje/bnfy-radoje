import type { MerchantCategory } from './MerchantCategory.js';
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
  fetchTransactions(userId: UserId, from: Date, to: Date): Promise<Transaction[]>;

  /** Throws BankingApiUnavailable. */
  fetchMerchantCategories(): Promise<MerchantCategory[]>;
}
