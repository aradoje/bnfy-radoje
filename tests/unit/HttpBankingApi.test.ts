import { expect, test } from 'vitest';
import { BankingApiUnavailable, UserNotFound } from '../../src/domain/BankingApi.js';
import { UserId } from '../../src/domain/UserId.js';
import { HttpBankingApi } from '../../src/infra/banking/HttpBankingApi.js';
import { aBankTransaction, FakeBankHttp } from '../bankHttp.js';
import { aTransaction } from '../transactions.js';

const config = { baseUrl: 'http://bank.test/', apiKey: 'secret', dataFrom: '2025-09-01' };
const user = new UserId('user_1001');

test('fetches every page of every account and maps the transactions', async () => {
  // given
  const bank = new FakeBankHttp();
  bank.hasAccount(
    'acc_1',
    aBankTransaction({ id: 'txn_1' }),
    aBankTransaction({ id: 'txn_2', amount: 2500, type: 'credit' }),
    aBankTransaction({ id: 'txn_3', date: '2025-09-01' }),
  );
  bank.hasAccount('acc_2', aBankTransaction({ id: 'txn_4', account_id: 'acc_2' }));

  // when
  const transactions = await new HttpBankingApi(config, bank.fetch).fetchTransactions(user);

  // then
  expect(transactions).toEqual([
    aTransaction({ id: 'txn_1' }),
    aTransaction({ id: 'txn_2', amountCents: 250000, type: 'credit' }),
    aTransaction({ id: 'txn_3', date: new Date('2025-09-01') }),
    aTransaction({ id: 'txn_4', accountId: 'acc_2' }),
  ]);
  expect([...bank.authorizations]).toEqual(['Bearer secret']);
  expect([...bank.fromDates]).toEqual(['2025-09-01']);
});

test('an invalid start date is rejected before any request', () => {
  // when
  const create = () => new HttpBankingApi({ ...config, dataFrom: '2025-9-1' });

  // then
  expect(create).toThrow('Banking API start date must be YYYY-MM-DD, got "2025-9-1"');
});

test('a user the bank does not know is reported as not found', async () => {
  // given
  const api = new HttpBankingApi(config, new FakeBankHttp().fetch);

  // when
  const result = api.fetchTransactions(new UserId('nobody'));

  // then
  await expect(result).rejects.toThrow(UserNotFound);
});

test.each<[string, typeof fetch]>([
  ['an error status', async () => Response.json({ error: 'Oops' }, { status: 500 })],
  ['an unexpected shape', async () => Response.json({ accounts: 'none' })],
  ['a body that is not JSON', async () => new Response('<html>')],
  [
    'no answer before the timeout',
    (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
  ],
])('%s from the bank means it is unavailable', async (_case, httpClient) => {
  // given
  const api = new HttpBankingApi(config, httpClient, 20);

  // when
  const result = api.fetchTransactions(user);

  // then
  await expect(result).rejects.toThrow(BankingApiUnavailable);
});
