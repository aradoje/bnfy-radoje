import { expect, test } from 'vitest';
import { lateFees } from '../../../src/domain/calculators/LateFees.js';
import type { MerchantCategory } from '../../../src/domain/MerchantCategory.js';
import { aTransaction } from '../../transactions.js';

const LATE_FEE = '6012';
const RESTAURANT = '5812';
const UNKNOWN = '0000';

const categories: MerchantCategory[] = [
  { code: LATE_FEE, group: 'fees' },
  { code: RESTAURANT, group: 'discretionary' },
];

test.for([
  { count: 1, points: -2, driver: '1 late fee' },
  { count: 2, points: -4, driver: '2 late fees' },
  { count: 3, points: -5, driver: '3 late fees' },
  { count: 10, points: -5, driver: '10 late fees' },
])('$driver: $points points', ({ count, points, driver }) => {
  // given
  const fees = Array.from({ length: count }, () =>
    aTransaction({ merchantCategoryCode: LATE_FEE }),
  );

  // when
  const result = lateFees(fees, categories);

  // then
  expect(result).toEqual({ points, metric: count, driver });
});

test('other and unknown categories are not late fees, so there is no penalty and no driver', () => {
  // given
  const transactions = [
    aTransaction({ merchantCategoryCode: RESTAURANT }),
    aTransaction({ merchantCategoryCode: UNKNOWN }),
  ];

  // when
  const result = lateFees(transactions, categories);

  // then
  expect(result).toEqual({ points: 0, metric: 0, driver: null });
});
