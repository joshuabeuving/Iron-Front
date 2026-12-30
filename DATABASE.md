# Iron Front server setup

Use the existing Supabase **Iron side** project. No additional subscription or account system is needed. The hosted database is separate from the local test databases.

1. Open the Supabase SQL Editor for Iron side. Run the entire contents of `migrations/061_battles.sql` as the database owner. The transaction is safe to repeat.
2. Keep the iron_front schema outside the exposed Data API schemas. The table owner runs the server queries. The application does not need anonymous, authenticated or service-role Data API access.
3. In the Vercel iron-front project, keep POSTGRES_URL server-only. Use the existing transaction pooler connection with TLS. The application uses unnamed queries and pins a connection for each transaction. Configuring a protected preview requires a corresponding server-only preview environment variable. Production-only settings are not automatically present on previews.
4. Verify the migration in the SQL Editor.

```sql
select relname, relrowsecurity,
  has_table_privilege('anon', oid, 'select') as anonymous_read,
  has_table_privilege('authenticated', oid, 'update') as client_write
from pg_class
where relnamespace='iron_front'::regnamespace and relkind='r';
```

All game tables should have row security enabled and both client checks false. After deployment, test an unused PIN in two independent browser profiles, resume after closing both and clear it by bilateral vote. Never paste connection strings, browser tokens or recovery codes into logs or chat.

## Local validation

Use Node 22 or later. Run `npm ci`, then `npm run dev`. This binds loopback and stores local PostgreSQL data with PGlite under .local-db. It never uses Vercel credentials. Use a fresh IRON_TEST_DB path and run `python tests/persistent.py` in another shell with Chromium and Python Playwright installed. The test substitutes local Three.js and disables continuous rendering. The tactical scenarios are also available via `python tests/browser.py --cards`, `--knife`, `--expansion`, `--pacific`, `--nepal`, `--miniatures` and the default core suite. Old tests/network.py is a historical PeerJS harness for v0.60, superseded by persistent.py, tests/storage.js, tests/postgres.js, tests/actions.js and tests/resolver.js.

`node tests/storage.js` validates SQL and restarts a temporary database. For native PostgreSQL testing, start a disposable local-only database on port 5641 with a private Unix socket under /tmp, no TCP listeners and a database named postgres. Run `TEST_SOCKET=/tmp/path-to-private-socket node tests/postgres.js`. This test creates and clears test rows. Never point it at production.

## Boundaries

PINs are discoverable. Whoever enters an unclaimed PIN first claims Blue and whoever joins second claims Red. Seat capabilities are 256-bit browser-generated random values stored in localStorage. The optional recovery code is the same bearer credential. A browser compromise, shared device or copied credential can give another person control. Only SHA-256 digests are retained by the server. Keep the origin trusted.

The database holds one current snapshot per battle, a bounded event and roll history, and recent action IDs per seat. Moves, dice, neutral processing and next-round priority resolve inside a single transaction. Interrupted transitions either commit entirely or retry from the prior state. Animations are playback only. Hidden positions and traps are filtered, but roster identity, observable action timing and blocked paths can still reveal information. No complete anti-cheat guarantee is offered.
