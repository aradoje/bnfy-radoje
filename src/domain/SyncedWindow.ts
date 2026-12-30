export class SyncedWindow {
  constructor(
    readonly from: Date,
    readonly to: Date,
  ) {}

  /** Assumes the windows overlap or touch; a gap between them would count as synced. */
  widenedBy(other: SyncedWindow): SyncedWindow {
    return new SyncedWindow(
      other.from < this.from ? other.from : this.from,
      other.to > this.to ? other.to : this.to,
    );
  }
}
