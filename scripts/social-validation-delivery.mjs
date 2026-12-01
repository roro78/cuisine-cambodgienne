/** Reserve one delivery attempt per post/version using the existing row lock.
 * No lease expiry: an interrupted/ambiguous attempt requires reconciliation.
 * The provider key protects retries only within Resend's 24-hour window.
 */
export const validationDeliveryReservationSql=`UPDATE cuisine_social.posts SET
 source_snapshot=source_snapshot || jsonb_build_object('_social_validation_delivery',
   jsonb_build_object('revision',$2::text,'execution',$3::text,'reserved_at',NOW())),
 updated_at=NOW()
 WHERE id=$1::bigint AND status='draft' AND human_decision IS NULL AND approved_at IS NULL
 AND fb_state='pending' AND ig_state='pending'
 AND facebook_post_id IS NULL AND instagram_container_id IS NULL AND instagram_post_id IS NULL
 AND publishing_started_at IS NULL AND published_at IS NULL
 AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$2::text
 AND NOT (source_snapshot ? '_social_validation_delivery')
 AND source_snapshot->'socialRights'->'approved'='true'::jsonb
 RETURNING id,scheduled_date,source_snapshot,facebook_caption,instagram_caption,image_url;`;
