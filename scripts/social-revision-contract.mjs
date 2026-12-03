import {randomUUID} from 'node:crypto';
/** Generic revision preparation. No I/O, model call, publication or approval.
 * Callers must reserve the matching version atomically before sending a form.
 */
const fail=message=>{throw new Error(message)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const targets=new Set(['facebook','instagram','image']);
const sha=/^[a-f0-9]{64}$/;
// Attribution stays in the rights record and on the source site, not in social
// copy. Only remove known credits; never rewrite ordinary editorial text.
const captionWithoutPhotoCredit=(text,source)=>{
 const {socialRights:rights={},url}=source;
 const credit=typeof rights.credit==='string'?rights.credit.trim():'';
 let caption=text;
 if(credit&&caption.includes(credit))caption=caption.split(credit).join('').trimEnd();
 if(typeof url==='string'&&url){
  caption=caption.split(url+'#credit-photo').join(url);
 }
 if(!caption.trim()||caption.length>2200||!caption.split(url||'__no_canonical_link__').join('').trim())fail('revision_caption_invalid');
 const author=typeof rights.author==='string'?rights.author.trim().toLowerCase():'';
 if(/wikimedia|creativecommons[.]org|#credit-photo|\bCC\s+BY(?:-SA)?\b|\bCC0\b|\bphoto\s*[:©]/i.test(caption)||
    (author&&caption.toLowerCase().includes(author)&&/photo|crédit|©/i.test(caption))||
    (author&&caption.split(/\r?\n/).some(line=>line.trim().toLowerCase()===author))||
    [rights.original,rights.licenseUrl].some(link=>typeof link==='string'&&link!==url&&caption.includes(link)))fail('revision_photo_credit_remaining');
 return caption;
};
export function prepareSocialRevision(current,request,{qualifiedImage=null,nonce=randomUUID(),allowUnchanged=false}={}){
 if(!current||!['draft','revision_requested'].includes(current.status)||
    current.fb_state!=='pending'||current.ig_state!=='pending'||
    ['facebook_post_id','instagram_container_id','instagram_post_id','publishing_started_at','published_at','approved_at'].some(k=>current[k]!=null))fail('revision_publication_started');
 if((current.status==='draft'&&current.human_decision!=null)||
    (current.status==='revision_requested'&&current.human_decision!=='revision_requested'))fail('revision_decision_inconsistent');
 const prior=current.source_snapshot;
 if(!prior||prior.id!==current.source_id||prior.fingerprint!==current.source_fingerprint)fail('revision_source_mismatch');
 const beforeRevision=prior._social_approval_revision??'initial';
 if(request?.expectedRevision!==beforeRevision)fail('revision_stale');
 const scope=request.targets;
 if(!Array.isArray(scope)||!scope.length||new Set(scope).size!==scope.length||scope.some(k=>!targets.has(k)))fail('revision_targets_invalid');
 if(typeof request.note!=='string'||!request.note.trim()||request.note.length>2000)fail('revision_note_required');
 if(typeof nonce!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(nonce)||nonce===beforeRevision)fail('revision_nonce_invalid');
 const next=structuredClone(current);
 for(const field of ['facebook','instagram']){
  const key=field+'_caption';
  if(scope.includes(field)){
   const text=request[key];
   if(typeof text!=='string'||!text.trim()||text.length>2200||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text))fail('revision_caption_invalid');
   next[key]=captionWithoutPhotoCredit(text.trim(),prior);
  }else if(request[key]!==undefined&&request[key]!==current[key])fail('revision_outside_scope');
 }
 if(scope.includes('image')){
  // qualifiedImage must be produced by the existing verifier, never from an
  // arbitrary URL or from a form-supplied "approved" boolean.
  const q=qualifiedImage;
  if(!q||q.sourceId!==current.source_id||q.fingerprint!==current.source_fingerprint||
     q.verifiedSha256!==q.rights?.sha256||!sha.test(q.verifiedSha256??'')||
     q.rights.approved!==true||!sha.test(q.rights.originalSha256??'')||
     !['author','license','original','adaptation','credit'].every(k=>typeof q.rights[k]==='string'&&q.rights[k].trim()))fail('revision_image_not_qualified');
  const priorImages=[current,...(prior._social_approval_history??[])];
  if(priorImages.some(p=>p.image_url===q.imageUrl||p.source_snapshot?.socialRights?.sha256===q.verifiedSha256||p.source_snapshot?.socialRights?.originalSha256===q.rights.originalSha256||p.source_snapshot?.socialRights?.original===q.rights.original))fail('revision_image_already_refused');
  if(q.rights.generated!==true&&q.rights.license!=='CC0 1.0'&&q.rights.captionCreditRequired!==false&&q.rights.attributionOnSiteQualified!==true)fail('revision_image_caption_rights_unqualified');
  // The installed Code sandbox has no global URL constructor. Match the
  // complete permitted addresses, including their origin and empty suffix.
  const site=typeof q.imageUrl==='string'&&/^https:\/\/www\.cuisine-du-cambodge\.com\/social-assets\/[a-z0-9-]+\.jpg$/.test(q.imageUrl);
  const transport=q.imageUrl==='https://n8n.orvekio.com/cdc-social-media/sha256/'+q.verifiedSha256+'.jpg';
  if(!site&&!transport)fail('revision_image_url_invalid');
  next.image_url=q.imageUrl;next.source_snapshot.socialRights=structuredClone(q.rights);
 }else if(qualifiedImage!==null)fail('revision_outside_scope');
 // Also clean the untouched network if this draft predates the policy.
 for(const field of ['facebook_caption','instagram_caption']){
  if(scope.includes('image')||!scope.includes(field.split('_')[0])){
   const clean=captionWithoutPhotoCredit(next[field],prior);
   next[field]=scope.includes('image')?captionWithoutPhotoCredit(clean,next.source_snapshot):clean;
  }
 }
 if(!allowUnchanged&&next.facebook_caption===current.facebook_caption&&next.instagram_caption===current.instagram_caption&&next.image_url===current.image_url&&same(next.source_snapshot.socialRights,prior.socialRights))fail('revision_unchanged');
 // The full old row is retained by the SQL statement under its row lock.
 // Do not nest previous history in the new active snapshot.
 delete next.source_snapshot._social_approval_seal;
 delete next.source_snapshot._social_approval_history;
 // Delivery belongs to the old version; its reservation is retained in history.
 delete next.source_snapshot._social_validation_delivery;
 delete next.source_snapshot._social_revision_pending;
 delete next.source_snapshot._social_revision_block_notice;
 next.source_snapshot._social_approval_revision=nonce;
 next.source_snapshot._social_revision_dispatch={revision:nonce,purpose:'revision_awaiting_validation'};
 next.source_snapshot._social_revision_request={targets:[...scope],note:request.note.trim(),parent:beforeRevision};
 next.status='draft';next.human_decision=null;next.human_note=null;next.decided_at=null;next.approved_at=null;
 return {id:String(current.id),expectedRevision:beforeRevision,expectedSnapshot:structuredClone(prior),expectedFacebook:current.facebook_caption,expectedInstagram:current.instagram_caption,expectedImage:current.image_url,candidate:next};
}

/** A single compare-and-swap is the reservation. Losing concurrent requests
 * return zero rows and MUST NOT send an email or open a replacement form.
 * No schema mutation and no change of source/date/platform states.
 */
export const revisionCompareAndSwapSql=`UPDATE cuisine_social.posts p SET
 source_snapshot=$3::jsonb || jsonb_build_object('_social_approval_history',
   COALESCE(p.source_snapshot->'_social_approval_history','[]'::jsonb) ||
   jsonb_build_array(to_jsonb(p)-'source_snapshot' || jsonb_build_object(
     'source_snapshot',p.source_snapshot-'_social_approval_history'))),
 facebook_caption=$4,instagram_caption=$5,image_url=$6,
 status='draft',human_decision=NULL,human_note=NULL,decided_at=NULL,
 approved_at=NULL,updated_at=NOW()
 WHERE id=$1::bigint AND status IN ('draft','revision_requested')
 AND fb_state='pending' AND ig_state='pending'
 AND facebook_post_id IS NULL AND instagram_container_id IS NULL AND instagram_post_id IS NULL
 AND publishing_started_at IS NULL AND published_at IS NULL
 AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$2
 AND source_snapshot=$7::jsonb
 AND facebook_caption=$8 AND instagram_caption=$9 AND image_url=$10
 AND approved_at IS NULL
 AND (($3::jsonb->>'_social_approval_revision') IS NOT NULL)
 AND (source_snapshot->>'id')=($3::jsonb->>'id')
 AND (source_snapshot->>'fingerprint')=($3::jsonb->>'fingerprint')
 RETURNING id,scheduled_date,source_snapshot,facebook_caption,instagram_caption,image_url;`;
export function revisionParameters(prepared){
 const {candidate:c}=prepared;
 return [prepared.id,prepared.expectedRevision,JSON.stringify(c.source_snapshot),c.facebook_caption,c.instagram_caption,c.image_url,JSON.stringify(prepared.expectedSnapshot),prepared.expectedFacebook,prepared.expectedInstagram,prepared.expectedImage];
}

