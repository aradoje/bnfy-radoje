import { expect } from 'vitest';
import { aBankTransaction } from '../bankHttp.js';
import { testWithBankHttp as test } from './fixtures.js';

test('syncing again after the bank adds a transaction stores only that one', async ({
  app,
  bankHttp,
}) => {
  // given
  const known = [
    aBankTransaction({ id: 'txn_1', date: '2025-09-20' }),
    aBankTransaction({ id: 'txn_2', date: '2025-09-05' }),
    aBankTransaction({ id: 'txn_3', date: '2025-09-12' }),
  ];
  bankHttp.hasAccount('acc_1', ...known);

  // when
  const first = await app.inject({ method: 'POST', url: '/api/users/user_1001/sync' });
  bankHttp.hasAccount('acc_1', ...known, aBankTransaction({ id: 'txn_4', date: '2025-09-25' }));
  const second = await app.inject({ method: 'POST', url: '/api/users/user_1001/sync' });

  // then
  expect(first.json()).toEqual({
    user_id: 'user_1001',
    synced_accounts: 1,
    new_transactions: 3,
    duplicate_transactions: 0,
    synced_from: '2025-09-05',
  });
  expect(second.json()).toMatchObject({ new_transactions: 1, duplicate_transactions: 3 });
});

test('a user the bank does not know returns 404', async ({ app }) => {
  // when
  const response = await app.inject({ method: 'POST', url: '/api/users/nobody/sync' });

  // then
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({ error: 'UserNotFound', message: 'User nobody not found' });
});
