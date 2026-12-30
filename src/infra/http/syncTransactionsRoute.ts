import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { SyncTransactionsHandler } from '../../app/SyncTransactions.js';

export function registerSyncTransactionsRoute(
  app: FastifyInstance,
  handler: SyncTransactionsHandler,
  dataFrom: string,
): void {
  // The bank answers an invalid date with an empty list instead of an error.
  if (!z.iso.date().safeParse(dataFrom).success) {
    throw new Error(`Sync start date must be YYYY-MM-DD, got "${dataFrom}"`);
  }

  app.post<{ Params: { userId: string } }>('/api/users/:userId/sync', async (request) => {
    const result = await handler.handle({ userId: request.params.userId, from: dataFrom });

    return {
      user_id: result.userId,
      synced_accounts: result.syncedAccounts,
      new_transactions: result.newTransactions,
      duplicate_transactions: result.duplicateTransactions,
      synced_from: result.syncedFrom?.toISOString().slice(0, 10) ?? null,
    };
  });
}
