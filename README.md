# bnfy-radoje

## How to run

```
npm install
cp .env.example .env
npm run dev
```

`.env` holds `BANKING_API_BASE_URL`, `BANKING_API_KEY` and `BANKING_API_DATA_FROM` (first day to fetch, `YYYY-MM-DD`); the server does not start without them. The mock bank accepts any non-empty key.

`BANKING_API_RETRIES` is optional: how many times a failed bank request is repeated (default 2, 0 turns it off). Timeouts, connection errors, 429 and 5xx are retried.

The server listens on port 3000; set `PORT` to change it.

- `npm test` runs the tests
- `npm run typecheck` checks `src/` and `tests/`
- `npm run build`, then `npm start`, runs the compiled version

## Endpoints

| Method | Path | Description | Status codes |
| --- | --- | --- | --- |
| POST | `/api/users/{userId}/sync` | Fetches the user's transactions, stores them and returns a sync summary. | 200, 400 (blank user id), 404 (unknown user), 502 (Banking API unavailable) |
| GET | `/api/users/{userId}/reliability?as_of=YYYY-MM-DD` | Returns the reliability index. `reliability_index` and `score_band` are hardcoded for now. `good_months` is always `null`, because the task doesn't define it. `income_coverage_ratio` is `null` when there are no essential expenses, and `essential_payments_consistency` when the bank has no essential categories; the error cases are real. | 200, 400 (blank user id, missing or invalid `as_of`), 404 (user not synchronized), 409 (no completed sync covers the scoring window) |

Every error response is `{ "error": "...", "message": "..." }`.

## Assumptions

- A sync fetches transactions from `BANKING_API_DATA_FROM` up to today (UTC). The bank also has future-dated transactions; these are left out.
- Amounts are converted to cents, assuming currencies with two decimals.
- Transactions are kept in memory and are lost on restart.
- `synced_accounts` counts the accounts that have transactions; `synced_from` is the date of the earliest fetched transaction, or `null` if there are none.
- Each user has one synced window, from `BANKING_API_DATA_FROM` through their latest successful sync. Every sync widens it to the earliest start and the latest end. This assumes the ranges overlap; if they could have gaps, for example after changing the start date with stored data, the gap would wrongly count as synced.

## Open questions for product

- How do we know the date the bank's data starts from? The bank requires a `from` date on every request. We use 2025-09-01, the start its discovery endpoint (`GET /`) reports today, but we don't know if it can change or differ per user. If older data appears, a sync misses it without an error.
- What does `from` mean in the reliability response? The name suggests the start of the scoring window, but the example shows `2026-02-20`, which is the `as_of` date and cannot be a window start, since windows start on the first of a month. We follow the example and return `as_of`.
