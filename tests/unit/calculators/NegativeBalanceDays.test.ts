import { expect, test } from 'vitest';
import { negativeBalanceDays } from '../../../src/domain/calculators/NegativeBalanceDays.js';
import { ScoringWindow } from '../../../src/domain/ScoringWindow.js';
import { aTransaction } from '../../transactions.js';

const window = new ScoringWindow('2026-06-30');

const money = (date: string, amountCents: number, accountId = 'acc_1') =>
  aTransaction({ date: new Date(date), amountCents, accountId });

test.for([
  { days: 4, incomeOn: '2026-01-05', points: 0, driver: null },
  { days: 9, incomeOn: '2026-01-10', points: -1, driver: 'Estimated negative balance on 9 days' },
  { days: 45, incomeOn: '2026-02-15', points: -5, driver: 'Estimated negative balance on 45 days' },
  { days: 90, incomeOn: '2026-04-01', points: -10, driver: 'Estimated negative balance on 90 days' },
  { days: 180, incomeOn: '2026-06-30', points: -10, driver: 'Estimated negative balance on 180 days' },
])('$days negative days give $points points', ({ days, incomeOn, points, driver }) => {
  // given
  const transactions = [money(incomeOn, 200000), money('2026-01-01', -100000)];

  // when
  const result = negativeBalanceDays(transactions, window);

  // then
  expect(result).toEqual({ points, metric: days, driver });
});

test('a balance that stays negative counts through the last day of the window', () => {
  // when
  const result = negativeBalanceDays([money('2026-06-29', -100)], window);

  // then
  expect(result.metric).toBe(2);
});

test('a day counts by its closing balance over all accounts', () => {
  // given
  const transactions = [
    money('2026-01-01', -100000, 'acc_1'),
    money('2026-01-01', 100000, 'acc_2'),
  ];

  // when
  const result = negativeBalanceDays(transactions, window);

  // then
  expect(result).toEqual({ points: 0, metric: 0, driver: null });
});
