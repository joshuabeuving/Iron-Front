BEGIN;
CREATE TABLE IF NOT EXISTS iron_front.campaigns
 (LIKE iron_front.battles INCLUDING ALL);
ALTER TABLE iron_front.campaigns ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON iron_front.campaigns FROM PUBLIC;
COMMIT;
