import type { ScoringWindow } from './ScoringWindow.js';

export class SyncedWindow {
  constructor(
    readonly from: Date,
    readonly to: Date,
  ) {}

  covers(scoringWindow: ScoringWindow): boolean {
    return this.from <= scoringWindow.from && this.to >= scoringWindow.to;
  }

  /** Assumes the windows overlap or touch; a gap between them would count as synced. */
  widenedBy(other: SyncedWindow): SyncedWindow {
    return new SyncedWindow(
      other.from < this.from ? other.from : this.from,
      other.to > this.to ? other.to : this.to,
    );
  }
}
