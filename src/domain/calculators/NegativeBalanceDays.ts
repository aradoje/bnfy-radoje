import type { ScoringWindow } from '../ScoringWindow.js';
import type { Transaction } from '../Transaction.js';

const LARGEST_PENALTY = 10;
const DAYS_WITH_LARGEST_PENALTY = 90;

export interface NegativeBalanceDays {
  /** Zero or negative. */
  points: number;
  metric: number;
  /** Null when there are too few negative days to cost points. */
  driver: string | null;
}

export function negativeBalanceDays(
  transactions: Transaction[],
  window: ScoringWindow,
): NegativeBalanceDays {
  const days = countNegativeDays(transactions, window);
  const penalty = Math.round(Math.min(days / DAYS_WITH_LARGEST_PENALTY, 1) * LARGEST_PENALTY);
  if (penalty === 0) {
    return { points: 0, metric: days, driver: null };
  }

  return {
    points: -penalty,
    metric: days,
    driver: `Estimated negative balance on ${days} days`,
  };
}

/**
 * An estimate: the bank's balance has no date, so the opening balance is unknown and
 * all accounts together start the window at 0.
 */
function countNegativeDays(transactions: Transaction[], window: ScoringWindow): number {
  const changes = changeByDay(transactions);
  let balanceCents = 0;
  let negativeDays = 0;
  for (const day = new Date(window.from); day <= window.to; day.setUTCDate(day.getUTCDate() + 1)) {
    balanceCents += changes.get(day.getTime()) ?? 0;
    if (balanceCents < 0) {
      negativeDays++;
    }
  }
  return negativeDays;
}

function changeByDay(transactions: Transaction[]): Map<number, number> {
  const changes = new Map<number, number>();
  for (const { date, amountCents } of transactions) {
    changes.set(date.getTime(), (changes.get(date.getTime()) ?? 0) + amountCents);
  }
  return changes;
}
