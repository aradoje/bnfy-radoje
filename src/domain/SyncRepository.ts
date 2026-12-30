import type { SyncedWindow } from './SyncedWindow.js';
import type { UserId } from './UserId.js';

export interface SyncRepository {
  save(userId: UserId, window: SyncedWindow): Promise<void>;

  /** Returns null when the user was never synchronized. */
  find(userId: UserId): Promise<SyncedWindow | null>;
}
