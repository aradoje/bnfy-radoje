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
| POST | `/api/users/{userId}/sync` | Returns a sync summary. Hardcoded for now: nothing is fetched or stored. | 200 |
