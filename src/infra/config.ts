import { z } from 'zod';
import type { AppConfig } from '../app.js';

const required = z.string({ error: 'is not set' }).min(1, 'is not set');

const envSchema = z.object({
  BANKING_API_BASE_URL: required,
  BANKING_API_KEY: required,
  BANKING_API_DATA_FROM: required,
  BANKING_API_RETRIES: z
    .string()
    .regex(/^\d+$/, 'must be a whole number from 0')
    .transform(Number)
    .default(2),
});

export function configFromEnv(env: NodeJS.ProcessEnv): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map(({ path, message }) => `${path.join('.')} ${message}`);
    throw new Error(`Invalid configuration: ${problems.join(', ')}`);
  }

  return {
    logger: true,
    dataFrom: result.data.BANKING_API_DATA_FROM,
    bankingApi: {
      baseUrl: result.data.BANKING_API_BASE_URL,
      apiKey: result.data.BANKING_API_KEY,
      retries: result.data.BANKING_API_RETRIES,
    },
  };
}
