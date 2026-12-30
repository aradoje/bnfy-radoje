import { expect, test } from 'vitest';
import { essentialPayments } from '../../../src/domain/calculators/EssentialPayments.js';
import type { MerchantCategory } from '../../../src/domain/MerchantCategory.js';
import { aTransaction } from '../../transactions.js';

const RENT = '6513';
const GROCERIES = '5411';
const RESTAURANT = '5812';
const UNKNOWN = '0000';
const MONTHS = ['01', '02', '03', '04', '05', '06'];

const categories: MerchantCategory[] = [
  { code: RENT, group: 'essential' },
  { code: GROCERIES, group: 'essential' },
  { code: RESTAURANT, group: 'discretionary' },
];

const payment = (merchantCategoryCode: string, date: string) =>
  aTransaction({ merchantCategoryCode, date: new Date(date) });

const monthly = (code: string, months = MONTHS) =>
  months.map((month) => payment(code, `2026-${month}-15`));

test.for([
  {
    paid: 'every category every month',
    transactions: [...monthly(RENT), ...monthly(GROCERIES)],
    present: 12,
    points: 25,
  },
  {
    paid: 'one category with a month missing',
    transactions: [...monthly(RENT), ...monthly(GROCERIES, MONTHS.slice(1))],
    present: 11,
    points: 23,
  },
  {
    paid: 'only one of the two categories',
    transactions: monthly(RENT),
    present: 6,
    points: 13,
  },
  {
    paid: 'only non-essential and unknown categories every month',
    transactions: [...monthly(RESTAURANT), ...monthly(UNKNOWN)],
    present: 0,
    points: 0,
  },
  { paid: 'nothing', transactions: [], present: 0, points: 0 },
])('paying $paid gives $points points', ({ transactions, present, points }) => {
  // when
  const result = essentialPayments(transactions, categories);

  // then
  expect(result).toEqual({
    points,
    metric: present / 12,
    driver: `Essential payments present in ${present}/12 category-months`,
  });
});

test('repeated payments in a month count once and other categories do not count', () => {
  // given
  const transactions = [
    payment(GROCERIES, '2026-01-01'),
    payment(GROCERIES, '2026-01-31'),
    payment(RESTAURANT, '2026-02-10'),
  ];

  // when
  const result = essentialPayments(transactions, categories);

  // then
  expect(result.metric).toBe(1 / 12);
});

test('a dictionary without essential categories gives no points and no ratio', () => {
  // when
  const result = essentialPayments(monthly(RENT), [{ code: RESTAURANT, group: 'discretionary' }]);

  // then
  expect(result).toEqual({
    points: 0,
    metric: null,
    driver: 'No essential categories to check payments against',
  });
});
