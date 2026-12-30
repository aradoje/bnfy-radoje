import { expect, test } from 'vitest';
import { configFromEnv } from '../../src/infra/config.js';

const env = {
  BANKING_API_BASE_URL: 'http://bank.test',
  BANKING_API_KEY: 'secret',
  BANKING_API_DATA_FROM: '2025-09-01',
};

test.each([
  { value: undefined, expected: 2 },
  { value: '0', expected: 0 },
  { value: '5', expected: 5 },
])('BANKING_API_RETRIES $value means $expected retries', ({ value, expected }) => {
  // when
  const config = configFromEnv({ ...env, BANKING_API_RETRIES: value });

  // then
  expect(config.bankingApi.retries).toBe(expected);
});

test.each(['-1', '1.5', 'abc', ''])('BANKING_API_RETRIES "%s" is rejected', (value) => {
  // when
  const load = () => configFromEnv({ ...env, BANKING_API_RETRIES: value });

  // then
  expect(load).toThrow('BANKING_API_RETRIES must be a whole number from 0');
});

test('every missing variable is named', () => {
  // when
  const load = () => configFromEnv({ BANKING_API_DATA_FROM: '2025-09-01' });

  // then
  expect(load).toThrow('BANKING_API_BASE_URL is not set, BANKING_API_KEY is not set');
});
