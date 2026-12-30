import { setTimeout as wait } from 'node:timers/promises';
import { z } from 'zod';
import { type BankingApi, BankingApiUnavailable, UserNotFound } from '../../domain/BankingApi.js';
import type { Transaction } from '../../domain/Transaction.js';
import type { UserId } from '../../domain/UserId.js';

export interface BankingApiConfig {
  baseUrl: string;
  apiKey: string;
  /** How many times a failed request is repeated; 0 turns retries off. */
  retries: number;
}

interface BankResponse {
  status: number;
  body: string;
}

const accountsSchema = z.object({
  accounts: z.array(z.object({ id: z.string() })),
});

const transactionSchema = z
  .object({
    id: z.string(),
    account_id: z.string(),
    amount: z.number(),
    currency: z.string(),
    date: z.iso.date(),
    description: z.string(),
    merchant_category_code: z.string(),
    merchant_name: z.string(),
    type: z.enum(['debit', 'credit']),
  })
  .transform(
    (raw): Transaction => ({
      id: raw.id,
      accountId: raw.account_id,
      amountCents: Math.round(raw.amount * 100),
      currency: raw.currency,
      date: new Date(raw.date),
      description: raw.description,
      merchantCategoryCode: raw.merchant_category_code,
      merchantName: raw.merchant_name,
      type: raw.type,
    }),
  );

const transactionsPageSchema = z.object({
  transactions: z.array(transactionSchema),
  next_cursor: z.string().nullable(),
});

export class HttpBankingApi implements BankingApi {
  constructor(
    private readonly config: BankingApiConfig,
    private readonly httpClient: typeof fetch = fetch,
    private readonly timing = { timeoutMs: 5000, retryDelayMs: 200 },
  ) {}

  async fetchTransactions(userId: UserId, from: Date, to: Date): Promise<Transaction[]> {
    const transactions: Transaction[] = [];
    for (const accountId of await this.fetchAccountIds(userId)) {
      transactions.push(...(await this.fetchAccountTransactions(accountId, from, to)));
    }
    return transactions;
  }

  private async fetchAccountIds(userId: UserId): Promise<string[]> {
    const response = await this.get(`/users/${encodeURIComponent(userId.value)}/accounts`);
    if (response.status === 404) {
      throw new UserNotFound(`User ${userId.value} not found`);
    }
    const { accounts } = this.read(response, accountsSchema);
    return accounts.map(({ id }) => id);
  }

  private async fetchAccountTransactions(
    accountId: string,
    from: Date,
    to: Date,
  ): Promise<Transaction[]> {
    const transactions: Transaction[] = [];
    const query = new URLSearchParams({
      from: from.toISOString().slice(0, 10),
      to: to.toISOString().slice(0, 10),
    });

    let cursor: string | null;
    do {
      const response = await this.get(
        `/accounts/${encodeURIComponent(accountId)}/transactions?${query}`,
      );
      const page = this.read(response, transactionsPageSchema);
      transactions.push(...page.transactions);
      cursor = page.next_cursor;
      if (cursor !== null) {
        query.set('cursor', cursor);
      }
    } while (cursor !== null);

    return transactions;
  }

  private async get(path: string): Promise<BankResponse> {
    for (let retry = 0; ; retry++) {
      const canRetry = retry < this.config.retries;
      try {
        const response = await this.request(path);
        if (!canRetry || !isTemporaryFailure(response.status)) {
          return response;
        }
      } catch (error) {
        if (!canRetry) {
          throw new BankingApiUnavailable('Banking API request failed', { cause: error });
        }
      }
      await wait(this.timing.retryDelayMs * 2 ** retry);
    }
  }

  private async request(path: string): Promise<BankResponse> {
    const response = await this.httpClient(`${this.config.baseUrl.replace(/\/+$/, '')}${path}`, {
      headers: { authorization: `Bearer ${this.config.apiKey}` },
      signal: AbortSignal.timeout(this.timing.timeoutMs),
    });
    return { status: response.status, body: await response.text() };
  }

  private read<T>(response: BankResponse, schema: z.ZodType<T>): T {
    if (response.status < 200 || response.status > 299) {
      throw new BankingApiUnavailable(`Banking API responded with ${response.status}`);
    }
    try {
      return schema.parse(JSON.parse(response.body));
    } catch (error) {
      throw new BankingApiUnavailable('Banking API response could not be read', { cause: error });
    }
  }
}

function isTemporaryFailure(status: number): boolean {
  return status === 429 || status >= 500;
}
