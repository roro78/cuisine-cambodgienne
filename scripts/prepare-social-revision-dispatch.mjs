/** Existing 01 only: owner CLI dispatch of an already-versioned revision.
 * No new public webhook, credential, table or automatic content generation.
 */
import {prepareAndroidRevisions} from './prepare-social-android-revisions.mjs';
export const revisionDispatchSql=`SELECT id,scheduled_date,source_snapshot,facebook_caption,instagram_caption,image_url
FROM cuisine_social.posts
WHERE status='draft' AND human_decision IS NULL AND approved_at IS NULL
AND fb_state='pending' AND ig_state='pending'
AND facebook_post_id IS NULL AND instagram_container_id IS NULL AND instagram_post_id IS NULL
AND publishing_started_at IS NULL AND published_at IS NULL
AND source_snapshot->'_social_revision_dispatch'->>'revision'=source_snapshot->>'_social_approval_revision'
AND NOT (source_snapshot ? '_social_validation_delivery')
AND source_snapshot->'socialRights'->'approved'='true'::jsonb
ORDER BY id LIMIT 1;`;
export function prepareRevisionDispatch(live){
 const w=prepareAndroidRevisions(live);
 const get=name=>w.nodes.find(n=>n.name===name);
 const form=get('Préparer le formulaire courant');
 form.parameters.jsCode=form.parameters.jsCode.replace(
  "const initial=$('Vérifier et cadrer les textes').first().json;",
  "let initial={};try{initial=$('Vérifier et cadrer les textes').first().json;}catch{}\nif(!saved.source_snapshot&&!initial.source)throw Error('revision_source_missing');"
 ).replace('...initial,id:saved.id,source,','...initial,scheduledDate:saved.scheduled_date??initial.scheduledDate,id:saved.id,source,');
 const revision=get('Préparer la correction ciblée');
 revision.parameters.jsCode=revision.parameters.jsCode.replace(
  "const options=$('Choisir un contenu original').first().json.editorialOptions??[];",
  "let options=[];try{options=$('Choisir un contenu original').first().json.editorialOptions??[];}catch{}"
 );
 // Credits remain in private rights metadata; never in either social caption.
 const manual={id:'cdc-owner-revision-dispatch',name:'Renvoyer une révision réservée',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,480],parameters:{}};
 const query=structuredClone(get('Enregistrer le brouillon'));
 Object.assign(query,{id:'cdc-read-revision-dispatch',name:'Lire une révision à renvoyer',position:[240,480],alwaysOutputData:false});
 query.parameters={operation:'executeQuery',query:revisionDispatchSql,options:{}};
 // n8n CLI chooses the first eligible trigger. Preserve original relative
 // ordering while making this owner-only entry unambiguous for CLI dispatch.
 w.nodes.unshift(manual,query);
 w.connections[manual.name]={main:[[{node:query.name,type:'main',index:0}]]};
 w.connections[query.name]={main:[[{node:'Réserver l’envoi de validation',type:'main',index:0}]]};
 return w;
}
