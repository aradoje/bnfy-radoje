import { buildApp } from './app.js';

const app = buildApp({
  logger: true,
  bankingApi: {
    baseUrl: requiredEnv('BANKING_API_BASE_URL'),
    apiKey: requiredEnv('BANKING_API_KEY'),
    dataFrom: requiredEnv('BANKING_API_DATA_FROM'),
  },
});

try {
  await app.listen({ port: Number(process.env.PORT ?? 3000) });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
}
