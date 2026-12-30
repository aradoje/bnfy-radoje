import { expect, test } from 'vitest';
import { UserId } from '../../src/domain/UserId.js';
import { InMemoryTransactionRepository } from '../../src/infra/persistence/InMemoryTransactionRepository.js';
import { aTransaction } from '../transactions.js';

test("finds only the user's transactions within the range, both ends included", async () => {
  // given
  const repository = new InMemoryTransactionRepository();
  const user = new UserId('user_1');
  const from = new Date('2025-09-10');
  const to = new Date('2025-09-20');
  await repository.save(user, [
    aTransaction({ id: 'before', date: new Date('2025-09-09') }),
    aTransaction({ id: 'first', date: from }),
    aTransaction({ id: 'last', date: to }),
    aTransaction({ id: 'after', date: new Date('2025-09-21') }),
  ]);
  await repository.save(new UserId('user_2'), [aTransaction({ id: 'other user', date: from })]);

  // when
  const found = await repository.find(user, from, to);

  // then
  expect(found.map(({ id }) => id)).toEqual(['first', 'last']);
});
