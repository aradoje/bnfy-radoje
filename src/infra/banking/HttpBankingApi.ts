import { z } from 'zod';
import { type BankingApi, BankingApiUnavailable, UserNotFound } from '../../domain/BankingApi.js';
import type { Transaction } from '../../domain/Transaction.js';
import type { UserId } from '../../domain/UserId.js';

export interface BankingApiConfig {
  baseUrl: string;
  apiKey: string;
  /** First day to fetch, YYYY-MM-DD. */
  dataFrom: string;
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
    private readonly timeoutMs = 5000,
  ) {
    // The bank answers an invalid date with an empty list instead of an error.
    if (!z.iso.date().safeParse(config.dataFrom).success) {
      throw new Error(`Banking API start date must be YYYY-MM-DD, got "${config.dataFrom}"`);
    }
  }

  async fetchTransactions(userId: UserId): Promise<Transaction[]> {
    const transactions: Transaction[] = [];
    for (const accountId of await this.fetchAccountIds(userId)) {
      transactions.push(...(await this.fetchAccountTransactions(accountId)));
    }
    return transactions;
  }

  private async fetchAccountIds(userId: UserId): Promise<string[]> {
    const response = await this.get(`/users/${encodeURIComponent(userId.value)}/accounts`);
    if (response.status === 404) {
      throw new UserNotFound(`User ${userId.value} not found`);
    }
    const { accounts } = await this.read(response, accountsSchema);
    return accounts.map(({ id }) => id);
  }

  private async fetchAccountTransactions(accountId: string): Promise<Transaction[]> {
    const transactions: Transaction[] = [];
    const query = new URLSearchParams({
      from: this.config.dataFrom,
      to: new Date().toISOString().slice(0, 10),
    });

    let cursor: string | null;
    do {
      const response = await this.get(
        `/accounts/${encodeURIComponent(accountId)}/transactions?${query}`,
      );
      const page = await this.read(response, transactionsPageSchema);
      transactions.push(...page.transactions);
      cursor = page.next_cursor;
      if (cursor !== null) {
        query.set('cursor', cursor);
      }
    } while (cursor !== null);

    return transactions;
  }

  private async get(path: string): Promise<Response> {
    try {
      return await this.httpClient(`${this.config.baseUrl.replace(/\/+$/, '')}${path}`, {
        headers: { authorization: `Bearer ${this.config.apiKey}` },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new BankingApiUnavailable('Banking API request failed', { cause: error });
    }
  }

  private async read<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
    if (!response.ok) {
      throw new BankingApiUnavailable(`Banking API responded with ${response.status}`);
    }
    try {
      return schema.parse(await response.json());
    } catch (error) {
      throw new BankingApiUnavailable('Banking API response could not be read', { cause: error });
    }
  }
}
