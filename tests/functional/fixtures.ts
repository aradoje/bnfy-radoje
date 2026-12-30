import type { FastifyInstance } from 'fastify';
import { test as base } from 'vitest';
import { buildApp } from '../../src/app.js';

export const test = base.extend<{ app: FastifyInstance }>({
  app: async ({}, use) => {
    const app = buildApp({ logger: false });
    await use(app);
    await app.close();
  },
});
