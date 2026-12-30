import Fastify, { type FastifyInstance } from 'fastify';

export interface AppConfig {
  logger: boolean;
}

export function buildApp(config: AppConfig): FastifyInstance {
  return Fastify({ logger: config.logger });
}
