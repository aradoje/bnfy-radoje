import { expect, test } from 'vitest';
import { incomeRegularity } from '../../../src/domain/calculators/IncomeRegularity.js';
import type { MerchantCategory } from '../../../src/domain/MerchantCategory.js';
import { aTransaction } from '../../transactions.js';

const categories: MerchantCategory[] = [
  { code: '9001', group: 'income' },
  { code: '9002', group: 'income' },
  { code: '6540', group: 'savings' },
];

function salaryOn(date: string) {
  return aTransaction({ date: new Date(date), merchantCategoryCode: '9001', amountCents: 250000 });
}

test.for([
  { months: ['01', '02', '03', '04', '05', '06'], points: 25, metric: 1 },
  { months: ['01', '02', '03', '05', '06'], points: 21, metric: 5 / 6 },
  { months: ['01', '02', '03'], points: 13, metric: 0.5 },
  { months: [], points: 0, metric: 0 },
])('income in $months.length of 6 months gives $points points', ({ months, points, metric }) => {
  // given
  const transactions = months.map((month) => salaryOn(`2026-${month}-28`));

  // when
  const result = incomeRegularity(transactions, categories);

  // then
  expect(result).toEqual({
    points,
    metric,
    driver: `Income present in ${months.length}/6 months`,
  });
});

test('several incomes in one month count as one month', () => {
  // given
  const transactions = [
    salaryOn('2026-01-01'),
    aTransaction({ date: new Date('2026-01-31'), merchantCategoryCode: '9002' }),
  ];

  // when
  const result = incomeRegularity(transactions, categories);

  // then
  expect(result.driver).toBe('Income present in 1/6 months');
});

test('money received outside the income categories is not income', () => {
  // given
  const savingsTransfer = aTransaction({ merchantCategoryCode: '6540', amountCents: 200000 });
  const unknownCode = aTransaction({ merchantCategoryCode: '0000', amountCents: 200000 });

  // when
  const result = incomeRegularity([savingsTransfer, unknownCode], categories);

  // then
  expect(result.points).toBe(0);
});
