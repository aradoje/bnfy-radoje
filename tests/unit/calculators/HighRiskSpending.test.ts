import { expect, test } from 'vitest';
import { highRiskSpending } from '../../../src/domain/calculators/HighRiskSpending.js';
import type { MerchantCategory } from '../../../src/domain/MerchantCategory.js';
import { aTransaction } from '../../transactions.js';

const GAMBLING = '7995';
const CRYPTO = '6051';
const RENT = '6513';
const CASH = '6011';
const SAVINGS = '6540';
const SALARY = '9001';

const categories: MerchantCategory[] = [
  { code: GAMBLING, group: 'high_risk' },
  { code: CRYPTO, group: 'high_risk' },
  { code: RENT, group: 'essential' },
  { code: CASH, group: 'cash' },
  { code: SAVINGS, group: 'savings' },
  { code: SALARY, group: 'income' },
];

const money = (merchantCategoryCode: string, amountCents: number) =>
  aTransaction({ merchantCategoryCode, amountCents });

test.for([
  { percent: 1, points: 0, driver: null },
  { percent: 4, points: -1, driver: 'High-risk spending is 4% of all spending' },
  { percent: 12, points: -3, driver: 'High-risk spending is 12% of all spending' },
  { percent: 20, points: -5, driver: 'High-risk spending is 20% of all spending' },
  { percent: 100, points: -5, driver: 'High-risk spending is 100% of all spending' },
])('a high-risk share of $percent% gives $points points', ({ percent, points, driver }) => {
  // given
  const transactions = [money(GAMBLING, -percent * 100), money(RENT, -(100 - percent) * 100)];

  // when
  const result = highRiskSpending(transactions, categories);

  // then
  expect(result).toEqual({ points, metric: percent / 100, driver });
});

test('compares every high-risk category with all money spent, including cash', () => {
  // given
  const transactions = [
    money(GAMBLING, -500),
    money(CRYPTO, -700),
    money(CASH, -8800),
    money(SAVINGS, -50000),
    money(SALARY, 200000),
  ];

  // when
  const result = highRiskSpending(transactions, categories);

  // then
  expect(result.driver).toBe('High-risk spending is 12% of all spending');
});

test('a user without spending gets no penalty', () => {
  // when
  const result = highRiskSpending([money(SALARY, 200000)], categories);

  // then
  expect(result).toEqual({ points: 0, metric: 0, driver: null });
});
