import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {runInNewContext} from 'node:vm';
import {completeSocialRevisions} from '../scripts/complete-social-revisions.mjs';
import {prepareRevisionDispatch} from '../scripts/prepare-social-revision-dispatch.mjs';
const live=prepareRevisionDispatch(JSON.parse(fs.readFileSync(new URL('../automation/n8n/01-drafts-email-approval.json',import.meta.url))));
const url='https://www.cuisine-du-cambodge.com/recettes/fixture/';
const source={id:'recette:fixture',fingerprint:'1234567890abcdef',url,facts:['Verified fixture fact.'],socialRights:{approved:true,generated:true,sha256:'a'.repeat(64),originalSha256:'b'.repeat(64),author:'Fixture',license:'CC0 1.0',original:'https://example.invalid/fixture.jpg',adaptation:'Fixture',credit:'Photo Fixture'}};
const profiles={'recette:fixture':{fingerprint:source.fingerprint,options:[{facebook:'Reviewed Facebook one',instagram:'Reviewed Instagram one',facts:source.facts},{facebook:'Reviewed Facebook two',instagram:'Reviewed Instagram two',facts:source.facts}]}};
const image={sourceId:source.id,fingerprint:source.fingerprint,imageUrl:'https://www.cuisine-du-cambodge.com/social-assets/fixture-alternative.jpg',rights:{...source.socialRights,original:'https://example.invalid/fixture-alternative.jpg',sha256:'c'.repeat(64),originalSha256:'d'.repeat(64)}};
const graph=alts=>completeSocialRevisions(live,{profilesOverride:profiles,alternatives:alts??{}});
const execute=(w,name,input,refs={},runIndex=0)=>{
 const node=w.nodes.find(n=>n.name===name);assert.ok(node,name);
 return JSON.parse(JSON.stringify(runInNewContext('(function(){'+node.parameters.jsCode+'})()',{$input:{first:()=>({json:input})},$:name=>({last:()=>{assert.ok(refs[name],name);return {json:refs[name]}}}),$execution:{id:'fixture-execution-001'},$runIndex:runIndex,console,Date},{timeout:2000})));
};
const current=(targets=['facebook'],extra={})=>({id:'12',source_id:source.id,source_fingerprint:source.fingerprint,source_snapshot:{...structuredClone(source),_social_revision_pending:{expectedRevision:'initial',targets,note:'Fixture request',...extra}},status:'revision_requested',human_decision:'revision_requested',fb_state:'pending',ig_state:'pending',facebook_caption:'Initial Facebook\n\n'+url,instagram_caption:'Initial Instagram\n\n'+url,image_url:'https://www.cuisine-du-cambodge.com/social-assets/fixture-original.jpg'});
for(const target of ['facebook','instagram'])test('manual '+target+' revision preserves untargeted copy and rights',()=>{
 const p=current([target],{[target+'_caption']:'Owner corrected '+target});const result=execute(graph(),'Préparer la correction ciblée',p)[0].json;assert.equal(result.kind,'prepared');const a=result.parameters;
 assert.equal(a[target==='facebook'?4:3],p[target==='facebook'?'instagram_caption':'facebook_caption']);assert.equal(a[5],p.image_url);assert.deepEqual(JSON.parse(a[2]).socialRights,p.source_snapshot.socialRights);assert.ok(a[target==='facebook'?3:4].includes(url));
});
test('both captions produce one new unapproved revision',()=>{
 const r=execute(graph(),'Préparer la correction ciblée',current(['facebook','instagram'],{facebook_caption:'New Facebook',instagram_caption:'New Instagram'}))[0].json;assert.equal(r.kind,'prepared');const s=JSON.parse(r.parameters[2]);assert.match(s._social_approval_revision,/^revision-fixture-execution/);assert.ok(!s._social_approval_seal);
});
test('preparation preserves the exact snapshot and raw human request used by compare-and-swap',()=>{
 const p=current(['facebook'],{facebook_caption:'Owner edited opening'}),before=structuredClone(p);
 const r=execute(graph(),'Préparer la correction ciblée',p)[0].json;assert.equal(r.kind,'prepared');assert.deepEqual(p,before);assert.deepEqual(JSON.parse(r.parameters[6]),before.source_snapshot);
});
for(const target of ['facebook','instagram'])test('automatic '+target+' revision uses only reviewed matching facts',()=>{
 const p=current([target]);const r=execute(graph(),'Préparer la correction ciblée',p)[0].json;assert.equal(r.kind,'prepared');assert.ok(r.parameters[target==='facebook'?3:4].startsWith('Reviewed '+(target==='facebook'?'Facebook':'Instagram')));
});
test('successive requests use latest nonce and keep prior version metadata',()=>{
 const first=execute(graph(),'Préparer la correction ciblée',current(['facebook']))[0].json.parameters;
 const p=current(['instagram']);p.source_snapshot={...JSON.parse(first[2]),_social_revision_pending:{expectedRevision:JSON.parse(first[2])._social_approval_revision,targets:['instagram'],note:'Second request'}};p.facebook_caption=first[3];
 const second=execute(graph(),'Préparer la correction ciblée',p,{},1)[0].json.parameters;assert.equal(second[3],first[3]);assert.notEqual(JSON.parse(second[2])._social_approval_revision,JSON.parse(first[2])._social_approval_revision);
});
test('qualified alternative is selected through the verification branch',()=>assert.equal(execute(graph({[source.id]:[image]}),'Préparer la correction ciblée',current(['image']))[0].json.kind,'image'));
test('JPEG signature is read before Crypto removes the binary on both download paths',async()=>{
 const w=graph();
 for(const [download,magic,hash] of [['Télécharger le visuel alternatif','Contrôler la signature JPEG publique','Empreinte du visuel alternatif'],['Télécharger le JPEG de diffusion alternatif','Contrôler la signature JPEG de diffusion','Empreinte du JPEG de diffusion alternatif']]){
  assert.equal(w.connections[download].main[0][0].node,magic);assert.equal(w.connections[magic].main[0][0].node,hash);
  const js=w.nodes.find(n=>n.name===magic).parameters.jsCode;
  for(const [bytes,expected] of [[Buffer.from([255,216,1,2,255,217]),true],[Buffer.from('<html>error</html>'),false]]){
   const run=runInNewContext('(async function(){'+js+'})',{$input:{first:()=>({json:{},binary:{data:{id:'fixture'}}})}});
   const result=await run.call({helpers:{getBinaryDataBuffer:async()=>bytes}});assert.equal(result[0].json.jpegVerified,expected);assert.ok(result[0].binary);
  }
 }
});
test('a matching hash cannot admit a non-JPEG or a different diffusion copy',()=>{
 const w=graph(),d={image,current:current(['image']),request:current(['image']).source_snapshot._social_revision_pending,candidateIndex:0,publicSha256:image.rights.sha256};
 for(const input of [{assetSha256:image.rights.sha256,jpegVerified:false},{assetSha256:'e'.repeat(64),jpegVerified:true}])assert.equal(execute(w,'Valider le visuel alternatif',input,{'Vérifier le JPEG public alternatif':d})[0].json.kind,'next_image');
});
test('verified image prepares a revision in the installed sandbox without a global URL',()=>{
 const p=current(['image']),d={image,current:p,request:p.source_snapshot._social_revision_pending,candidateIndex:0,publicSha256:image.rights.sha256};
 const result=execute(graph(),'Valider le visuel alternatif',{assetSha256:image.rights.sha256,jpegVerified:true},{'Vérifier le JPEG public alternatif':d})[0].json;assert.equal(result.kind,'prepared');assert.equal(result.parameters[5],image.imageUrl);
});
test('missing alternative yields an owner notice instead of publication',()=>assert.equal(execute(graph(),'Préparer la correction ciblée',current(['image']))[0].json.reason,'no_qualified_alternative_image'));
test('previously refused original is not chosen under another crop or URL',()=>{
 const q=structuredClone(image);q.rights.originalSha256=source.socialRights.originalSha256;assert.equal(execute(graph({[source.id]:[q]}),'Préparer la correction ciblée',current(['image']))[0].json.kind,'blocked');
});
test('a visual requiring unqualified caption attribution is blocked',()=>{
 const q=structuredClone(image);q.rights.generated=false;q.rights.license='CC BY-SA 4.0';assert.equal(execute(graph({[source.id]:[q]}),'Préparer la correction ciblée',current(['image']))[0].json.kind,'blocked');
});
for(const text of ['Photo Fixture','Wikimedia Commons','https://creativecommons.org/licenses/by/4.0/'])test('photo credit input is never returned as a social caption: '+text,()=>assert.equal(execute(graph(),'Préparer la correction ciblée',current(['facebook'],{facebook_caption:text}))[0].json.kind,'blocked'));
test('credit cleanup includes an untargeted legacy caption without changing its prose',()=>{
 const p=current(['facebook'],{facebook_caption:'New opening'});p.instagram_caption+='\n\nPhoto Fixture';const r=execute(graph(),'Préparer la correction ciblée',p)[0].json;assert.equal(r.kind,'prepared');assert.equal(r.parameters[4],'Initial Instagram\n\n'+url);
});
const classify=(response,count=1,age=0,index=0)=>execute(graph(),'Contrôler acceptation Resend',response,{'Préparer envoi stable':{id:'12',revision:'r1',body:'immutable body',key:'immutable key',marker:'_social_validation_delivery',reservedAt:new Date(Date.now()-age).toISOString()},'Réserver tentative d’envoi':{attempts:count}},index)[0].json;
test('Resend acceptance requires a successful status and provider identifier',()=>{
 assert.equal(classify({statusCode:200,body:'{"id":"fixture-provider-id"}'}).sent,true);assert.equal(classify({statusCode:400,body:{id:'fixture-provider-id'}}).sent,false);assert.equal(classify({statusCode:200,body:'{}'}).sent,false);
});
test('installed HTTP text output is parsed from data, including a serialized readable body',()=>{
 const body=JSON.stringify({id:'fixture-provider-id'});assert.equal(classify({statusCode:200,data:body}).sent,true);
 const bytes=[...Buffer.from(body)];assert.equal(classify({statusCode:200,data:JSON.stringify({_readableState:{buffer:[bytes],length:bytes.length}})}).sent,true);
 assert.equal(classify({statusCode:200,data:JSON.stringify({id:'fixture-provider-id',error:{code:1}})}).sent,false);
});
test('transient failure retries same immutable body and key once',()=>{
 const r=classify({statusCode:503,body:'{}'});assert.equal(r.retry,true);assert.equal(r.body,'immutable body');assert.equal(r.key,'immutable key');assert.equal(classify({statusCode:503,body:'{}'},2).retry,false);
});
test('permanent rejection and expired provider window never retry',()=>{
 assert.equal(classify({statusCode:401,body:'{}'}).retry,false);assert.equal(classify({statusCode:503,body:'{}'},1,25*3600000).retry,false);
});
test('retry budget belongs to the current delivery, including successive revisions',()=>assert.equal(classify({statusCode:503,body:'{}'},1,0,20).retry,true));
test('generic builder preserves the daily schedule, generator and existing credential references',()=>{
 const w=graph();for(const n of live.nodes){const x=w.nodes.find(q=>q.id===n.id);assert.ok(x);assert.deepEqual(x.credentials,n.credentials);if(n.type==='n8n-nodes-base.scheduleTrigger'||n.name==='Rédiger via Llama sur Ollama')assert.deepEqual(x,n)}assert.deepEqual(w.settings,live.settings);
});
test('a genuine 72-hour expiry rejects while a missing nonce on a fresh form remains stale',()=>{
 const w=graph(),form={id:'12',approval_revision:'r1',source:{_social_validation_delivery:{reserved_at:new Date(Date.now()-73*3600000).toISOString()}}};
 const expired=execute(w,'Interpréter la décision',{}, {'Préparer le formulaire courant':form})[0].json;assert.equal(expired.decision,'rejected');assert.equal(expired.approvalRevision,'r1');
 form.source._social_validation_delivery.reserved_at=new Date().toISOString();assert.equal(execute(w,'Interpréter la décision',{}, {'Préparer le formulaire courant':form})[0].json.stale,true);
});

test('validation mail rejects legacy recipe photos and mismatched versions even on resends',()=>{
 const w=graph(),id='recette:samla-mchou-yuon';
 const r=JSON.parse(fs.readFileSync(new URL('../automation/n8n/social-rights-registry.json',import.meta.url))).rights[id];
 const form={id:'27',approval_revision:'r2',imageUrl:'https://www.cuisine-du-cambodge.com/social-assets/recette-samla-mchou-yuon-'+r.assetVersion+'.jpg',
   source:{id,socialRights:{...r,approved:true},_social_validation_delivery:{reserved_at:'2026-12-28T07:00:00Z'}}};
 const send=f=>execute(w,'Préparer envoi stable',{}, {'Préparer le formulaire courant':f});
 assert.ok(JSON.parse(send(form)[0].json.body).text.includes(form.imageUrl));
 assert.throws(()=>send({...form,imageUrl:form.imageUrl.replace(r.assetVersion,'v20261218')}),/validation_recipe_card_required/);
 for(const patch of [{path:'/images/cuisine/old.webp'},{sha256:'0'.repeat(64)},{assetLayout:'square'},{recipeCardFingerprint:null}]){
  const copy=structuredClone(form);
  Object.assign(copy.source.socialRights,patch);
  assert.throws(()=>send(copy),/validation_recipe_card_required/);
 }
});
