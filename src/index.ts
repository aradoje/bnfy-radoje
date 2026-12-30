import { buildApp } from './app.js';
import { configFromEnv } from './infra/config.js';

const app = buildApp(configFromEnv(process.env));

try {
  await app.listen({ port: Number(process.env.PORT ?? 3000) });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
