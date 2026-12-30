BEGIN;
CREATE SCHEMA IF NOT EXISTS iron_front;
REVOKE ALL ON SCHEMA iron_front FROM PUBLIC;
CREATE TABLE IF NOT EXISTS iron_front.battles (
 pin text PRIMARY KEY CHECK (pin ~ '^[0-9]{3}$'),
 id uuid UNIQUE NOT NULL,
 blue text NOT NULL,
 red text CHECK (red <> blue),
 revision integer NOT NULL DEFAULT 0,
 state jsonb NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS iron_front.attempts (
 bucket text PRIMARY KEY, expires timestamptz NOT NULL, hits integer NOT NULL
);
ALTER TABLE iron_front.battles ENABLE ROW LEVEL SECURITY;
ALTER TABLE iron_front.attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA iron_front FROM PUBLIC;
COMMIT;
