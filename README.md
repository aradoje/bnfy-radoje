# bnfy-radoje

## How to run

```
npm install
npm run dev
```

The server listens on port 3000; set `PORT` to change it.

- `npm test` runs the tests
- `npm run typecheck` checks `src/` and `tests/`
- `npm run build`, then `npm start`, runs the compiled version

## Endpoints

| Method | Path | Description | Status codes |
| --- | --- | --- | --- |
| POST | `/api/users/{userId}/sync` | Fetches the user's transactions, stores them and returns a sync summary. | 200, 400 (blank user id) |

## Assumptions

- The Banking API is a dummy for now and returns the same few transactions for every user.
- Transactions are kept in memory and are lost on restart.
- `synced_accounts` counts the accounts that have transactions; `synced_from` is the date of the earliest fetched transaction, or `null` if there are none.
