import {
  codesInGroup,
  type MerchantCategory,
  MerchantCategoryGroup,
} from '../MerchantCategory.js';
import { AccountType, type Transaction } from '../Transaction.js';

/** Every 1% of income saved gives one point, up to this rate. */
const HIGHEST_REWARDED_RATE = 0.25;

export interface Savings {
  points: number;
  /** Share of income saved; negative when savings shrink, null without income. */
  metric: number | null;
  /** Null when savings earn no points. */
  driver: string | null;
}

export function savings(
  transactions: Transaction[],
  merchantCategories: MerchantCategory[],
): Savings {
  const incomeCodes = codesInGroup(merchantCategories, MerchantCategoryGroup.Income);
  const savingsCodes = codesInGroup(merchantCategories, MerchantCategoryGroup.Savings);
  const incomeCents = transactions
    .filter(({ merchantCategoryCode }) => incomeCodes.has(merchantCategoryCode))
    .reduce((total, { amountCents }) => total + amountCents, 0);
  if (incomeCents <= 0) {
    return { points: 0, metric: null, driver: null };
  }

  const savedCents = transactions
    .filter(({ merchantCategoryCode }) => savingsCodes.has(merchantCategoryCode))
    .reduce((total, transaction) => total + savedBy(transaction), 0);
  const rate = savedCents / incomeCents;
  const points = Math.round(Math.min(Math.max(rate, 0), HIGHEST_REWARDED_RATE) * 100);
  return {
    points,
    metric: rate,
    driver: points > 0 ? `Saved ${Math.round(rate * 100)}% of income` : null,
  };
}

/** Money leaving a checking account goes into savings; money leaving a savings account is used up. */
function savedBy({ accountType, amountCents }: Transaction): number {
  return accountType === AccountType.Savings ? amountCents : -amountCents;
}
