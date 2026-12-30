import {
  codesInGroup,
  type MerchantCategory,
  MerchantCategoryGroup,
} from '../MerchantCategory.js';
import type { Transaction } from '../Transaction.js';

const PENALTY_PER_FEE = 2;
const LARGEST_PENALTY = 5;

export interface LateFees {
  /** Zero or negative. */
  points: number;
  metric: number;
  /** Null when there are no late fees, because they then don't influence the score. */
  driver: string | null;
}

export function lateFees(
  transactions: Transaction[],
  merchantCategories: MerchantCategory[],
): LateFees {
  const feeCodes = codesInGroup(merchantCategories, MerchantCategoryGroup.Fees);
  const count = transactions.filter(({ merchantCategoryCode }) =>
    feeCodes.has(merchantCategoryCode),
  ).length;
  if (count === 0) {
    return { points: 0, metric: 0, driver: null };
  }

  return {
    points: -Math.min(count * PENALTY_PER_FEE, LARGEST_PENALTY),
    metric: count,
    driver: count === 1 ? '1 late fee' : `${count} late fees`,
  };
}
