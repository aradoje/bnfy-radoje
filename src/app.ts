import Fastify, { type FastifyInstance } from 'fastify';
import { registerSyncTransactionsRoute } from './infra/http/syncTransactionsRoute.js';

export interface AppConfig {
  logger: boolean;
}

export function buildApp(config: AppConfig): FastifyInstance {
  const app = Fastify({ logger: config.logger });
  registerSyncTransactionsRoute(app);
  return app;
}
