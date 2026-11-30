import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {prepareInstagramHandoff} from '../scripts/prepare-social-instagram-handoff.mjs';
const load=f=>JSON.parse(readFileSync(new URL('../automation/n8n/'+f,import.meta.url)));
const a=load('02-publish-approved.json'),b=load('03-reconcile-instagram.json');
const node=(w,name)=>w.nodes.find(n=>n.name===name);
const code=(w,name,rows)=>vm.runInNewContext('(function(){'+node(w,name).parameters.jsCode+'})()',{$input:{all:()=>rows.map(json=>({json}))}});
const row={id:'7',instagram_container_id:'123456',fb_state:'published',ig_state:'container_created'};
test('only a persisted container reaches the existing 03; call is internal and asynchronous',()=>{
 assert.equal(a.connections['Sauver le conteneur Instagram'].main[0][0].node,'Conteneur Instagram créé ?');
 assert.equal(a.connections['Conteneur Instagram créé ?'].main[0][0].node,'Préparer le traitement Instagram ciblé');
 assert.match(node(a,'Sauver le conteneur Instagram').parameters.query,/RETURNING id,fb_state,ig_state,instagram_container_id$/);
 const call=node(a,'Appeler le workflow 03 existant');
 assert.equal(call.type,'n8n-nodes-base.executeWorkflow');assert.equal(call.parameters.workflowId.value,'JGqZbuNzma9ZpD7H');
 assert.equal(call.parameters.options.waitForSubWorkflow,false);assert.equal(call.retryOnFail,undefined);
 assert.deepEqual(JSON.parse(JSON.stringify(code(a,'Préparer le traitement Instagram ciblé',[row]))),[{json:row}]);
});
test('both handoff guards reject invalid identity, multiple rows, and partial or ambiguous states',()=>{
 for(const [w,name] of [[a,'Préparer le traitement Instagram ciblé'],[b,'Valider le traitement ciblé']]){
  assert.equal(code(w,name,[]).length,0);assert.equal(code(w,name,[{success:true}]).length,0);
  for(const invalid of [{id:'0'},{id:'9223372036854775808'},{id:9007199254740992},{id:'7 OR 1=1'},{instagram_container_id:''},{fb_state:'submitting'},{ig_state:'creating'},{ig_state:'submitting'},{ig_state:'published'},{ig_state:'manual_review'}])assert.throws(()=>code(w,name,[{...row,...invalid}]));
  assert.throws(()=>code(w,name,[row,row]));
 }
 assert.equal(code(b,'Valider le traitement ciblé',[row])[0].json.targetPostId,'7');
});
test('targeted trigger waits before reservation; hourly fallback has no untrusted target',()=>{
 assert.equal(b.settings.callerPolicy,'workflowsFromAList');assert.equal(b.settings.callerIds,'AVEoRlWHNF5oBlkS');
 assert.equal(b.connections['Valider le traitement ciblé'].main[0][0].node,'Attendre la disponibilité Meta');
 assert.equal(b.connections['Attendre la disponibilité Meta'].main[0][0].node,'Réserver un conteneur à examiner');
 const wait=node(b,'Attendre la disponibilité Meta');assert.equal(wait.parameters.amount,1);assert.equal(wait.parameters.unit,'minutes');
 assert.equal(b.connections['Toutes les heures - vérification Instagram'].main[0][0].node,'Préparer la recherche horaire');
 assert.equal(code(b,'Préparer la recherche horaire',[row])[0].json.targetPostId,null);
 assert.match(node(b,'Réserver un conteneur à examiner').parameters.query,/id=\$1::bigint AND instagram_container_id=\$2::text/);
 assert.match(node(b,'Réserver un conteneur à examiner').parameters.query,/instagram_post_id IS NULL/);
 assert.equal(b.nodes.filter(n=>n.type==='n8n-nodes-base.scheduleTrigger').length,1);
 assert.equal(b.nodes.filter(n=>n.type==='n8n-nodes-base.webhook').length,0);
});
function live(){
 return ['02-publish-approved.json','03-reconcile-instagram.json'].map((f,i)=>{
  const w=JSON.parse(readFileSync(new URL('fixtures/social-handoff-predecessors.json',import.meta.url)))[f];
  Object.assign(w,{id:i?'JGqZbuNzma9ZpD7H':'AVEoRlWHNF5oBlkS',active:true,versionId:i?'28e5fa01-9dd0-4178-9072-454a349bf137':'e7cc5375-1d9a-43bf-bcd2-a24178388768'});w.activeVersionId=w.versionId;
  w.settings.fixturePreserved=true;
  for(const n of w.nodes){n.credentials={fixture:{id:'fixture-preserved'}};if(n.parameters.url?.includes('CONFIGURER_'))n.parameters.url=n.parameters.url.replace(/CONFIGURER_[A-Z_]+/,'123456');}
  return w;
 });
}
test('preparer changes only the reviewed queries and edges; credentials, Meta nodes, schedules and unrelated settings survive',()=>{
 const before=live(),copy=structuredClone(before),next=prepareInstagramHandoff(...before);
 assert.deepEqual(before,copy);
 for(let i=0;i<2;i++){
  assert.equal(next[i].active,false);assert.equal(next[i].settings.fixturePreserved,true);
  for(const old of before[i].nodes){const found=next[i].nodes.find(n=>n.name===old.name);if(!['Sauver le conteneur Instagram','Réserver un conteneur à examiner'].includes(old.name))assert.deepEqual(found,old);else assert.deepEqual(found.credentials,old.credentials);}
 }
 assert.equal(next[0].connections['Sauver le conteneur Instagram'].main[0][0].node,'Préparer le traitement Instagram ciblé');
});
test('preparer fails closed on an unexpected live version or predecessor SQL',()=>{
 const [a,b]=live();a.versionId='changed';assert.throws(()=>prepareInstagramHandoff(a,b));
 const [c,d]=live();node(d,'Réserver un conteneur à examiner').parameters.query+=' changed';assert.throws(()=>prepareInstagramHandoff(c,d));
});
