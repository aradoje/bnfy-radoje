import { essentialPayments } from './calculators/EssentialPayments.js';
import { highRiskSpending } from './calculators/HighRiskSpending.js';
import { incomeCoverage } from './calculators/IncomeCoverage.js';
import { incomeRegularity } from './calculators/IncomeRegularity.js';
import { lateFees } from './calculators/LateFees.js';
import { negativeBalanceDays } from './calculators/NegativeBalanceDays.js';
import { savings } from './calculators/Savings.js';
import type { MerchantCategory } from './MerchantCategory.js';
import { ReliabilityIndex } from './ReliabilityIndex.js';
import type { ScoringWindow } from './ScoringWindow.js';
import type { Transaction } from './Transaction.js';

export class ReliabilityScorer {
  /** Expects only the transactions inside the scoring window. */
  score(
    transactions: Transaction[],
    merchantCategories: MerchantCategory[],
    window: ScoringWindow,
  ) {
    //TODO this would be made with OC principle, calculators would be injected here as array and they would just add their own part to the result
    const regularity = incomeRegularity(transactions, merchantCategories);
    const coverage = incomeCoverage(transactions, merchantCategories);
    const essentials = essentialPayments(transactions, merchantCategories);
    const saved = savings(transactions, merchantCategories);
    const negativeDays = negativeBalanceDays(transactions, window);
    const fees = lateFees(transactions, merchantCategories);
    const highRisk = highRiskSpending(transactions, merchantCategories);

    const index = new ReliabilityIndex({
      incomeRegularity: regularity.points,
      incomeCoverage: coverage.points,
      essentialPayments: essentials.points,
      savings: saved.points,
      negativeBalanceDays: negativeDays.points,
      lateFees: fees.points,
      highRiskSpending: highRisk.points,
    });

    // TODO: ideally this would be a domain object, did not have time to refactor
    return {
      index: index.value,
      band: index.band,
      metrics: {
        incomeRegularity: regularity.metric,
        incomeCoverageRatio: coverage.metric,
        essentialPaymentsConsistency: essentials.metric,
        // The task doesn't define what a good month is.
        goodMonths: null,
        negativeBalanceDays: negativeDays.metric,
        lateFeeEvents: fees.metric,
        // The API doesn't return the last two.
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
