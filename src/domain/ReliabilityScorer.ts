import { essentialPayments } from './calculators/EssentialPayments.js';
import { highRiskSpending } from './calculators/HighRiskSpending.js';
import { incomeCoverage } from './calculators/IncomeCoverage.js';
import { incomeRegularity } from './calculators/IncomeRegularity.js';
import { lateFees } from './calculators/LateFees.js';
import { negativeBalanceDays } from './calculators/NegativeBalanceDays.js';
import { savings } from './calculators/Savings.js';
import type { MerchantCategory } from './MerchantCategory.js';
import type { ScoringWindow } from './ScoringWindow.js';
import type { Transaction } from './Transaction.js';

export type ScoreBand = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ReliabilityMetrics {
  incomeRegularity: number;
  /** Null when there are no essential expenses. */
  incomeCoverageRatio: number | null;
  /** Null when the bank's dictionary has no essential categories. */
  essentialPaymentsConsistency: number | null;
  /** Always null: the task doesn't define what a good month is. */
  goodMonths: number | null;
  negativeBalanceDays: number;
  lateFeeEvents: number;
  /** Not returned by the API. */
  highRiskSpendingShare: number;
  /** Not returned by the API. Null without income. */
  savingsRate: number | null;
}

export interface ReliabilityScore {
  index: number;
  band: ScoreBand;
  metrics: ReliabilityMetrics;
  drivers: string[];
}

export class ReliabilityScorer {
  /** Expects only the transactions inside the scoring window. */
  score(
    transactions: Transaction[],
    merchantCategories: MerchantCategory[],
    window: ScoringWindow,
  ): ReliabilityScore {
    //TODO this would be made with OC principle, calculators would be injected here as array and they would just add their own part to the result
    const regularity = incomeRegularity(transactions, merchantCategories);
    const coverage = incomeCoverage(transactions, merchantCategories);
    const essentials = essentialPayments(transactions, merchantCategories);
    const saved = savings(transactions, merchantCategories);
    const negativeDays = negativeBalanceDays(transactions, window);
    const fees = lateFees(transactions, merchantCategories);
    const highRisk = highRiskSpending(transactions, merchantCategories);

    // TODO: the index and the band are still hardcoded.
    return {
      index: 64,
      band: 'MEDIUM',
      metrics: {
        incomeRegularity: regularity.metric,
        incomeCoverageRatio: coverage.metric,
        essentialPaymentsConsistency: essentials.metric,
        goodMonths: null,
        negativeBalanceDays: negativeDays.metric,
        lateFeeEvents: fees.metric,
        highRiskSpendingShare: highRisk.metric,
        savingsRate: saved.metric,
      },
      drivers: [
        regularity.driver,
        coverage.driver,
        essentials.driver,
        saved.driver,
        negativeDays.driver,
        fees.driver,
        highRisk.driver,
      ].filter((driver) => driver !== null),
    };
  }
}
