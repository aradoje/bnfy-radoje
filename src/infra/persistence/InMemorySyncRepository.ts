import type { SyncedWindow } from '../../domain/SyncedWindow.js';
import type { SyncRepository } from '../../domain/SyncRepository.js';
import type { UserId } from '../../domain/UserId.js';

export class InMemorySyncRepository implements SyncRepository {
  private readonly byUser = new Map<string, SyncedWindow>();

  async save(userId: UserId, window: SyncedWindow): Promise<void> {
    this.byUser.set(userId.value, window);
  }

  async find(userId: UserId): Promise<SyncedWindow | null> {
    return this.byUser.get(userId.value) ?? null;
  }
}
