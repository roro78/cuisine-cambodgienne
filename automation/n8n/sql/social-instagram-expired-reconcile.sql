-- Operator-only reconciliation after fresh Meta EXPIRED and absence-of-publication proofs.
-- Parameters: post ID, source ID, existing Facebook ID, expired container ID, seal, JPEG SHA-256.
-- No content, rights, Facebook state/ID or historical approval is rewritten.
WITH chosen AS (
  SELECT id FROM cuisine_social.posts
  WHERE id=$1 AND source_id=$2 AND facebook_post_id=$3 AND instagram_container_id=$4
    AND status='manual_review' AND fb_state='published' AND ig_state='manual_review'
    AND instagram_post_id IS NULL
    AND instagram_create_retry_count=0 AND instagram_create_retry_at IS NULL
    AND human_decision='approved' AND approved_at IS NOT NULL AND decided_at IS NOT NULL
    AND source_snapshot->'socialRights'->'approved'='true'::jsonb
    AND source_snapshot->>'_social_approval_seal'=$5
    AND source_snapshot->'socialRights'->>'sha256'=$6
    AND $6 ~ '^[a-f0-9]{64}$'
    AND source_snapshot->>'_social_approval_seal'=encode(sha256(convert_to(
      jsonb_build_array(facebook_caption,instagram_caption,image_url,source_snapshot->'socialRights')::text,'UTF8')),'hex')
    AND image_url ~ '^https://www[.]cuisine-du-cambodge[.]com/social-assets/[a-z0-9-]+[.]jpg$'
    AND NOT cuisine_social.subject_conflict(id,source_id,source_snapshot)
  FOR UPDATE SKIP LOCKED LIMIT 1
)
UPDATE cuisine_social.posts p SET status='publishing',ig_state='creating',
  instagram_container_id=NULL,updated_at=NOW()
FROM chosen WHERE p.id=chosen.id
RETURNING p.*;
