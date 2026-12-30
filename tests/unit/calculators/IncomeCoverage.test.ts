import { expect, test } from 'vitest';
import { incomeCoverage } from '../../../src/domain/calculators/IncomeCoverage.js';
import type { MerchantCategory } from '../../../src/domain/MerchantCategory.js';
import { aTransaction } from '../../transactions.js';

const categories: MerchantCategory[] = [
  { code: '9001', group: 'income' },
  { code: '9002', group: 'income' },
  { code: '6513', group: 'essential' },
  { code: '5411', group: 'essential' },
  { code: '5812', group: 'discretionary' },
  { code: '6540', group: 'savings' },
];

const salary = (amountCents: number) => aTransaction({ merchantCategoryCode: '9001', amountCents });
const rent = (amountCents: number) => aTransaction({ merchantCategoryCode: '6513', amountCents });

test.for([
  { incomeCents: 0, points: 0, driver: 'Income does not cover essential expenses (0.00x)' },
  { incomeCents: 50000, points: 8, driver: 'Income does not cover essential expenses (0.50x)' },
  { incomeCents: 100000, points: 15, driver: 'Income covers essential expenses (1.00x)' },
  { incomeCents: 141000, points: 18, driver: 'Income covers essential expenses (1.41x)' },
  { incomeCents: 200000, points: 22, driver: 'Income covers essential expenses (2.00x)' },
  { incomeCents: 300000, points: 25, driver: 'Income covers essential expenses (3.00x)' },
  { incomeCents: 1000000, points: 25, driver: 'Income covers essential expenses (10.00x)' },
])('$driver gives $points points', ({ incomeCents, points, driver }) => {
  // when
  const result = incomeCoverage([salary(incomeCents), rent(-100000)], categories);

  // then
  expect(result).toEqual({ points, metric: incomeCents / 100000, driver });
});

test('adds up every income and essential category and nothing else', () => {
  // given
  const transactions = [
    salary(100000),
    aTransaction({ merchantCategoryCode: '9002', amountCents: 50000 }),
    rent(-60000),
    aTransaction({ merchantCategoryCode: '5411', amountCents: -40000 }),
    aTransaction({ merchantCategoryCode: '5812', amountCents: -70000 }),
    aTransaction({ merchantCategoryCode: '6540', amountCents: 200000 }),
  ];

  // when
  const result = incomeCoverage(transactions, categories);

  // then
  expect(result.metric).toBe(1.5);
});

test('income without essential expenses scores as if they were just covered', () => {
  // when
  const result = incomeCoverage([salary(100000)], categories);

  // then
  expect(result).toEqual({
    points: 15,
    metric: null,
    driver: 'Income present, but no essential expenses found to compare it with',
  });
});

test('neither income nor essential expenses gives no points and no ratio', () => {
  // when
  const result = incomeCoverage([], categories);

  // then
  expect(result).toEqual({
    points: 0,
    metric: null,
    driver: 'No income and no essential expenses found',
  });
});
