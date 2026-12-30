import type { Transaction } from '../../domain/Transaction.js';
import type { TransactionRepository } from '../../domain/TransactionRepository.js';
import type { UserId } from '../../domain/UserId.js';

export class InMemoryTransactionRepository implements TransactionRepository {
  private readonly byUser = new Map<string, Map<string, Transaction>>();

  async save(userId: UserId, transactions: Transaction[]): Promise<number> {
    const stored = this.byUser.get(userId.value) ?? new Map<string, Transaction>();
    const sizeBefore = stored.size;
    for (const transaction of transactions) {
      stored.set(transaction.id, transaction);
    }
    this.byUser.set(userId.value, stored);
    return stored.size - sizeBefore;
  }

  async find(userId: UserId, from: Date, to: Date): Promise<Transaction[]> {
    const stored = this.byUser.get(userId.value)?.values() ?? [];
    return [...stored].filter(({ date }) => date >= from && date <= to);
  }
}
