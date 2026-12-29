/** Query/normalizer contract for a separate, independently verified comment worker.
 * A sealed approved post must already be published; no modification to workflows 02/03.
 * Ambiguous Meta submissions remain claimed and require reconciliation, never blind retry.
 */
export const claimRecipeComment=`WITH candidate AS (
 SELECT id FROM cuisine_social.posts
 WHERE source_id ~ '^recette:[a-z0-9-]+$' AND human_decision='approved' AND approved_at IS NOT NULL AND decided_at IS NOT NULL
 AND fb_state='published' AND facebook_post_id ~ '^[1-9][0-9]*(_[1-9][0-9]*)?$'
 AND source_snapshot->'socialRights'->'approved'='true'::jsonb
 AND source_snapshot->>'_social_approval_seal'=encode(sha256(convert_to(jsonb_build_array(facebook_caption,instagram_caption,image_url,source_snapshot->'socialRights')::text,'UTF8')),'hex')
 AND source_snapshot->'socialRights'->>'facebookRecipeCommentSha256'=encode(sha256(convert_to(source_snapshot->'socialRights'->>'facebookRecipeComment','UTF8')),'hex')
 AND right(source_snapshot->'socialRights'->>'facebookRecipeComment',length('https://www.cuisine-du-cambodge.com/recettes/'||substring(source_id from 9)||'/'))='https://www.cuisine-du-cambodge.com/recettes/'||substring(source_id from 9)||'/'
 AND source_snapshot->'_social_fb_recipe_comment' IS NULL
 AND created_at >= NOW()-INTERVAL '3 days'
 ORDER BY scheduled_date,id LIMIT 1 FOR UPDATE SKIP LOCKED
), claimed AS (
 UPDATE cuisine_social.posts p SET source_snapshot=p.source_snapshot||jsonb_build_object('_social_fb_recipe_comment',jsonb_build_object('state','submitting','claimed_at',NOW())),updated_at=NOW()
 FROM candidate c WHERE p.id=c.id AND p.source_snapshot->'_social_fb_recipe_comment' IS NULL
 RETURNING p.id,p.facebook_post_id,p.source_snapshot->'socialRights'->>'facebookRecipeComment' AS comment,p.source_snapshot->'socialRights'->>'facebookRecipeCommentSha256' AS comment_sha256
) SELECT * FROM claimed;`;
export const recordRecipeComment=`UPDATE cuisine_social.posts SET source_snapshot=jsonb_set(source_snapshot,'{_social_fb_recipe_comment}',source_snapshot->'_social_fb_recipe_comment'||jsonb_build_object('state','published','comment_id',$2::text,'published_at',NOW(),'pin_state','unverified')),updated_at=NOW() WHERE id=$1 AND source_snapshot->'_social_fb_recipe_comment'->>'state'='submitting' AND $2 ~ '^[0-9]+(_[0-9]+)?$' AND source_snapshot->'socialRights'->>'facebookRecipeCommentSha256'=$3 RETURNING id;`;
export function commentRequest(claim){
 if(!Number.isInteger(Number(claim.id))||Number(claim.id)<=0||!/^\d+(_\d+)?$/.test(claim.facebook_post_id)||typeof claim.comment!=='string'||!/[ ]https:\/\/www\.cuisine-du-cambodge\.com\/recettes\/[a-z0-9-]+\/$/.test(claim.comment)||!/^[a-f0-9]{64}$/.test(claim.comment_sha256))throw Error('recipe_comment_claim_invalid');
 return {url:'https://graph.facebook.com/v26.0/'+claim.facebook_post_id+'/comments',message:claim.comment};
}
export function confirmedCommentId(response){
 if(!response||typeof response!=='object'||response.error||typeof response.id!=='string'||!/^\d+(_\d+)?$/.test(response.id))throw Error('comment_submission_unconfirmed');
 return response.id;
}
