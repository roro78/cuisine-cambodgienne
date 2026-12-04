-- Restore workflow 01 first. Keep the additive helper for executions already in flight.
-- This rollback restores conservative comparison; it never uninstalls the subject guard.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='15s';
LOCK TABLE cuisine_social.posts IN SHARE ROW EXCLUSIVE MODE;
CREATE OR REPLACE FUNCTION cuisine_social.subject_conflict(post_id bigint, source text, snapshot jsonb)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM cuisine_social.posts other
    WHERE other.id<>post_id AND
      cuisine_social.subject_keys(other.source_id,other.source_snapshot) && cuisine_social.subject_keys(source,snapshot)
  )
$$;
COMMIT;
