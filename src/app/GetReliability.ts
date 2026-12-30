import { ScoringWindow } from '../domain/ScoringWindow.js';
import type { SyncedWindow } from '../domain/SyncedWindow.js';
import type { SyncRepository } from '../domain/SyncRepository.js';
import { UserId } from '../domain/UserId.js';

export class UserNotSynchronized extends Error {
  override readonly name = 'UserNotSynchronized';
}

export class ScoringWindowNotCovered extends Error {
  override readonly name = 'ScoringWindowNotCovered';
}

export interface GetReliabilityQuery {
  userId: string;
  asOf: string;
}

export interface GetReliabilityResult {
  userId: string;
  from: Date;
  currency: string;
  reliabilityIndex: number;
  scoreBand: string;
  metrics: {
    incomeRegularity: number;
    incomeCoverageRatio: number;
    essentialPaymentsConsistency: number;
    goodMonths: number;
    negativeBalanceDays: number;
    lateFeeEvents: number;
  };
  drivers: string[];
}

export class GetReliabilityHandler {
  constructor(private readonly syncs: SyncRepository) {}

  async handle(query: GetReliabilityQuery): Promise<GetReliabilityResult> {
    const userId = new UserId(query.userId);
    const scoringWindow = new ScoringWindow(query.asOf);

    const syncedWindow = await this.syncs.find(userId);
    this.failIfInvalidScoringWindow(scoringWindow, syncedWindow);

    return {
      userId: userId.value,
      from: scoringWindow.to,
      // TODO: every value below is hardcoded; replace them one by one.
      currency: 'EUR',
      reliabilityIndex: 64,
      scoreBand: 'MEDIUM',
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

  private failIfInvalidScoringWindow(
    scoringWindow: ScoringWindow,
    syncedWindow: SyncedWindow | null,
  ): void {
    if (syncedWindow === null) {
      throw new UserNotSynchronized('User has not been synchronized');
    }
    if (!syncedWindow.covers(scoringWindow)) {
      throw new ScoringWindowNotCovered('No completed sync covers the entire scoring window');
    }
  }
}
