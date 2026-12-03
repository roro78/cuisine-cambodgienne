import {test} from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import {runInNewContext} from 'node:vm';
import {prepareRevisionDispatch,revisionDispatchSql} from '../scripts/prepare-social-revision-dispatch.mjs';
import {prepareSocialRevision} from '../scripts/social-revision-contract.mjs';
const original=JSON.parse(fs.readFileSync(new URL('../automation/n8n/01-drafts-email-approval.json',import.meta.url)));
const source={id:'recette:fixture',fingerprint:'1234567890abcdef',url:'https://www.cuisine-du-cambodge.com/recettes/fixture/',socialRights:{approved:true,generated:true,sha256:'a'.repeat(64),credit:'Fixture'}};
const current={id:'12',source_id:source.id,source_fingerprint:source.fingerprint,source_snapshot:source,status:'revision_requested',human_decision:'revision_requested',fb_state:'pending',ig_state:'pending',facebook_caption:'Facebook '+source.url,instagram_caption:'Instagram '+source.url,image_url:'https://www.cuisine-du-cambodge.com/social-assets/recette-fixture.jpg'};
const request={expectedRevision:'initial',targets:['facebook','instagram'],note:'Owner resend',facebook_caption:current.facebook_caption,instagram_caption:current.instagram_caption};
test('ordinary correction still rejects unchanged captions',()=>assert.throws(()=>prepareSocialRevision(current,request,{nonce:'fixture-next-001'}),/revision_unchanged/));
test('explicit owner reapproval creates new nonce without changing content or rights',()=>{
 const next=prepareSocialRevision(current,request,{nonce:'fixture-next-001',allowUnchanged:true});
 for(const k of ['facebook_caption','instagram_caption','image_url'])assert.equal(next.candidate[k],current[k]);
 assert.deepEqual(next.candidate.source_snapshot.socialRights,current.source_snapshot.socialRights);
 assert.equal(next.candidate.source_snapshot._social_approval_revision,'fixture-next-001');assert.equal(next.candidate.status,'draft');assert.equal(next.candidate.approved_at,null);
});
test('owner reapproval cannot bypass publication or a stale nonce',()=>{
 for(const mutation of [{status:'approved'},{fb_state:'published'},{instagram_container_id:'12345'},{approved_at:'2035-01-01'}])assert.throws(()=>prepareSocialRevision({...current,...mutation},request,{nonce:'fixture-next-001',allowUnchanged:true}),/revision_publication_started/);
 assert.throws(()=>prepareSocialRevision(current,{...request,expectedRevision:'old'},{nonce:'fixture-next-001',allowUnchanged:true}),/revision_stale/);
});
test('dispatch adds no external webhook or credential and preserves daily selection',()=>{
 const w=prepareRevisionDispatch(original);assert.equal(w.nodes.length,original.nodes.length+7);
 assert.equal(w.nodes[0].type,'n8n-nodes-base.manualTrigger');
 const newNodes=w.nodes.filter(n=>!original.nodes.some(x=>x.id===n.id));
 assert.equal(newNodes.filter(n=>n.type==='n8n-nodes-base.manualTrigger').length,1);assert.ok(!newNodes.some(n=>n.type==='n8n-nodes-base.webhook'));
 for(const n of original.nodes)if(n.type==='n8n-nodes-base.scheduleTrigger')assert.deepEqual(w.nodes.find(x=>x.id===n.id),n);
 assert.match(revisionDispatchSql,/NOT \(source_snapshot \? '_social_validation_delivery'\)/);assert.match(revisionDispatchSql,/_social_revision_dispatch/);
 assert.ok(!/UPDATE|INSERT|DELETE|TRUNCATE/.test(revisionDispatchSql));
});
test('dispatch form reads saved fields without executing catalogue or model',()=>{
 const w=prepareRevisionDispatch(original);const code=w.nodes.find(n=>n.name==='Préparer le formulaire courant').parameters.jsCode;
 const saved={id:'12',scheduled_date:'2035-01-01',source_snapshot:{...source,_social_approval_revision:'fixture-next-001'},facebook_caption:current.facebook_caption,instagram_caption:current.instagram_caption,image_url:current.image_url};
 const out=runInNewContext('(function(){'+code+'})()',{$input:{first:()=>({json:saved})},$:()=>{throw Error('node not executed')}})[0].json;
 assert.equal(out.id,'12');assert.equal(out.approval_revision,'fixture-next-001');assert.equal(out.instagramCaption,saved.instagram_caption);assert.equal(out.scheduledDate,'2035-01-01');
});
