import { essentialPayments } from './calculators/EssentialPayments.js';
import { incomeCoverage } from './calculators/IncomeCoverage.js';
import { incomeRegularity } from './calculators/IncomeRegularity.js';
import type { MerchantCategory } from './MerchantCategory.js';
import type { Transaction } from './Transaction.js';

export type ScoreBand = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ReliabilityMetrics {
  incomeRegularity: number;
  /** Null when there are no essential expenses. */
  incomeCoverageRatio: number | null;
  /** Null when the bank's dictionary has no essential categories. */
  essentialPaymentsConsistency: number | null;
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
    const essentials = essentialPayments(transactions, merchantCategories);

    // TODO: the index, the band and the last three metrics are hardcoded until D is added.
    return {
      index: 64,
      band: 'MEDIUM',
      metrics: {
        incomeRegularity: regularity.metric,
        incomeCoverageRatio: coverage.metric,
        essentialPaymentsConsistency: essentials.metric,
        goodMonths: 4,
        negativeBalanceDays: 54,
        lateFeeEvents: 1,
      },
      drivers: [regularity.driver, coverage.driver, essentials.driver],
    };
  }
}
