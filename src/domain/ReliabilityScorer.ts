import { incomeCoverage } from './calculators/IncomeCoverage.js';
import { incomeRegularity } from './calculators/IncomeRegularity.js';
import type { MerchantCategory } from './MerchantCategory.js';
import type { Transaction } from './Transaction.js';

export type ScoreBand = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ReliabilityMetrics {
  incomeRegularity: number;
  /** Null when there are no essential expenses. */
  incomeCoverageRatio: number | null;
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
    const regularity = incomeRegularity(transactions, merchantCategories);
    const coverage = incomeCoverage(transactions, merchantCategories);

    // TODO: everything except income regularity and coverage is hardcoded until its calculator is added.
    return {
      index: 64,
      band: 'MEDIUM',
      metrics: {
        incomeRegularity: regularity.metric,
        incomeCoverageRatio: coverage.metric,
        essentialPaymentsConsistency: 0.89,
        goodMonths: 4,
        negativeBalanceDays: 54,
        lateFeeEvents: 1,
      },
      drivers: [regularity.driver, coverage.driver],
    };
  }
}
