# Thin-File Reliability Index

A service that syncs a user's bank transactions from the Banking API and calculates an explainable reliability index (0 to 100) from the stored data.

_Note: I'm an expert in PHP and know some Go, but I had never worked in TypeScript before this task. I relied on my general engineering knowledge for the design and the decisions, and on Claude Code for much of the TypeScript itself (see [AI usage](#ai-usage))._

## How to run

```
npm install
cp .env.example .env
npm run dev
```

The server listens on port 3000; set `PORT` to change it. It doesn't start without the first three variables:

- `BANKING_API_BASE_URL`
- `BANKING_API_KEY`: the mock bank accepts any non-empty key.
- `BANKING_API_DATA_FROM`: first day to fetch, `YYYY-MM-DD`.
- `BANKING_API_RETRIES`: optional, how many times a failed bank request is repeated (default 2, 0 turns it off). Timeouts, connection errors, 429 and 5xx are retried.

Other commands:

- `npm test` runs the tests.
- `npm run typecheck` checks `src/` and `tests/`.
- `npm run build`, then `npm start`, runs the compiled version.

## Endpoints

| Method | Path | Status codes |
| --- | --- | --- |
| POST | `/api/users/{userId}/sync` | 200, 400 (blank user id), 404 (unknown user), 502 (Banking API unavailable) |
| GET | `/api/users/{userId}/reliability?as_of=YYYY-MM-DD` | 200, 400 (blank user id, missing or invalid `as_of`), 404 (user not synchronized), 409 (no completed sync covers the scoring window) |

Every error response is `{ "error": "...", "message": "..." }`.

```
curl -X POST http://localhost:3000/api/users/user_1001/sync
curl "http://localhost:3000/api/users/user_1001/reliability?as_of=2026-02-20"
```

The second request returns:

```json
{
  "user_id": "user_1001",
  "from": "2026-02-20",
  "currency": "EUR",
  "reliability_index": 59,
  "score_band": "MEDIUM",
  "metrics": {
    "income_regularity": 0.83,
    "income_coverage_ratio": 1.34,
    "essential_payments_consistency": 0.89,
    "good_months": null,
    "negative_balance_days": 54,
    "late_fee_events": 1
  },
  "drivers": [
    "Income present in 5/6 months",
    "Income covers essential expenses (1.34x)",
    "Essential payments present in 32/36 category-months",
    "Saved 7% of income",
    "Estimated negative balance on 54 days",
    "1 late fee"
  ]
}
```

`good_months` is always `null`, because the task doesn't define it. `income_coverage_ratio` is `null` when there are no essential expenses, and `essential_payments_consistency` when the bank has no essential categories.

## Scoring choices

Income regularity and essential payments follow the task's formulas. The task left these scales open:

| Signal | Points |
| --- | --- |
| Income coverage | 0 to 15 up to 1x, 15 to 22 up to 2x, 22 to 25 up to 3x, then 25. Income without essential expenses gives 15, because the essentials may be paid in cash. |
| Savings | 1 point for each 1% of the window's income saved, up to 25. Withdrawals from savings are subtracted. No income gives 0. |
| Negative balance days | Rises evenly to -10 at 90 days. |
| Late fees | -2 per fee, at most -5. |
| High-risk spending | Rises evenly to -5 at 20% of all spending. Savings transfers are not spending; cash withdrawals are. |

## Decisions

### 1. Saving a sync

- **Choice:** fetch everything first, then save it at once. If the bank fails midway, the sync returns 502 and saves nothing.
- **Why within this timebox:** in-memory storage has no transactions to protect a half-finished sync.
- **Limitation:** one failed page means the whole sync has to be repeated.
- **Production trigger:** when a database is added, fetch a page at a time and save inside a transaction.

### 2. What counts as income

- **Choice:** only categories in the bank's `income` group. The task also allows any credit, but we deliberately don't count those.
- **Why within this timebox:** savings transfers can be credits too, and the task calls the bank's category authoritative.
- **Limitation:** income the bank puts in another category is missed.
- **Production trigger:** validate the bank's categories before the score is used for real decisions.

### 3. Negative balance days

- **Choice:** all accounts together start at 0 on the first day of the scoring window.
- **Why within this timebox:** the bank returns a balance without a date, so the real opening balance is unknown.
- **Limitation:** this is a known inaccuracy. Someone with money in the bank who pays rent before their salary arrives still gets negative days.
- **Production trigger:** once the bank confirms the balance date, calculate the real opening balance.

### 4. Merchant categories

- **Choice:** fetch the dictionary on every sync. An unknown category group fails the sync with 502.
- **Why within this timebox:** it is one small request, always current, and a clear error is better than a silently wrong score.
- **Limitation:** one new group at the bank stops syncs for all users.
- **Production trigger:** before real traffic, refresh on a schedule, keep the last good version and alert on unknown groups.

### 5. Scoring model in code

- **Choice:** each calculator holds its own limits and scales as constants.
- **Why within this timebox:** it is the simplest option, and each calculator can be read on its own.
- **Limitation:** the model is spread over several files and has no version, so a score can't say which model produced it.
- **Production trigger:** before the first model change, move the numbers into one versioned model.

## Assumptions

- All dates are UTC calendar dates.
- A sync fetches transactions from `BANKING_API_DATA_FROM` up to today. The bank also has future-dated transactions; these are left out.
- Each user has one synced window, which every sync widens. If the start date changed while data is stored, a gap could wrongly count as synced.
- Only EUR is expected. The currency is not checked, so another one would be added up as euros.
- Only the transaction fields the score needs are stored; merchant names and descriptions are not.
- Category codes the bank removes stay stored, so old transactions keep their group. A removed essential category is still expected from users.
- `synced_accounts` counts accounts that have transactions. `synced_from` is the date of the earliest fetched transaction, or `null` if there are none.

## Left out

- `good_months`, until someone defines it.
- Persistent storage; data is lost on restart.
- Stored totals per month instead of recalculating six months on every request. This is only safe if past months are final.
- The high-risk share and savings rate are calculated but not returned, because the example response doesn't have them.
- Refactoring: the scorer returns a plain result, which would ideally be a domain object with injected calculators.

## Top three risks before production

1. **Wrong scores from missing or changed bank data.** Older data, late corrections and deletions can be missed without an error. Reconciliation with the bank comes first.
2. **Sensitive financial data without protection.** There is no access control, retention or deletion. Even category codes can reveal healthcare or gambling.
3. **A bank change can stop every sync.** See decision 4.

## Assumption to validate

With Risk: should every user be expected to pay every essential category? "The formula treats a category you don't need as a payment you missed, so I'd ask Risk whether that really predicts reliability before using the score for decisions.

## Limitations and bias

- People who cycle to work, are insured through an employer or pay in cash score lower on essential payments without being less reliable.
- Cash hides what was bought. It can make income coverage look better and the high-risk share look smaller.
- In a partial month, the day rent, salary or a savings transfer is paid changes the score. For example, if this month's salary hasn't arrived yet, the savings rate looks too high.
- A user without any transactions in the window gets 0 and LOW, the same as an unreliable one. For thin-file users, "no data" and "bad" should not look the same.
- The scales above are judgment calls, not based on repayment data.

## Open questions

For the Banking API owner:

- Which date does an account's `balance` belong to? Without it we start every scoring window at 0, so negative balance days are only an estimate.
- How do we know where the bank's data starts? We use 2025-09-01, which its discovery endpoint reports today. It may change or differ per user.
- Are past months final, or can transactions still be added or changed?

For Product:

- What does `from` mean in the reliability response? The name suggests the window start, but the example shows the `as_of` date. We follow the example.
- If the bank fails during a sync, may we save the pages we already have? Or is only complete sync acceptable.
- "Transactions categorized as savings" is ambiguous. What should savings be compared with: each month's income, the income of the whole window, or spending? We use the whole window. How should an incomplete current month count?
- How should interest on a savings account count?
- Are 90 negative days and a 20% high-risk share the right limits?

## Time

About 3 hours 55 minutes, with tests written along with the code and a 25-minute break not counted:

| Time | Work | Duration |
| --- | --- | --- |
| 10:30 | Project setup and reading the task | 10 min |
| 10:40 | Sync endpoint and Banking API client | 30 min |
| 11:10 | Reliability endpoint | 35 min |
| 11:45 | Reading the scoring model and planning | 35 min |
| 12:20 | Scoring calculators | 40 min |
| 13:25 | Remaining calculators, final index and band | 1 h 15 min |
| 14:40 | README | 10 min |

## AI usage

Claude Code was used for writing most of the code and tests, checking the results against the bank's data, keeping decision notes and drafting this README. I directed and planned the work and made scoring and design decisions, refactoring instruction, letting Claude challenge the results too.
