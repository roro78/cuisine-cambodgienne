/** Complete shared 01 graph. Offline builder: no API, mail or DB writes. */
import {guardRecipeMail} from './guard-social-recipe-mail.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {prepareRevisionDispatch} from './prepare-social-revision-dispatch.mjs';
export const ACK_SQL=`UPDATE cuisine_social.posts SET source_snapshot=jsonb_set(source_snapshot,ARRAY[$5::text],(source_snapshot->$5::text)||jsonb_build_object('status','accepted','provider_id',$4::text,'sent_at',NOW())),updated_at=NOW()
WHERE id=$1::bigint AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$2 AND source_snapshot->$5::text->>'execution'=$3
AND $5 IN ('_social_validation_delivery','_social_revision_block_notice') AND fb_state='pending' AND ig_state='pending' AND approved_at IS NULL
RETURNING id,($5='_social_validation_delivery') AS validation_form;`;
export const NOTICE_SQL=`UPDATE cuisine_social.posts SET source_snapshot=source_snapshot||jsonb_build_object('_social_revision_block_notice',jsonb_build_object('revision',$2::text,'execution',$3::text,'reason',$4::text,'reserved_at',NOW())),updated_at=NOW()
WHERE id=$1::bigint AND status='revision_requested' AND human_decision='revision_requested' AND approved_at IS NULL
AND fb_state='pending' AND ig_state='pending' AND facebook_post_id IS NULL AND instagram_container_id IS NULL AND instagram_post_id IS NULL
AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$2 AND NOT(source_snapshot ? '_social_revision_block_notice')
RETURNING *,true AS notification;`;
export const ATTEMPT_SQL=`UPDATE cuisine_social.posts SET source_snapshot=jsonb_set(source_snapshot,ARRAY[$4::text],(source_snapshot->$4::text)||jsonb_build_object('attempts',COALESCE((source_snapshot->$4::text->>'attempts')::int,0)+1,'body_hash',encode(sha256(convert_to($5::text,'UTF8')),'hex'))),updated_at=NOW()
WHERE id=$1::bigint AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$2 AND source_snapshot->$4::text->>'execution'=$3
AND $4 IN ('_social_validation_delivery','_social_revision_block_notice') AND approved_at IS NULL AND fb_state='pending' AND ig_state='pending'
AND ((source_snapshot->$4::text->>'attempts') IS NULL OR ((source_snapshot->$4::text->>'attempts')::int=1 AND source_snapshot->$4::text->>'status'='retry_ready' AND source_snapshot->$4::text->>'body_hash'=encode(sha256(convert_to($5::text,'UTF8')),'hex') AND (source_snapshot->$4::text->>'reserved_at')::timestamptz>NOW()-INTERVAL '23 hours'))
RETURNING id,(source_snapshot->$4::text->>'attempts')::int AS attempts;`;
export function extractProfiles(w){
 const s=w.nodes.find(n=>n.name==='Choisir un contenu original').parameters.jsCode;
 const start=s.indexOf('const profiles = ');assert.ok(start>=0,'reviewed_profiles_missing');
 const i=start+'const profiles = '.length,end=s.indexOf('\n};',i);assert.ok(end>i);
 return JSON.parse(s.slice(i,end+2));
}
export function completeSocialRevisions(original,{alternatives={},profilesOverride=null}={}){
 const w=original.nodes.some(n=>n.name==='Préparer le formulaire courant')?structuredClone(original):prepareRevisionDispatch(original);
 const get=name=>{const n=w.nodes.find(n=>n.name===name);assert.ok(n,name);return n};
 assert.ok(!w.nodes.some(n=>n.name==='Préparer envoi stable'),'already_completed');
 // Integrate the already-received no-credit patch when building from the
 // public predecessor; an already-patched LIVE generator stays byte-identical.
 const formatter=get('Vérifier et cadrer les textes');
 if(!/\bfbCredit\s*=\s*''/.test(formatter.parameters.jsCode)){
  const s=formatter.parameters.jsCode,start=s.search(/const rights\s*=\s*source[.]socialRights\s*;/),end=s.indexOf('const input=',start);
  assert.ok(start>=0&&end>start,'unknown_photo_credit_predecessor');
  formatter.parameters.jsCode=s.slice(0,start)+"const fbCredit = '';\nconst publicCredit = '';\nconst fbTail='\\n\\n'+pageUrl;\nconst igTail='\\n\\n'+pageUrl;\n"+s.slice(end);
 }
 const decision=get('Interpréter la décision');
 const stale="if(submitted!==saved.approval_revision)return [{json:{stale:true}}];";
 assert.ok(decision.parameters.jsCode.includes(stale),'unknown_nonce_guard');
 decision.parameters.jsCode=decision.parameters.jsCode.replace(stale,`if(submitted!==saved.approval_revision){const hasDecision=String(body?.Decision??'').trim().length>0;const age=Date.now()-Date.parse(saved.source?._social_validation_delivery?.reserved_at);if(!submitted&&!hasDecision&&Number.isFinite(age)&&age>=72*3600000)return [{json:{id:saved.id,decision:'rejected',note:'Formulaire expiré après 72 heures.',approvalRevision:saved.approval_revision,revisionRequest:null,stale:false}}];return [{json:{stale:true}}];}`);
 const code=(id,name,jsCode,position=[0,800])=>({id,name,type:'n8n-nodes-base.code',typeVersion:2,position,parameters:{jsCode}});
 const pg=(id,name,sql,replacement)=>{const n=structuredClone(get('Enregistrer le brouillon'));Object.assign(n,{id,name,position:[500,800],alwaysOutputData:false});n.parameters={operation:'executeQuery',query:sql,options:{queryReplacement:replacement}};return n};
 const branch=(id,name,expr)=>{const n=structuredClone(get('Formulaire actuel ?'));Object.assign(n,{id,name,position:[900,800]});n.parameters.conditions.conditions[0].leftValue=expr;return n};
 const edge=n=>({node:n,type:'main',index:0}),connect=(a,b)=>w.connections[a]={main:[[edge(b)]]};
 const contract=fs.readFileSync(new URL('./social-revision-contract.mjs',import.meta.url),'utf8').replace(/^import .*?;\r?\n/m,'').replaceAll('export ','');
 const profiles=profilesOverride??extractProfiles(w),persist=get('Persister la décision humaine');
 assert.ok(persist.parameters.query.endsWith('RETURNING id,status,human_note'));
 persist.parameters.query=persist.parameters.query.replace('ELSE source_snapshot END, updated_at',"ELSE CASE WHEN $1='revision_requested' THEN source_snapshot||jsonb_build_object('_social_revision_pending',$5::jsonb) ELSE source_snapshot END END, updated_at").replace('RETURNING id,status,human_note','RETURNING *');
 assert.ok(persist.parameters.query.includes('_social_revision_pending'));
 persist.parameters.options.queryReplacement='={{[$json.decision,$json.note,$json.id,$json.approvalRevision,JSON.stringify($json.revisionRequest)]}}';
 const prepare=get('Préparer la correction ciblée');
 prepare.parameters.jsCode=`const structuredClone=x=>JSON.parse(JSON.stringify(x));
const current=structuredClone($input.first().json);if(current.status!=='revision_requested')return [];
const pendingRequest=current.source_snapshot._social_revision_pending;if(!pendingRequest)throw Error('revision_request_missing');const request=structuredClone(pendingRequest);
const profiles=${JSON.stringify(profiles)},alternatives=${JSON.stringify(alternatives)};
const before=current.source_snapshot._social_approval_revision??'initial';
const blocked=reason=>[{json:{kind:'blocked',id:current.id,revision:before,reason}}];
if(request.expectedRevision!==before)return [];
if(request.targets.includes('image')){
 const used=[current,...(current.source_snapshot._social_approval_history??[])];
 const images=(alternatives[current.source_id]??[]).filter(q=>q.sourceId===current.source_id&&q.fingerprint===current.source_fingerprint&&q.rights?.approved===true&&/^[a-f0-9]{64}$/.test(q.rights.sha256??'')&&/^[a-f0-9]{64}$/.test(q.rights.originalSha256??'')&&['author','license','original','adaptation','credit'].every(k=>typeof q.rights[k]==='string'&&q.rights[k].trim())&&(q.rights.generated===true||q.rights.license==='CC0 1.0'||q.rights.captionCreditRequired===false||q.rights.attributionOnSiteQualified===true)&&!used.some(p=>p.image_url===q.imageUrl||p.source_snapshot?.socialRights?.sha256===q.rights.sha256||p.source_snapshot?.socialRights?.originalSha256===q.rights.originalSha256||p.source_snapshot?.socialRights?.original===q.rights.original)&&/^https:\\/\\/www\\.cuisine-du-cambodge\\.com\\/social-assets\\/[a-z0-9-]+[.]jpg$/.test(q.imageUrl));
 if(!images.length)return blocked('no_qualified_alternative_image');
 return [{json:{kind:'image',current,request,images,candidateIndex:0,image:images[0],imageUrl:images[0].imageUrl}}];
}
const profile=profiles[current.source_id];
for(const target of request.targets){
 const field=target+'_caption';
 if(!request[field]){
  const options=profile?.fingerprint===current.source_fingerprint?profile.options:[];
  const chosen=options.find(o=>typeof o[target]==='string'&&!current[field].startsWith(o[target])&&o.facts.every(f=>(current.source_snapshot.facts??[]).includes(f)));
  if(!chosen)return blocked('no_reviewed_editorial_alternative');
  request[field]=chosen[target];
 }
 const link=current.source_snapshot.url;if(!request[field].includes(link))request[field]+='\\n\\n'+link;
}
try{const parameters=(()=>{${contract}\nreturn revisionParameters(prepareSocialRevision(current,request,{nonce:'revision-'+$execution.id+'-text-'+$runIndex}));})();return [{json:{kind:'prepared',parameters}}];}catch(e){if(/revision_photo_credit_remaining|revision_caption|revision_outside_scope/.test(e.message))return blocked('caption_requires_owner_correction');throw e;}`;
 const imageSwitch=branch('cdc-revision-image-switch','Correction de visuel ?',"={{$json.kind === 'image'}}");
 const readySwitch=branch('cdc-revision-ready-switch','Correction réalisable ?',"={{$json.kind === 'prepared'}}");
 const selectImage=code('cdc-revision-image-select','Choisir un visuel admissible',"const d=$input.first().json;const i=d.candidateIndex??0;if(!Array.isArray(d.images)||i>=d.images.length)return [{json:{kind:'blocked',id:d.current.id,revision:d.request.expectedRevision,reason:'no_qualified_alternative_image'}}];const image=d.images[i];return [{json:{...d,kind:'image',image,imageUrl:image.imageUrl,transportUrl:'https://n8n.orvekio.com/cdc-social-media/sha256/'+image.rights.sha256+'.jpg'}}];");
 const hasImage=branch('cdc-revision-has-image','Visuel à vérifier ?',"={{$json.kind === 'image'}}");
 const download=structuredClone(get('Télécharger le JPEG à vérifier')); // exact existing node type/config
 Object.assign(download,{id:'cdc-revision-image-download',name:'Télécharger le visuel alternatif',position:[1100,800],onError:'continueErrorOutput',retryOnFail:false});
 download.parameters.url='={{$json.imageUrl}}';
 const crypto=structuredClone(w.nodes.find(n=>n.type==='n8n-nodes-base.crypto'));assert.ok(crypto);
 Object.assign(crypto,{id:'cdc-revision-image-sha',name:'Empreinte du visuel alternatif',position:[1300,800]});
 const jpegCheck="let jpeg=false;try{const bytes=await this.helpers.getBinaryDataBuffer(0,'data');jpeg=bytes.length>4&&bytes[0]===255&&bytes[1]===216&&bytes.at(-2)===255&&bytes.at(-1)===217;}catch{}";
 // Crypto v2 intentionally removes the hashed binary. Read the file signature
 // before hashing and carry only that boolean through its JSON output.
 const publicMagic=code('cdc-revision-public-magic','Contrôler la signature JPEG publique',`const item=$input.first();${jpegCheck}return [{...item,json:{...item.json,jpegVerified:jpeg}}];`);
 const mirrorMagic=code('cdc-revision-mirror-magic','Contrôler la signature JPEG de diffusion',publicMagic.parameters.jsCode);
 const publicImage=code('cdc-revision-public-image-check','Vérifier le JPEG public alternatif',`const d=$('Choisir un visuel admissible').last().json;const observed=$input.first().json.assetSha256;const jpeg=$input.first().json.jpegVerified===true;if(!jpeg||observed!==d.image.rights.sha256)return [{json:{...d,kind:'next_image',candidateIndex:d.candidateIndex+1}}];return [{json:{...d,kind:'public_verified',publicSha256:observed}}];`);
 const publicGood=branch('cdc-revision-public-good','JPEG public vérifié ?',"={{$json.kind === 'public_verified'}}");
 const mirror=structuredClone(download);Object.assign(mirror,{id:'cdc-revision-image-mirror-download',name:'Télécharger le JPEG de diffusion alternatif'});mirror.parameters.url='={{$json.transportUrl}}';
 const mirrorSha=structuredClone(crypto);Object.assign(mirrorSha,{id:'cdc-revision-image-mirror-sha',name:'Empreinte du JPEG de diffusion alternatif'});
 const finishImage=code('cdc-revision-image-finish','Valider le visuel alternatif',`const structuredClone=x=>JSON.parse(JSON.stringify(x));const data=$('Vérifier le JPEG public alternatif').last().json;const observed=$input.first().json.assetSha256;const jpeg=$input.first().json.jpegVerified===true;const q={...data.image,verifiedSha256:observed};if(!jpeg||observed!==q.rights.sha256||observed!==data.publicSha256)return [{json:{...data,kind:'next_image',candidateIndex:data.candidateIndex+1}}];const parameters=(()=>{${contract}\nreturn revisionParameters(prepareSocialRevision(data.current,data.request,{qualifiedImage:q,nonce:'revision-'+$execution.id+'-image-'+$runIndex}));})();return [{json:{kind:'prepared',parameters}}];`);
 const finalGood=branch('cdc-revision-final-image-good','Visuel alternatif vérifié ?',"={{$json.kind === 'prepared'}}");
 const imageError=code('cdc-image-read-error','Signaler le visuel inaccessible',"const d=$('Choisir un visuel admissible').last().json;return [{json:{...d,kind:'next_image',candidateIndex:d.candidateIndex+1}}];");
 const reserveNotice=pg('cdc-reserve-revision-notice','Réserver avis de correction',NOTICE_SQL,"={{[$json.id,$json.revision,String($execution.id),$json.reason]}}");
 const mail=get('Envoyer la demande de validation Resend');
 const oldBody=mail.parameters.body;assert.ok(oldBody.startsWith('={{JSON.stringify('));
 const stable=code('cdc-stable-validation-mail','Préparer envoi stable',`const input=$input.first().json;const form=$('Préparer le formulaire courant').last().json;const body=JSON.parse(${oldBody.slice(3,-2)});const notification=input.notification===true;const reason=input.source_snapshot?._social_revision_block_notice?.reason;let key='cuisine-social-validation-'+form.id+'-'+form.approval_revision;if(notification){body.subject='[Cuisine du Cambodge] Correction en attente';body.text='Votre demande est enregistrée. Aucune publication ne sera effectuée. '+(reason==='no_qualified_alternative_image'?'Aucun autre visuel aux droits qualifiés et distinct des visuels refusés n’est disponible.':'La correction nécessite une proposition éditoriale admissible.');key='cuisine-social-correction-notice-'+input.id+'-'+form.approval_revision;}return [{json:{body:JSON.stringify(body),key,id:form.id,revision:form.approval_revision,marker:notification?'_social_revision_block_notice':'_social_validation_delivery',reservedAt:notification?input.source_snapshot._social_revision_block_notice.reserved_at:form.source._social_validation_delivery.reserved_at}}];`);
 mail.parameters.body="={{$('Préparer envoi stable').last().json.body}}";
 mail.parameters.headerParameters.parameters.find(h=>h.name==='Idempotency-Key').value="={{$('Préparer envoi stable').last().json.key}}";
 mail.parameters.options={...mail.parameters.options,timeout:15000,response:{response:{fullResponse:true,neverError:true,responseFormat:'json'}},redirect:{redirect:{followRedirects:false}}};mail.onError='continueErrorOutput';mail.retryOnFail=false;
 const attempt=pg('cdc-reserve-mail-attempt','Réserver tentative d’envoi',ATTEMPT_SQL,"={{[$('Préparer envoi stable').last().json.id,$('Préparer envoi stable').last().json.revision,String($execution.id),$('Préparer envoi stable').last().json.marker,$('Préparer envoi stable').last().json.body]}}");
 const classify=code('cdc-classify-validation-mail','Contrôler acceptation Resend',`let j=$input.first().json;const status=j.statusCode;let b=j.body??j.data??j;try{for(let depth=0;depth<4;depth++){if(typeof b==='string'){if(b.length>65536)throw Error('oversize_body');b=JSON.parse(b);continue;}if(b?._readableState){let a=[];const chunks=b._readableState.buffer;if(!Array.isArray(chunks)||chunks.length>256)throw Error('invalid_body');for(const c of chunks){const p=Array.isArray(c)?c:c?.data;if(!Array.isArray(p)||a.length+p.length>65536||!p.every(x=>Number.isInteger(x)&&x>=0&&x<=255))throw Error('invalid_body');a.push(...p);}if(typeof b._readableState.length==='number'&&b._readableState.length!==a.length)throw Error('invalid_body');b=JSON.parse(String.fromCharCode(...a));continue;}break;}}catch{b=null;}const sent=Number.isInteger(status)&&status>=200&&status<300&&typeof b?.id==='string'&&!Object.hasOwn(b,'error')&&/^[a-zA-Z0-9_-]{8,100}$/.test(b.id);const stable=$('Préparer envoi stable').last().json;const count=$('Réserver tentative d’envoi').last().json.attempts;const age=Date.now()-Date.parse(stable.reservedAt);const within=Number.isFinite(age)&&age>=-60000&&age<23*3600000;const retry=!sent&&count===1&&within&&(status===undefined||status===429||status>=500||(status>=200&&status<300));return [{json:{...stable,sent,retry,providerId:sent?b.id:'',attempt:count}}];`);
 const sent=branch('cdc-validation-sent-switch','Validation acceptée ?',"={{$json.sent === true}}");
 const retry=branch('cdc-validation-retry-switch','Reprise idempotente possible ?',"={{$json.retry === true}}");
 const authorizeRetry=pg('cdc-authorize-validation-retry','Autoriser reprise sûre',`UPDATE cuisine_social.posts SET source_snapshot=jsonb_set(source_snapshot,ARRAY[$4::text],(source_snapshot->$4::text)||jsonb_build_object('status','retry_ready')),updated_at=NOW() WHERE id=$1::bigint AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$2 AND source_snapshot->$4::text->>'execution'=$3 AND (source_snapshot->$4::text->>'attempts')::int=1 AND COALESCE(source_snapshot->$4::text->>'status','reserved')='reserved' AND $4 IN ('_social_validation_delivery','_social_revision_block_notice') RETURNING id;`,"={{[$json.id,$json.revision,String($execution.id),$json.marker]}}");
 const pause={id:'cdc-validation-retry-wait',name:'Attendre avant reprise Resend',type:'n8n-nodes-base.wait',typeVersion:1.1,webhookId:'89873dfe-1ae3-4fe6-a9a8-a2ce5e38d8a0',position:[1500,1000],parameters:{resume:'timeInterval',amount:3,unit:'seconds'}};
 const ack=pg('cdc-validation-ack','Consigner acceptation de l’envoi',ACK_SQL,"={{[$json.id,$json.revision,String($execution.id),$json.providerId,$json.marker]}}");
 const toForm=branch('cdc-validation-form-switch','Ouvrir formulaire de validation ?',"={{$json.validation_form === true}}");
 const pending=pg('cdc-validation-pending','Conserver échec de l’envoi',`UPDATE cuisine_social.posts SET source_snapshot=jsonb_set(source_snapshot,ARRAY[$4::text],(source_snapshot->$4::text)||jsonb_build_object('status','pending_reconciliation','attempts',$5::int)),updated_at=NOW() WHERE id=$1::bigint AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$2 AND source_snapshot->$4::text->>'execution'=$3 AND $4 IN ('_social_validation_delivery','_social_revision_block_notice') RETURNING id;`,"={{[$json.id,$json.revision,String($execution.id),$json.marker,$json.attempt]}}");
 const stop=code('cdc-validation-stop','Signaler échec de l’envoi',"throw Error('validation_delivery_pending_reconciliation');");
 w.nodes.push(imageSwitch,readySwitch,selectImage,hasImage,download,publicMagic,crypto,publicImage,publicGood,mirror,mirrorMagic,mirrorSha,finishImage,finalGood,imageError,reserveNotice,stable,attempt,classify,sent,retry,authorizeRetry,pause,ack,toForm,pending,stop);
 connect(persist.name,prepare.name);connect(prepare.name,imageSwitch.name);
 w.connections[imageSwitch.name]={main:[[edge(selectImage.name)],[edge(readySwitch.name)]]};connect(selectImage.name,hasImage.name);w.connections[hasImage.name]={main:[[edge(download.name)],[edge(readySwitch.name)]]};
 w.connections[download.name]={main:[[edge(publicMagic.name)],[edge(imageError.name)]]};connect(publicMagic.name,crypto.name);connect(crypto.name,publicImage.name);connect(publicImage.name,publicGood.name);w.connections[publicGood.name]={main:[[edge(mirror.name)],[edge(selectImage.name)]]};w.connections[mirror.name]={main:[[edge(mirrorMagic.name)],[edge(imageError.name)]]};connect(mirrorMagic.name,mirrorSha.name);connect(mirrorSha.name,finishImage.name);connect(finishImage.name,finalGood.name);w.connections[finalGood.name]={main:[[edge(readySwitch.name)],[edge(selectImage.name)]]};connect(imageError.name,selectImage.name);
 w.connections[readySwitch.name]={main:[[edge('Réserver la version corrigée')],[edge(reserveNotice.name)]]};
 connect(reserveNotice.name,stable.name);connect('Préparer le formulaire courant',stable.name);connect(stable.name,attempt.name);connect(attempt.name,mail.name);
 w.connections[mail.name]={main:[[edge(classify.name)],[edge(classify.name)]]};connect(classify.name,sent.name);
 w.connections[sent.name]={main:[[edge(ack.name)],[edge(retry.name)]]};w.connections[retry.name]={main:[[edge(authorizeRetry.name)],[edge(pending.name)]]};connect(authorizeRetry.name,pause.name);connect(pause.name,attempt.name);connect(ack.name,toForm.name);w.connections[toForm.name]={main:[[edge('Attendre une décision via formulaire')],[]]};connect(pending.name,stop.name);
 const oldIds=new Set(original.nodes.map(n=>n.id));let layout=0;for(const n of w.nodes)if(!oldIds.has(n.id)){n.position=[3400+(layout%4)*300,500+Math.floor(layout/4)*220];layout++;}
 return guardRecipeMail(w);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [input,output,qualifiedAlternatives]=process.argv.slice(2);
 assert.ok(input&&output,'Usage: node scripts/complete-social-revisions.mjs live.json candidate.json [qualified-alternatives.json]');
 const alternatives=qualifiedAlternatives?JSON.parse(fs.readFileSync(qualifiedAlternatives,'utf8')):{};
 const w=completeSocialRevisions(JSON.parse(fs.readFileSync(input,'utf8')),{alternatives});
 fs.writeFileSync(output,JSON.stringify(w,null,2)+'\n');
 console.log('Candidate prepared offline:',w.nodes.length,'nodes');
}
