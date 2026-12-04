-- Additive function change only. Existing rows, keys, trigger and locks are preserved.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='15s';
LOCK TABLE cuisine_social.posts IN SHARE ROW EXCLUSIVE MODE;
CREATE OR REPLACE FUNCTION cuisine_social.editorial_kind(source text, snapshot jsonb)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN source ~ '^(recette|atelier|ingredient|technique|culture):[a-z0-9]+(-[a-z0-9]+)*$'
    AND snapshot->>'id'=source
    AND snapshot->>'kind'=split_part(source,':',1)
    THEN snapshot->>'kind' END
$$;
CREATE OR REPLACE FUNCTION cuisine_social.subject_conflict(post_id bigint, source text, snapshot jsonb)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM cuisine_social.posts other
    WHERE other.id<>post_id AND
      cuisine_social.subject_keys(other.source_id,other.source_snapshot) && cuisine_social.subject_keys(source,snapshot)
      AND NOT COALESCE(
        (cuisine_social.editorial_kind(source,snapshot)='recette'
          AND cuisine_social.editorial_kind(other.source_id,other.source_snapshot)='atelier')
        OR (cuisine_social.editorial_kind(source,snapshot)='atelier'
          AND cuisine_social.editorial_kind(other.source_id,other.source_snapshot)='recette'),
        FALSE)
  )
$$;
COMMIT;
