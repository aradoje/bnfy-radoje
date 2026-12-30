import { expect, test } from 'vitest';
import { savings } from '../../../src/domain/calculators/Savings.js';
import type { MerchantCategory } from '../../../src/domain/MerchantCategory.js';
import type { AccountType } from '../../../src/domain/Transaction.js';
import { aTransaction } from '../../transactions.js';

const SALARY = '9001';
const SAVINGS = '6540';
const RENT = '6513';

const categories: MerchantCategory[] = [
  { code: SALARY, group: 'income' },
  { code: SAVINGS, group: 'savings' },
  { code: RENT, group: 'essential' },
];

const salary = aTransaction({ merchantCategoryCode: SALARY, amountCents: 100000 });

const transfer = (accountType: AccountType, amountCents: number) =>
  aTransaction({ merchantCategoryCode: SAVINGS, accountType, amountCents });

test.for([
  { percent: 0, points: 0, driver: null },
  { percent: 1, points: 1, driver: 'Saved 1% of income' },
  { percent: 11, points: 11, driver: 'Saved 11% of income' },
  { percent: 25, points: 25, driver: 'Saved 25% of income' },
  { percent: 60, points: 25, driver: 'Saved 60% of income' },
])('saving $percent% of income gives $points points', ({ percent, points, driver }) => {
  // when
  const result = savings([salary, transfer('savings', percent * 1000)], categories);

  // then
  expect(result).toEqual({ points, metric: percent / 100, driver });
});

test.for<{ change: string; accountType: AccountType; amountCents: number; rate: number }>([
  { change: 'into savings', accountType: 'savings', amountCents: 10000, rate: 0.1 },
  { change: 'out of savings', accountType: 'savings', amountCents: -10000, rate: -0.1 },
  { change: 'from checking to savings', accountType: 'checking', amountCents: -10000, rate: 0.1 },
  { change: 'from savings to checking', accountType: 'checking', amountCents: 10000, rate: -0.1 },
])('money moving $change changes the rate by $rate', ({ accountType, amountCents, rate }) => {
  // when
  const result = savings([salary, transfer(accountType, amountCents)], categories);

  // then
  expect(result.metric).toBe(rate);
});

test('using up savings gives no points and no driver', () => {
  // when
  const result = savings([salary, transfer('savings', -50000)], categories);

  // then
  expect(result).toEqual({ points: 0, metric: -0.5, driver: null });
});

test('only savings transactions count as saving', () => {
  // given
  const rent = aTransaction({ merchantCategoryCode: RENT, amountCents: -50000 });

  // when
  const result = savings([salary, rent], categories);

  // then
  expect(result.metric).toBe(0);
});

test('saving without income gives no points, because there is nothing to compare it with', () => {
  // when
  const result = savings([transfer('savings', 10000)], categories);

  // then
  expect(result).toEqual({ points: 0, metric: null, driver: null });
});
