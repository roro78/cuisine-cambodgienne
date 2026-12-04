-- Keep publishers suspended during rollback. No rows are deleted or reset.
DROP TRIGGER IF EXISTS cuisine_social_subject_guard ON cuisine_social.posts;
DROP FUNCTION IF EXISTS cuisine_social.enforce_subject_guard();
DROP FUNCTION IF EXISTS cuisine_social.subject_conflict(bigint,text,jsonb);
DROP FUNCTION IF EXISTS cuisine_social.subject_keys(text,jsonb);
DROP FUNCTION IF EXISTS cuisine_social.editorial_kind(text,jsonb);
