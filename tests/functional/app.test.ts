import { expect } from 'vitest';
import { test } from './fixtures.js';

test('an unknown route returns 404 with an error and a message', async ({ app }) => {
  // when
  const response = await app.inject({ method: 'GET', url: '/unknown' });

  // then
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({
    error: 'Not Found',
    message: 'Route GET:/unknown not found',
  });
});
