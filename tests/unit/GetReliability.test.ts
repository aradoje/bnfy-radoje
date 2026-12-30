import { expect, test } from 'vitest';
import { GetReliabilityHandler } from '../../src/app/GetReliability.js';
import type { MerchantCategory } from '../../src/domain/MerchantCategory.js';
import { ReliabilityScorer } from '../../src/domain/ReliabilityScorer.js';
import type { ScoringWindow } from '../../src/domain/ScoringWindow.js';
import { SyncedWindow } from '../../src/domain/SyncedWindow.js';
import type { Transaction } from '../../src/domain/Transaction.js';
import { UserId } from '../../src/domain/UserId.js';
import { InMemoryMerchantCategoryRepository } from '../../src/infra/persistence/InMemoryMerchantCategoryRepository.js';
import { InMemorySyncRepository } from '../../src/infra/persistence/InMemorySyncRepository.js';
import { InMemoryTransactionRepository } from '../../src/infra/persistence/InMemoryTransactionRepository.js';
import { aTransaction } from '../transactions.js';

class RecordingScorer extends ReliabilityScorer {
  transactionIds: string[] = [];
  merchantCategories: MerchantCategory[] = [];

  override score(
    transactions: Transaction[],
    merchantCategories: MerchantCategory[],
    window: ScoringWindow,
  ) {
    this.transactionIds = transactions.map(({ id }) => id);
    this.merchantCategories = merchantCategories;
    return super.score(transactions, merchantCategories, window);
  }
}

test("scores only the user's transactions inside the scoring window", async () => {
  // given
  const user = new UserId('user_1');
  const transactions = new InMemoryTransactionRepository();
  await transactions.save(user, [
    aTransaction({ id: 'day before the window', date: new Date('2025-09-30') }),
    aTransaction({ id: 'first day', date: new Date('2025-10-01') }),
    aTransaction({ id: 'as_of', date: new Date('2026-03-15') }),
    aTransaction({ id: 'day after as_of', date: new Date('2026-03-16') }),
  ]);
  await transactions.save(new UserId('user_2'), [
    aTransaction({ id: 'other user', date: new Date('2026-01-01') }),
  ]);
  const syncs = new InMemorySyncRepository();
  await syncs.save(user, new SyncedWindow(new Date('2025-09-01'), new Date('2026-04-01')));
  const merchantCategories = new InMemoryMerchantCategoryRepository();
  await merchantCategories.save([{ code: '9001', group: 'income' }]);
  const scorer = new RecordingScorer();
  const handler = new GetReliabilityHandler(syncs, transactions, merchantCategories, scorer);

  // when
  await handler.handle({ userId: 'user_1', asOf: '2026-03-15' });

  // then
  expect(scorer.transactionIds).toEqual(['first day', 'as_of']);
  expect(scorer.merchantCategories).toEqual([{ code: '9001', group: 'income' }]);
});
