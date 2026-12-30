import { expect } from 'vitest';
import { aTransaction } from '../transactions.js';
import { test } from './fixtures.js';

test("returns the score with its metrics and drivers for a synchronized user", async ({
  bank,
  app,
}) => {
  // given salary, freelance income and rent
  const date = new Date('2026-03-01');
  bank.returns(
    aTransaction({ id: 'salary', date, merchantCategoryCode: '9001', amountCents: 200000 }),
    aTransaction({ id: 'freelance', date, merchantCategoryCode: '9002', amountCents: 50000 }),
    aTransaction({ id: 'rent', date, merchantCategoryCode: '6513', amountCents: -100000 }),
  );
  await app.inject({ method: 'POST', url: '/api/users/user_1002/sync' });

  // when
  const response = await app.inject('/api/users/user_1002/reliability?as_of=2026-03-15');

  // then
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({
    user_id: 'user_1002',
    from: '2026-03-15',
    currency: 'EUR',
    reliability_index: expect.any(Number),
    score_band: expect.stringMatching(/^(LOW|MEDIUM|HIGH)$/),
    metrics: {
      income_regularity: expect.any(Number),
      income_coverage_ratio: expect.any(Number),
      essential_payments_consistency: expect.any(Number),
      good_months: expect.any(Number),
      negative_balance_days: expect.any(Number),
      late_fee_events: expect.any(Number),
    },
    drivers: expect.any(Array),
  });
});

test.for(['', '?as_of=20-02-2026', '?as_of=2026-02-30'])(
  'a missing or invalid as_of is rejected with 400: "%s"',
  async (query, { app }) => {
    // when
    const response = await app.inject(`/api/users/user_1001/reliability${query}`);

    // then
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: 'InvalidAsOfDate',
      message: 'as_of must be a valid date in YYYY-MM-DD format',
    });
  },
);

test('a blank user id is rejected with 400', async ({ app }) => {
  // when
  const response = await app.inject('/api/users/%20/reliability?as_of=2026-02-20');

  // then
  expect(response.statusCode).toBe(400);
  expect(response.json()).toMatchObject({ error: 'InvalidUserId' });
});

test('a user that was never synchronized gets 404', async ({ app }) => {
  // when
  const response = await app.inject('/api/users/user_1001/reliability?as_of=2026-02-20');

  // then
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({
    error: 'UserNotSynchronized',
    message: 'User has not been synchronized',
  });
});

test.for([
  { reason: 'starts before the synced window', asOf: '2026-01-31' },
  { reason: 'ends after the synced window', asOf: '2999-02-20' },
])('returns 409 when the scoring window $reason', async ({ asOf }, { app }) => {
  // given a synced window from 2025-09-01 (see fixtures) through now
  await app.inject({ method: 'POST', url: '/api/users/user_1001/sync' });

  // when
  const response = await app.inject(`/api/users/user_1001/reliability?as_of=${asOf}`);

  // then
  expect(response.statusCode).toBe(409);
  expect(response.json()).toEqual({
    error: 'ScoringWindowNotCovered',
    message: 'No completed sync covers the entire scoring window',
  });
});
