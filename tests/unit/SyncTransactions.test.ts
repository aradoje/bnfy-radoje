import { expect, test } from 'vitest';
import { SyncTransactionsHandler } from '../../src/app/SyncTransactions.js';
import { BankingApiUnavailable } from '../../src/domain/BankingApi.js';
import type { MerchantCategory } from '../../src/domain/MerchantCategory.js';
import { UserId } from '../../src/domain/UserId.js';
import { InMemoryMerchantCategoryRepository } from '../../src/infra/persistence/InMemoryMerchantCategoryRepository.js';
import { InMemorySyncRepository } from '../../src/infra/persistence/InMemorySyncRepository.js';
import { InMemoryTransactionRepository } from '../../src/infra/persistence/InMemoryTransactionRepository.js';
import { aTransaction } from '../transactions.js';

test("another sync widens the user's synced window to the earliest start and the latest end", async () => {
  // given
  const syncs = new InMemorySyncRepository();
  const bank = { fetchTransactions: async () => [], fetchMerchantCategories: async () => [] };
  const handler = new SyncTransactionsHandler(
    bank,
    new InMemoryTransactionRepository(),
    syncs,
    new InMemoryMerchantCategoryRepository(),
  );
  await handler.handle({ userId: 'user_1001', from: '2025-09-01' });
  const beforeSecondSync = new Date();

  // when
  await handler.handle({ userId: 'user_1001', from: '2025-10-01' });

  // then
  const window = await syncs.find(new UserId('user_1001'));
  expect(window?.from).toEqual(new Date('2025-09-01'));
  expect(window?.to.getTime()).toBeGreaterThanOrEqual(beforeSecondSync.getTime());
});

test('another sync updates the merchant categories and keeps the ones the bank removed', async () => {
  // given
  let current: MerchantCategory[] = [
    { code: '5411', group: 'discretionary' },
    { code: '5812', group: 'discretionary' },
  ];
  const bank = {
    fetchTransactions: async () => [],
    fetchMerchantCategories: async () => current,
  };
  const merchantCategories = new InMemoryMerchantCategoryRepository();
  const handler = new SyncTransactionsHandler(
    bank,
    new InMemoryTransactionRepository(),
    new InMemorySyncRepository(),
    merchantCategories,
  );
  await handler.handle({ userId: 'user_1001', from: '2025-09-01' });
  current = [
    { code: '5411', group: 'essential' },
    { code: '9001', group: 'income' },
  ];

  // when
  await handler.handle({ userId: 'user_1001', from: '2025-09-01' });

  // then
  expect(await merchantCategories.findAll()).toEqual([
    { code: '5411', group: 'essential' },
    { code: '5812', group: 'discretionary' },
    { code: '9001', group: 'income' },
  ]);
});

test('a sync that cannot fetch the merchant categories saves nothing', async () => {
  // given
  const user = new UserId('user_1001');
  const transactions = new InMemoryTransactionRepository();
  const syncs = new InMemorySyncRepository();
  const bank = {
    fetchTransactions: async () => [aTransaction()],
    fetchMerchantCategories: async () => {
      throw new BankingApiUnavailable('Banking API responded with 500');
    },
  };
  const handler = new SyncTransactionsHandler(
    bank,
    transactions,
    syncs,
    new InMemoryMerchantCategoryRepository(),
  );

  // when
  const result = handler.handle({ userId: user.value, from: '2025-09-01' });

  // then
  await expect(result).rejects.toThrow(BankingApiUnavailable);
  expect(await transactions.find(user, new Date('2025-09-01'), new Date())).toEqual([]);
  expect(await syncs.find(user)).toBeNull();
});
