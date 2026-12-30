# Iron Front server setup

Use the existing Supabase **Iron side** project. No additional subscription or account system is needed. The hosted database is separate from the local test databases.

## Hosted status

Iron side has both migrations installed. No manual SQL setup remains for this project.

| Supabase migration version | Repository SQL |
|---|---|
| 20261230214224 · iron_front_061_battles | migrations/061_battles.sql |
| 20261230214225 · iron_front_062_campaigns | migrations/062_campaigns.sql |

The three tables are private. RLS without public policies is intentional. The server connects as the table owner and validates game membership. Browser clients never need direct table grants. See the [Supabase advisory](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).

Direct hosted SQL checks passed for tactical and campaign state, revision protection and cleanup. Production has a sensitive POSTGRES_URL associated with the matching Supabase integration. No preview binding was present. A protected preview still needs a server-only pooled connection to verify the deployed API and two-browser reconnection. Keep access limited to trusted preview code.

## Provisioning a fresh environment

1. Open the Supabase SQL Editor for Iron side. As the database owner, run [061_battles.sql](migrations/061_battles.sql) in full, then [062_campaigns.sql](migrations/062_campaigns.sql) in full. Both transactions are safe to repeat. The second migration depends on the first.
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

The query should return battles, campaigns and attempts. All three tables should have row security enabled and both client checks false. On an isolated preview, test an unused PIN for both battle and campaign in two independent browser profiles. Resume after closing both and clear each by bilateral vote. Never paste connection strings, browser tokens or recovery codes into logs or chat.

## Local validation

Use Node 22 or later. Run `npm ci`, then `npm run dev`. This binds loopback and stores local PostgreSQL data with PGlite under `.local-db`. It never uses Vercel credentials. Use a fresh IRON_TEST_DB path and run `python tests/persistent.py` in another shell with Chromium and Python Playwright installed. The test substitutes local Three.js and disables continuous rendering. The tactical scenarios are also available via `python tests/browser.py --cards`, `--knife`, `--expansion`, `--pacific`, `--nepal`, `--miniatures` and the default core suite. Old tests/network.py is a historical PeerJS harness for v0.60, superseded by persistent.py, tests/storage.js, tests/postgres.js, tests/actions.js and tests/resolver.js.

`node tests/storage.js` validates SQL and restarts a temporary database. For native PostgreSQL testing, start a disposable local-only database on port 5641 with a private Unix socket under /tmp, no TCP listeners and a database named postgres. Run `TEST_SOCKET=/tmp/path-to-private-socket node tests/postgres.js`. This test creates and clears test rows. Never point it at production.

## Boundaries

PINs are discoverable. Whoever enters an unclaimed PIN first claims Blue and whoever joins second claims Red. Seat capabilities are 256-bit browser-generated random values stored in localStorage. The optional recovery code is the same bearer credential. A browser compromise, shared device or copied credential can give another person control. Only SHA-256 digests are retained by the server. Keep the origin trusted.

The database holds one current snapshot per battle or campaign, a bounded event and roll history, and recent action IDs per seat. Moves, dice, neutral processing and next-round priority resolve inside a single transaction. Interrupted transitions either commit entirely or retry from the prior state. Animations are playback only. Hidden positions and traps are filtered, but roster identity, observable action timing and blocked paths can still reveal information. No complete anti-cheat guarantee is offered.

## Storage and resource use

Online battles use schema version 61. Campaigns use version 62 and embed a version 61 tactical snapshot with its battle ID while an invasion is active. Both API functions use the same validation rules. Row locks protect changes and expected revisions reject stale submissions. Each seat retains the last 32 action IDs. The server returns a filtered view to each player. Lobby creation, joining and recovery share a 30-attempt budget per IP per five minutes.

Polling checks the revision first. It pauses in hidden tabs and increases the interval on unchanged responses up to 30 seconds. A deployment may allocate several serverless instances. Each instance uses at most two pooled SQL connections per function. Monitor pooled connections, invocation duration, stored history size and egress before expanding usage. Campaign history and transaction ledgers grow with play. Clear old saves through the dashboard.

Local tests validate PostgreSQL and the application code. They cannot establish that the hosted schema, pooler TLS settings, preview variables or deployment access are correct. Verify these separately before a production release.

## Server TLS

The public Supabase Root 2021 CA in server/supabase-root-2021.crt comes from [Supabase's certificate distribution](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt). The database pool adds it to the standard trust roots only for Supabase endpoints. Keep certificate and host checks enabled. Refresh the CA before its April 2031 expiry or at provider rotation and update the test fingerprint.
