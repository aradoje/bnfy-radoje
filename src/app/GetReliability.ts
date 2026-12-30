import type { MerchantCategoryRepository } from '../domain/MerchantCategoryRepository.js';
import type { ReliabilityScorer } from '../domain/ReliabilityScorer.js';
import { ScoringWindow } from '../domain/ScoringWindow.js';
import type { SyncedWindow } from '../domain/SyncedWindow.js';
import type { SyncRepository } from '../domain/SyncRepository.js';
import type { TransactionRepository } from '../domain/TransactionRepository.js';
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

export class GetReliabilityHandler {
  constructor(
    private readonly syncs: SyncRepository,
    private readonly transactions: TransactionRepository,
    private readonly merchantCategories: MerchantCategoryRepository,
    private readonly scorer: ReliabilityScorer,
  ) {}

  async handle(query: GetReliabilityQuery) {
    const userId = new UserId(query.userId);
    const scoringWindow = new ScoringWindow(query.asOf);

    const syncedWindow = await this.syncs.find(userId);
    this.failIfInvalidScoringWindow(scoringWindow, syncedWindow);

    const transactions = await this.transactions.find(
      userId,
      scoringWindow.from,
      scoringWindow.to,
    );
    const merchantCategories = await this.merchantCategories.findAll();
    const score = this.scorer.score(transactions, merchantCategories, scoringWindow);

    return {
      userId: userId.value,
      from: scoringWindow.to,
      currency: 'EUR',
      score,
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
