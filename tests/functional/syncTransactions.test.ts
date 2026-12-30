import { expect } from 'vitest';
import { test } from './fixtures.js';

test('syncing a user returns a sync summary', async ({ app }) => {
  // given
  const userId = 'user_1001';

  // when
  const response = await app.inject({ method: 'POST', url: `/api/users/${userId}/sync` });

  // then
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({
    user_id: 'user_1001',
    synced_accounts: 2,
    new_transactions: 168,
    duplicate_transactions: 0,
    synced_from: '2025-09-01',
  });
});
