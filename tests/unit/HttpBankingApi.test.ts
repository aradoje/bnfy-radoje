import { expect, test } from 'vitest';
import { BankingApiUnavailable, UserNotFound } from '../../src/domain/BankingApi.js';
import { UserId } from '../../src/domain/UserId.js';
import { HttpBankingApi } from '../../src/infra/banking/HttpBankingApi.js';
import { aBankTransaction, FakeBankHttp } from '../bankHttp.js';
import { aTransaction } from '../transactions.js';

const config = { baseUrl: 'http://bank.test/', apiKey: 'secret', retries: 2 };
const timing = { timeoutMs: 20, retryDelayMs: 1 };
const user = new UserId('user_1001');
const from = new Date('2025-09-01');
const to = new Date('2025-09-30');

test('fetches every page of every account and maps the transactions', async () => {
  // given
  const bank = new FakeBankHttp();
  bank.hasAccount(
    'acc_1',
    aBankTransaction({ id: 'txn_1' }),
    aBankTransaction({ id: 'txn_2', amount: 2500, type: 'credit' }),
    aBankTransaction({ id: 'txn_3', date: '2025-09-01' }),
  );
  bank.hasSavingsAccount('acc_2', aBankTransaction({ id: 'txn_4', account_id: 'acc_2' }));

  // when
  const transactions = await new HttpBankingApi(config, bank.fetch).fetchTransactions(
    user,
    from,
    to,
  );

  // then
  expect(transactions).toEqual([
    aTransaction({ id: 'txn_1' }),
    aTransaction({ id: 'txn_2', amountCents: 250000 }),
    aTransaction({ id: 'txn_3', date: new Date('2025-09-01') }),
    aTransaction({ id: 'txn_4', accountId: 'acc_2', accountType: 'savings' }),
  ]);
  expect([...bank.authorizations]).toEqual(['Bearer secret']);
  expect([...bank.fromDates]).toEqual(['2025-09-01']);
});

test('fetches the merchant categories with their groups', async () => {
  // given
  const api = new HttpBankingApi(config, new FakeBankHttp().fetch);

  // when
  const categories = await api.fetchMerchantCategories();

  // then
  expect(categories).toEqual([
    { code: '5411', group: 'essential' },
    { code: '5812', group: 'discretionary' },
  ]);
});

test('a user the bank does not know is reported as not found', async () => {
  // given
  const api = new HttpBankingApi(config, new FakeBankHttp().fetch);

  // when
  const result = api.fetchTransactions(new UserId('nobody'), from, to);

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
  const api = new HttpBankingApi(config, httpClient, timing);

  // when
  const result = api.fetchTransactions(user, from, to);

  // then
  await expect(result).rejects.toThrow(BankingApiUnavailable);
});

test('a page that fails once is fetched again and nothing is lost', async () => {
  // given
  const bank = new FakeBankHttp();
  bank.hasAccount(
    'acc_1',
    aBankTransaction({ id: 'txn_1' }),
    aBankTransaction({ id: 'txn_2' }),
    aBankTransaction({ id: 'txn_3' }),
  );
  const secondPage = 3;
  let requests = 0;
  const failsOnSecondPage: typeof fetch = async (input, init) => {
    requests++;
    return requests === secondPage ? new Response('', { status: 503 }) : bank.fetch(input, init);
  };

  // when
  const transactions = await new HttpBankingApi(config, failsOnSecondPage, timing).fetchTransactions(
    user,
    from,
    to,
  );

  // then
  expect(transactions.map(({ id }) => id)).toEqual(['txn_1', 'txn_2', 'txn_3']);
});

test.each([
  { status: 500, retries: 2, expectedRequests: 3 },
  { status: 429, retries: 1, expectedRequests: 2 },
  { status: 500, retries: 0, expectedRequests: 1 },
  { status: 401, retries: 2, expectedRequests: 1 },
])(
  'status $status with $retries retries allowed is requested $expectedRequests times',
  async ({ status, retries, expectedRequests }) => {
    // given
    let requests = 0;
    const failing: typeof fetch = async () => {
      requests++;
      return new Response('', { status });
    };
    const api = new HttpBankingApi({ ...config, retries }, failing, timing);

    // when
    const result = api.fetchTransactions(user, from, to);

    // then
    await expect(result).rejects.toThrow(BankingApiUnavailable);
    expect(requests).toBe(expectedRequests);
  },
);
