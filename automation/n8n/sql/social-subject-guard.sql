-- Install while publishers 02/03 are suspended. Existing rows and platform IDs are preserved.
CREATE OR REPLACE FUNCTION cuisine_social.subject_keys(source text, snapshot jsonb)
RETURNS text[] LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT array_agg(DISTINCT key ORDER BY key) FROM (
    SELECT source AS key
    UNION ALL
    SELECT 'recette:' || substring(reference FROM '/recettes/([a-z0-9-]+)/$')
    FROM jsonb_array_elements_text(COALESCE(snapshot->'sourceReferences','[]'::jsonb)) reference
    WHERE reference ~ '^https://www[.]cuisine-du-cambodge[.]com/recettes/[a-z0-9-]+/$'
  ) keys
$$;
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
CREATE OR REPLACE FUNCTION cuisine_social.enforce_subject_guard()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE subject text;
BEGIN
  -- Lock all keys in the same order, including the shared recipe of an atelier.
  FOR subject IN SELECT unnest(cuisine_social.subject_keys(NEW.source_id,NEW.source_snapshot)) ORDER BY 1 LOOP
    PERFORM pg_advisory_xact_lock(hashtextextended('cuisine-social-subject:'||subject,0));
  END LOOP;
  IF TG_OP='UPDATE' THEN
    IF NEW.source_id IS DISTINCT FROM OLD.source_id OR
      cuisine_social.subject_keys(NEW.source_id,NEW.source_snapshot) IS DISTINCT FROM
      cuisine_social.subject_keys(OLD.source_id,OLD.source_snapshot) THEN
      RAISE EXCEPTION 'social_subject_identity_changed';
    END IF;
    IF NOT ((NEW.status='publishing' AND OLD.status IS DISTINCT FROM NEW.status) OR
      (NEW.ig_state='submitting' AND OLD.ig_state IS DISTINCT FROM NEW.ig_state)) THEN
      RETURN NEW;
    END IF;
  END IF;
  IF cuisine_social.subject_conflict(NEW.id,NEW.source_id,NEW.source_snapshot) THEN
    RAISE EXCEPTION 'social_subject_already_reserved' USING ERRCODE='23505';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cuisine_social_subject_guard BEFORE INSERT OR UPDATE ON cuisine_social.posts
FOR EACH ROW EXECUTE FUNCTION cuisine_social.enforce_subject_guard();
