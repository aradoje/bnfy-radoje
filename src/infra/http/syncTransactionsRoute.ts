import type { FastifyInstance } from 'fastify';
import type { SyncTransactionsHandler } from '../../app/SyncTransactions.js';

export function registerSyncTransactionsRoute(
  app: FastifyInstance,
  handler: SyncTransactionsHandler,
): void {
  app.post<{ Params: { userId: string } }>('/api/users/:userId/sync', async (request) => {
    const result = await handler.handle({ userId: request.params.userId });

    return {
      user_id: result.userId,
      synced_accounts: result.syncedAccounts,
      new_transactions: result.newTransactions,
      duplicate_transactions: result.duplicateTransactions,
      synced_from: result.syncedFrom?.toISOString().slice(0, 10) ?? null,
    };
  });
}
