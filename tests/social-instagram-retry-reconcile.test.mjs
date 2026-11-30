import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareInstagramRetry} from '../scripts/prepare-social-instagram-retry.mjs';
const files=['02-publish-approved.json','03-reconcile-instagram.json'];
const flows=files.map(f=>JSON.parse(readFileSync(new URL('../automation/n8n/'+f,import.meta.url))));
const node=(w,name)=>w.nodes.find(n=>n.name===name);
const live=()=>files.map((f,i)=>{
 const w=JSON.parse(readFileSync(new URL('fixtures/social-retry-predecessors.json',import.meta.url)))[f];
 Object.assign(w,{id:i?'JGqZbuNzma9ZpD7H':'AVEoRlWHNF5oBlkS',active:true,versionId:i?'3cf84d5d-b930-429a-aba0-e8e18396610b':'23ab1263-4e7f-4a37-970b-2c7d72ec1f3c'});w.activeVersionId=w.versionId;w.settings.fixturePreserved=true;
 for(const n of w.nodes){n.credentials={[n.type==='n8n-nodes-base.postgres'?'postgres':n.type==='n8n-nodes-base.httpRequest'?'httpHeaderAuth':'fixture']:{id:'credential-'+n.type}};if(n.parameters.url?.includes('CONFIGURER_'))n.parameters.url=n.parameters.url.replace(/CONFIGURER_[A-Z_]+/,'123456');}
 return w;
});
test('retry deployment preserves installed destinations, credentials, schedules and handoff policy',()=>{
 const before=live(),copy=structuredClone(before),after=prepareInstagramRetry(...before);
 assert.deepEqual(before,copy);
 for(let i=0;i<2;i++){
  assert.equal(after[i].active,false);assert.equal(after[i].settings.fixturePreserved,true);
  for(const old of before[i].nodes){
   const n=node(after[i],old.name);assert.deepEqual(n.credentials,old.credentials);
   if(old.parameters.url)assert.equal(n.parameters.url,old.parameters.url);
   if(!['Créer le conteneur Instagram','Sauver le conteneur Instagram'].includes(n.name))assert.deepEqual(n,old);
  }
 }
 assert.deepEqual(node(after[1],'Retenter la création du conteneur Instagram').credentials,node(before[0],'Créer le conteneur Instagram').credentials);
 assert.deepEqual(node(after[1],'Réserver la seule nouvelle création Instagram').credentials,node(before[1],'Réserver un conteneur à examiner').credentials);
 assert.equal(after[1].settings.callerIds,'AVEoRlWHNF5oBlkS');
});
test('retry deployment rejects an unexpected published version or changed executable logic',()=>{
 for(const mutate of [w=>w[1].versionId='changed',w=>node(w[1],'Enregistrer READY ou reporter').parameters.query+=' changed',w=>w[0].nodes[0].disabled=true,w=>w[1].connections={}]){
  const w=live();mutate(w);assert.throws(()=>prepareInstagramRetry(...w));
 }
});
test('n8n omitted schedule defaults are equivalent and the installed representation is preserved',()=>{
 const w=live();const schedule=w[0].nodes.find(n=>n.type==='n8n-nodes-base.scheduleTrigger');
 schedule.parameters={rule:{interval:[{triggerAtHour:12}]}};
 const result=prepareInstagramRetry(...w);
 assert.deepEqual(node(result[0],schedule.name).parameters,schedule.parameters);
 schedule.parameters.rule.interval[0].triggerAtHour=11;
 assert.throws(()=>prepareInstagramRetry(...w));
});
test('installed Code and HTTP representations survive without replacing the Facebook or JPEG checks',()=>{
 const w=live();const download=node(w[0],'Télécharger le JPEG à vérifier');delete download.parameters.options.response.response.outputPropertyName;
 const crypto=node(w[0],'Empreinte du JPEG social');delete crypto.parameters.encoding;
 const code=node(w[1],'Lire le statut Meta');code.parameters.installedRepresentation='preserve';
 const create=node(w[0],'Créer le conteneur Instagram');create.parameters.body+=' /* installed */';
 const result=prepareInstagramRetry(...w);
 for(const name of [download.name,crypto.name])assert.deepEqual(node(result[0],name),node(w[0],name));
 assert.deepEqual(node(result[1],code.name),code);assert.equal(node(result[0],create.name).parameters.body,create.parameters.body);
 assert.equal(node(result[0],create.name).parameters.options.response.response.fullResponse,true);
});
test('only persisted success reaches the existing wait and transactional container check',()=>{
 for(const [i,save,filter,next] of [[0,'Sauver le conteneur Instagram','Conteneur Instagram créé ?','Préparer le traitement Instagram ciblé'],[1,'Enregistrer le résultat de la reprise Instagram','Conteneur de reprise créé ?','Valider le traitement ciblé']]){
  const w=flows[i];assert.equal(w.connections[save].main[0][0].node,filter);
  assert.equal(node(w,filter).parameters.conditions.conditions[0].rightValue,'container_created');
  assert.equal(w.connections[filter].main[0][0].node,next);
  assert.match(node(w,save).parameters.query,/RETURNING id,fb_state,ig_state,instagram_container_id$/);
 }
 for(const name of ['Choisir une reprise Instagram admissible','Réserver la seule nouvelle création Instagram'])assert.match(node(flows[1],name).parameters.query,/NOT cuisine_social.subject_conflict\(id,source_id,source_snapshot\)/);
 assert.match(node(flows[1],'Choisir une reprise Instagram admissible').parameters.query,/SET status='manual_review',ig_state='manual_review'/);
});
