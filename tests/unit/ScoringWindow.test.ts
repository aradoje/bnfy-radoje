import { expect, test } from 'vitest';
import { ScoringWindow } from '../../src/domain/ScoringWindow.js';

test.for([
  { asOf: '2026-02-20', from: '2025-09-01' },
  { asOf: '2026-02-01', from: '2025-09-01' },
  { asOf: '2026-08-31', from: '2026-03-01' },
])('the window for $asOf starts on $from', ({ asOf, from }) => {
  // when
  const window = new ScoringWindow(asOf);

  // then
  expect(window.from).toEqual(new Date(from));
  expect(window.to).toEqual(new Date(asOf));
});
