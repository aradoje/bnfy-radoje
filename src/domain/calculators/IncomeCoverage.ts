import {
  codesInGroup,
  type MerchantCategory,
  MerchantCategoryGroup,
} from '../MerchantCategory.js';
import type { Transaction } from '../Transaction.js';

const MAX_POINTS = 25;
const POINTS_AT_1X = 15;

export interface IncomeCoverage {
  points: number;
  /** Null when there are no essential expenses to compare the income with. */
  metric: number | null;
  driver: string;
}

export function incomeCoverage(
  transactions: Transaction[],
  merchantCategories: MerchantCategory[],
): IncomeCoverage {
  const incomeCents = totalCents(
    transactions,
    codesInGroup(merchantCategories, MerchantCategoryGroup.Income),
  );
  const essentialCents = -totalCents(
    transactions,
    codesInGroup(merchantCategories, MerchantCategoryGroup.Essential),
  );

  if (essentialCents <= 0) {
    return coverageWithoutEssentials(incomeCents);
  }

  const ratio = incomeCents / essentialCents;
  const verdict = ratio >= 1 ? 'covers' : 'does not cover';
  return {
    points: Math.round(pointsFor(ratio)),
    metric: ratio,
    driver: `Income ${verdict} essential expenses (${ratio.toFixed(2)}x)`,
  };
}

function coverageWithoutEssentials(incomeCents: number): IncomeCoverage {
  if (incomeCents <= 0) {
    return { points: 0, metric: null, driver: 'No income and no essential expenses found' };
  }
  // The essentials may be paid in cash or from another bank, so assume they are just covered.
  return {
    points: POINTS_AT_1X,
    metric: null,
    driver: 'Income present, but no essential expenses found to compare it with',
  };
}

/** Covering the essentials earns the most; each further 1x earns less, up to 3x. */
function pointsFor(ratio: number): number {
  if (ratio <= 1) return POINTS_AT_1X * ratio;
  if (ratio <= 2) return POINTS_AT_1X + 7 * (ratio - 1);
  return Math.min(22 + 3 * (ratio - 2), MAX_POINTS);
}

function totalCents(transactions: Transaction[], codes: Set<string>): number {
  return transactions
    .filter(({ merchantCategoryCode }) => codes.has(merchantCategoryCode))
    .reduce((total, { amountCents }) => total + amountCents, 0);
}
