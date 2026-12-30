import type { MerchantCategory } from './MerchantCategory.js';
import type { Transaction } from './Transaction.js';

export type ScoreBand = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ReliabilityMetrics {
  incomeRegularity: number;
  incomeCoverageRatio: number;
  essentialPaymentsConsistency: number;
  goodMonths: number;
  negativeBalanceDays: number;
  lateFeeEvents: number;
}

export interface ReliabilityScore {
  index: number;
  band: ScoreBand;
  metrics: ReliabilityMetrics;
  drivers: string[];
}

export class ReliabilityScorer {
  /** Expects only the transactions inside the scoring window. */
  score(transactions: Transaction[], merchantCategories: MerchantCategory[]): ReliabilityScore {
    // TODO: hardcoded until the scoring calculators are added.
    return {
      index: 64,
      band: 'MEDIUM',
      metrics: {
        incomeRegularity: 0.83,
        incomeCoverageRatio: 1.41,
        essentialPaymentsConsistency: 0.89,
        goodMonths: 4,
        negativeBalanceDays: 54,
        lateFeeEvents: 1,
      },
      drivers: ['Income present in 5/6 months', 'Income covers essential expenses (1.41x)'],
    };
  }
}
