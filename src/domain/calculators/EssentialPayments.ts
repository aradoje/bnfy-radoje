import {
  codesInGroup,
  type MerchantCategory,
  MerchantCategoryGroup,
} from '../MerchantCategory.js';
import { MONTHS_IN_WINDOW } from '../ScoringWindow.js';
import type { Transaction } from '../Transaction.js';

const MAX_POINTS = 25;

export interface EssentialPayments {
  points: number;
  /** Null when the bank's dictionary has no essential categories. */
  metric: number | null;
  driver: string;
}

/** Counts every essential category in the dictionary, also those the user never pays for. */
export function essentialPayments(
  transactions: Transaction[],
  merchantCategories: MerchantCategory[],
): EssentialPayments {
  const essentialCodes = codesInGroup(merchantCategories, MerchantCategoryGroup.Essential);
  if (essentialCodes.size === 0) {
    return { points: 0, metric: null, driver: 'No essential categories to check payments against' };
  }

  const present = countCategoryMonths(transactions, essentialCodes);
  const expected = MONTHS_IN_WINDOW * essentialCodes.size;
  const metric = present / expected;
  return {
    points: Math.round(metric * MAX_POINTS),
    metric,
    driver: `Essential payments present in ${present}/${expected} category-months`,
  };
}

function countCategoryMonths(transactions: Transaction[], codes: Set<string>): number {
  return new Set(
    transactions
      .filter(({ merchantCategoryCode }) => codes.has(merchantCategoryCode))
      .map(({ merchantCategoryCode, date }) => {
        return `${merchantCategoryCode} ${date.toISOString().slice(0, 7)}`;
      }),
  ).size;
}
