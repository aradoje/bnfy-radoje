import {
  codesInGroup,
  type MerchantCategory,
  MerchantCategoryGroup,
} from '../MerchantCategory.js';
import { MONTHS_IN_WINDOW } from '../ScoringWindow.js';
import type { Transaction } from '../Transaction.js';

const MAX_POINTS = 25;

export interface IncomeRegularity {
  points: number;
  metric: number;
  driver: string;
}

export function incomeRegularity(
  transactions: Transaction[],
  merchantCategories: MerchantCategory[],
): IncomeRegularity {
  const incomeCodes = codesInGroup(merchantCategories, MerchantCategoryGroup.Income);
  const monthsWithIncome = new Set(
    transactions
      .filter(({ merchantCategoryCode }) => incomeCodes.has(merchantCategoryCode))
      .map(({ date }) => date.toISOString().slice(0, 7)),
  ).size;
  const metric = monthsWithIncome / MONTHS_IN_WINDOW;

  return {
    points: Math.round(metric * MAX_POINTS),
    metric,
    driver: `Income present in ${monthsWithIncome}/${MONTHS_IN_WINDOW} months`,
  };
}
