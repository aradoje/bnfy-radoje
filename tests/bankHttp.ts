const PAGE_SIZE = 2;

/** Stands in for `fetch` and answers like the real bank, with small pages. */
export class FakeBankHttp {
  readonly authorizations = new Set<string | null>();
  readonly fromDates = new Set<string | null>();
  private readonly accounts = new Map<string, { type: string; transactions: object[] }>();

  hasAccount(accountId: string, ...transactions: object[]): void {
    this.accounts.set(accountId, { type: 'checking', transactions });
  }

  hasSavingsAccount(accountId: string, ...transactions: object[]): void {
    this.accounts.set(accountId, { type: 'savings', transactions });
  }

  readonly fetch: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    this.authorizations.add(request.headers.get('authorization'));

    if (url.pathname === '/dictionaries/merchant-categories') {
      return Response.json({
        categories: [
          { code: '5411', name: 'Grocery Stores', group: 'essential' },
          { code: '5812', name: 'Restaurants', group: 'discretionary' },
        ],
      });
    }
    if (url.pathname === '/users/user_1001/accounts') {
      return Response.json({
        accounts: [...this.accounts].map(([id, { type }]) => ({ id, type })),
      });
    }

    const accountId = /^\/accounts\/([^/]+)\/transactions$/.exec(url.pathname)?.[1];
    const transactions = this.accounts.get(accountId ?? '')?.transactions;
    if (!transactions) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }
    if (!url.searchParams.has('from') || !url.searchParams.has('to')) {
      return Response.json({ error: 'Missing from or to' }, { status: 400 });
    }
    this.fromDates.add(url.searchParams.get('from'));
    const start = Number(url.searchParams.get('cursor') ?? 0);
    const end = start + PAGE_SIZE;
    return Response.json({
      transactions: transactions.slice(start, end),
      next_cursor: end < transactions.length ? String(end) : null,
    });
  };
}

export function aBankTransaction(overrides: object = {}): object {
  return {
    id: 'txn_1',
    account_id: 'acc_1',
    amount: -33.59,
    currency: 'EUR',
    date: '2025-09-20',
    description: 'RESTAURANT SUSHI BAR',
    merchant_category_code: '5812',
    merchant_name: 'Sushi Bar',
    type: 'debit',
    ...overrides,
  };
}
