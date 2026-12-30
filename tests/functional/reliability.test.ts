import { expect } from 'vitest';
import { aTransaction } from '../transactions.js';
import { test } from './fixtures.js';

test('scores income from the scoring window; the other values are still hardcoded', async ({
  bank,
  app,
}) => {
  // given salary (9001) or freelance income (9002) in five months of the window,
  // and salary on the day before it
  const incomes = [
    { date: '2025-09-30', code: '9001' },
    { date: '2025-10-01', code: '9001' },
    { date: '2025-11-28', code: '9001' },
    { date: '2025-12-28', code: '9002' },
    { date: '2026-01-28', code: '9002' },
    { date: '2026-03-15', code: '9001' },
  ];
  bank.returns(
    ...incomes.map(({ date, code }) =>
      aTransaction({ id: date, date: new Date(date), merchantCategoryCode: code }),
    ),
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
    reliability_index: 64,
    score_band: 'MEDIUM',
    metrics: {
      income_regularity: 0.83,
      income_coverage_ratio: 1.41,
      essential_payments_consistency: 0.89,
      good_months: 4,
      negative_balance_days: 54,
      late_fee_events: 1,
    },
    drivers: ['Income present in 5/6 months', 'Income covers essential expenses (1.41x)'],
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
