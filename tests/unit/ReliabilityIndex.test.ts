import { expect, test } from 'vitest';
import { ReliabilityIndex } from '../../src/domain/ReliabilityIndex.js';

const noPoints = {
  incomeRegularity: 0,
  incomeCoverage: 0,
  essentialPayments: 0,
  savings: 0,
  negativeBalanceDays: 0,
  lateFees: 0,
  highRiskSpending: 0,
};

test('adds up the points of every part', () => {
  // when
  const index = new ReliabilityIndex({
    incomeRegularity: 25,
    incomeCoverage: 23,
    essentialPayments: 13,
    savings: 7,
    negativeBalanceDays: -4,
    lateFees: -5,
    highRiskSpending: -3,
  });

  // then
  expect(index.value).toBe(56);
});

test.for([
  { total: 0, band: 'LOW' },
  { total: 49, band: 'LOW' },
  { total: 50, band: 'MEDIUM' },
  { total: 74, band: 'MEDIUM' },
  { total: 75, band: 'HIGH' },
  { total: 100, band: 'HIGH' },
])('a total of $total is $band', ({ total, band }) => {
  // when
  const index = new ReliabilityIndex({ ...noPoints, incomeRegularity: total });

  // then
  expect(index).toEqual({ value: total, band });
});

test.for([
  { total: -20, value: 0, band: 'LOW' },
  { total: 101, value: 100, band: 'HIGH' },
])('a total of $total is limited to $value', ({ total, value, band }) => {
  // when
  const index = new ReliabilityIndex({ ...noPoints, incomeRegularity: total });

  // then
  expect(index).toEqual({ value, band });
});
