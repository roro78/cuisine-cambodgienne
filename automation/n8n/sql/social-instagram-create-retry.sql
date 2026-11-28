-- Cuisine-only migration. Existing rows never become eligible for an automatic retry.
BEGIN;
ALTER TABLE cuisine_social.posts
  ADD COLUMN IF NOT EXISTS instagram_create_retry_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS instagram_create_retry_count SMALLINT NOT NULL DEFAULT 0
    CHECK (instagram_create_retry_count BETWEEN 0 AND 1);
COMMIT;
