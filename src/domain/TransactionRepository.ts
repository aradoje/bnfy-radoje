import type { Transaction } from './Transaction.js';
import type { UserId } from './UserId.js';

export interface TransactionRepository {
  /** Upserts by transaction id and returns how many were new. */
  save(userId: UserId, transactions: Transaction[]): Promise<number>;

  /** Both ends of the range are inclusive. */
  find(userId: UserId, from: Date, to: Date): Promise<Transaction[]>;
}
