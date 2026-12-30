import type { FastifyInstance } from 'fastify';

export function registerSyncTransactionsRoute(app: FastifyInstance): void {
  app.post('/api/users/:userId/sync', async () => ({
    user_id: 'user_1001',
    synced_accounts: 2,
    new_transactions: 168,
    duplicate_transactions: 0,
    synced_from: '2025-09-01',
  }));
}
