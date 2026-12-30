import { setTimeout as wait } from 'node:timers/promises';
import { z } from 'zod';
import { type BankingApi, BankingApiUnavailable, UserNotFound } from '../../domain/BankingApi.js';
import { type MerchantCategory, MerchantCategoryGroup } from '../../domain/MerchantCategory.js';
import { AccountType, type Transaction } from '../../domain/Transaction.js';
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

const accountSchema = z.object({
  id: z.string(),
  type: z.enum(AccountType),
});

type Account = z.infer<typeof accountSchema>;

const accountsSchema = z.object({
  accounts: z.array(accountSchema),
});

// Currency is ignored: the task supports EUR only, so no other currency is expected.
const transactionSchema = z
  .object({
    id: z.string(),
    account_id: z.string(),
    amount: z.number(),
    date: z.iso.date(),
    merchant_category_code: z.string(),
  })
  .transform(
    (raw): Omit<Transaction, 'accountType'> => ({
      id: raw.id,
      accountId: raw.account_id,
      amountCents: Math.round(raw.amount * 100),
      date: new Date(raw.date),
      merchantCategoryCode: raw.merchant_category_code,
    }),
  );

const transactionsPageSchema = z.object({
  transactions: z.array(transactionSchema),
  next_cursor: z.string().nullable(),
});

const merchantCategoriesSchema = z.object({
  categories: z.array(
    z.object({
      code: z.string(),
      group: z.enum(MerchantCategoryGroup),
    }),
  ),
});

export class HttpBankingApi implements BankingApi {
  constructor(
    private readonly config: BankingApiConfig,
    private readonly httpClient: typeof fetch = fetch,
    private readonly timing = { timeoutMs: 5000, retryDelayMs: 200 },
  ) {}

  async fetchTransactions(userId: UserId, from: Date, to: Date): Promise<Transaction[]> {
    const transactions: Transaction[] = [];
    for (const account of await this.fetchAccounts(userId)) {
      transactions.push(...(await this.fetchAccountTransactions(account, from, to)));
    }
    return transactions;
  }

  async fetchMerchantCategories(): Promise<MerchantCategory[]> {
    const response = await this.get('/dictionaries/merchant-categories');
    return this.read(response, merchantCategoriesSchema).categories;
  }

  private async fetchAccounts(userId: UserId): Promise<Account[]> {
    const response = await this.get(`/users/${encodeURIComponent(userId.value)}/accounts`);
    if (response.status === 404) {
      throw new UserNotFound(`User ${userId.value} not found`);
    }
    return this.read(response, accountsSchema).accounts;
  }

  private async fetchAccountTransactions(
    account: Account,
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
        `/accounts/${encodeURIComponent(account.id)}/transactions?${query}`,
      );
      const page = this.read(response, transactionsPageSchema);
      transactions.push(
        ...page.transactions.map((transaction) => ({ ...transaction, accountType: account.type })),
      );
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
