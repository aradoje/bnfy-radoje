import { expect } from 'vitest';
import { BankingApiUnavailable } from '../../src/domain/BankingApi.js';
import { aTransaction } from '../transactions.js';
import { test } from './fixtures.js';

test('syncing a user returns a sync summary', async ({ app, bank }) => {
  // given
  bank.returns(
    aTransaction({ id: 'txn_1', accountId: 'acc_1', date: new Date('2025-09-20') }),
    aTransaction({ id: 'txn_2', accountId: 'acc_1', date: new Date('2025-09-01') }),
    aTransaction({ id: 'txn_3', accountId: 'acc_2', date: new Date('2025-09-22') }),
  );

  // when
  const response = await app.inject({ method: 'POST', url: '/api/users/user_1001/sync' });

  // then
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({
    user_id: 'user_1001',
    synced_accounts: 2,
    new_transactions: 3,
    duplicate_transactions: 0,
    synced_from: '2025-09-01',
  });
});

test('syncing again counts already stored transactions as duplicates', async ({ app, bank }) => {
  // given
  bank.returns(aTransaction({ id: 'txn_1' }), aTransaction({ id: 'txn_2' }));
  await app.inject({ method: 'POST', url: '/api/users/user_1001/sync' });
  bank.returns(
    aTransaction({ id: 'txn_1' }),
    aTransaction({ id: 'txn_2' }),
    aTransaction({ id: 'txn_3' }),
  );

  // when
  const response = await app.inject({ method: 'POST', url: '/api/users/user_1001/sync' });

  // then
  expect(response.json()).toMatchObject({ new_transactions: 1, duplicate_transactions: 2 });
});

test('a blank user id is rejected with 400', async ({ app }) => {
  // when
  const response = await app.inject({ method: 'POST', url: '/api/users/%20/sync' });

  // then
  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({
    error: 'InvalidUserId',
    message: 'User id must not be blank',
  });
});

test('an unavailable bank returns 502', async ({ app, bank }) => {
  // given
  bank.failsWith(new BankingApiUnavailable('Banking API responded with 500'));

  // when
  const response = await app.inject({ method: 'POST', url: '/api/users/user_1001/sync' });

  // then
  expect(response.statusCode).toBe(502);
  expect(response.json()).toEqual({
    error: 'BankingApiUnavailable',
    message: 'The Banking API is unavailable',
  });
});
