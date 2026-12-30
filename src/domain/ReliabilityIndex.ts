export type ScoreBand = 'LOW' | 'MEDIUM' | 'HIGH';

export class ReliabilityIndex {
  readonly value: number;
  readonly band: ScoreBand;

  /** Penalties are negative points. */
  constructor(points: {
    incomeRegularity: number;
    incomeCoverage: number;
    essentialPayments: number;
    savings: number;
    negativeBalanceDays: number;
    lateFees: number;
    highRiskSpending: number;
  }) {
    const total = Object.values(points).reduce((sum, part) => sum + part, 0);
    this.value = Math.min(Math.max(total, 0), 100);
    this.band = bandFor(this.value);
  }
}

function bandFor(index: number): ScoreBand {
  if (index >= 75) return 'HIGH';
  if (index >= 50) return 'MEDIUM';
  return 'LOW';
}
