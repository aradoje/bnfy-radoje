import {
  codesInGroup,
  type MerchantCategory,
  MerchantCategoryGroup,
} from '../MerchantCategory.js';
import type { Transaction } from '../Transaction.js';

const LARGEST_PENALTY = 5;
const SHARE_WITH_LARGEST_PENALTY = 0.2;

export interface HighRiskSpending {
  /** Zero or negative. */
  points: number;
  /** Share of all spending, 0 when nothing was spent. */
  metric: number;
  /** Null when the high-risk spending is too small to cost points. */
  driver: string | null;
}

export function highRiskSpending(
  transactions: Transaction[],
  merchantCategories: MerchantCategory[],
): HighRiskSpending {
  const share = highRiskShare(transactions, merchantCategories);
  const penalty = Math.round(Math.min(share / SHARE_WITH_LARGEST_PENALTY, 1) * LARGEST_PENALTY);
  if (penalty === 0) {
    return { points: 0, metric: share, driver: null };
  }

  return {
    points: -penalty,
    metric: share,
    driver: `High-risk spending is ${Math.round(share * 100)}% of all spending`,
  };
}

function highRiskShare(transactions: Transaction[], merchantCategories: MerchantCategory[]): number {
  const savingsCodes = codesInGroup(merchantCategories, MerchantCategoryGroup.Savings);
  const highRiskCodes = codesInGroup(merchantCategories, MerchantCategoryGroup.HighRisk);
  // Cash withdrawals count as spending, but not as high-risk: we don't know what they paid for.
  const spending = transactions.filter(
    ({ amountCents, merchantCategoryCode }) =>
      amountCents < 0 && !savingsCodes.has(merchantCategoryCode),
  );
  const highRisk = spending.filter(({ merchantCategoryCode }) =>
    highRiskCodes.has(merchantCategoryCode),
  );

  return spending.length === 0 ? 0 : totalCents(highRisk) / totalCents(spending);
}

function totalCents(transactions: Transaction[]): number {
  return transactions.reduce((total, { amountCents }) => total + amountCents, 0);
}
