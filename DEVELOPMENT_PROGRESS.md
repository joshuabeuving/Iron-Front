# Iron Front development log

## v0.61 • Baseline and serialization audit

- GitHub main and local v0.60 match at 91a790928a78ce445f76c53406b18d35c30e6250. Keep production unchanged.
- game.js uses a Blue PeerJS host, transient roster messages, revision-tagged orders and a redacted Red view. snapshot and receive preserve units, effects, structures, objectives and wildlife. Missing pieces include durable seats, roster drafts, terrain validation, log history, versioning, server concurrency and animation-independent neutral completion. The last flag update currently depends on travel finishing.
- Vercel iron-front has production-only Supabase and Postgres settings. Privileged values were not requested. No local or preview DB credentials. Validate against isolated PostgreSQL and request the existing Supabase integration for live schema verification.
- Next implement v0.61 storage, browser lifecycle, information panels and knife lunge. World Dominance remains gated on v0.61 validation. No new tests yet.

## v0.61 • Shared authoritative rules

- Created a per-request, headless rules context. The same game code resolves orders and deployment. The server completes wildlife and priority synchronously in one transition and records movement for playback. Snapshots now include schema, recent combat log, dice history and Gurkha observation state.
- Ran node tests/resolver.js. All seven maps reached round four after serializing and restoring each phase, including Yeti and crocodile activation checks. Broader action coverage, database-backed sessions and browser regressions still pending.

## v0.61 • Database service

- Added 061 SQL migration, private RLS tables, rate limits, seat hash validation, idempotent orders with row locks and revision checks, restricted lobby views and Vercel POST handler. No client-supplied state writes.
- Tests/storage.js passed both 000 and 999 in local disk-backed PGlite (PostgreSQL), including repeated migration, conflicting writes, duplicate actions, third-seat rejection, recovery, wildlife, three rounds, database restart and PIN recycling. Browser core regression suite passed 205 checks.
- Production-only Supabase credentials remain untouched. Live migration and pooled pg connectivity still require verification. Next up are dashboard, reconnect UI and tactical controls.
