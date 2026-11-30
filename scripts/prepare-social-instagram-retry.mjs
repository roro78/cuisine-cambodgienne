import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const names=['02-publish-approved.json','03-reconcile-instagram.json'];
const versions=['23ab1263-4e7f-4a37-970b-2c7d72ec1f3c','3cf84d5d-b930-429a-aba0-e8e18396610b'];
const ids=['AVEoRlWHNF5oBlkS','JGqZbuNzma9ZpD7H'];
const old=JSON.parse(readFileSync(new URL('../tests/fixtures/social-retry-predecessors.json',import.meta.url)));
const node=(w,name)=>w.nodes.find(n=>n.name===name);
const parameters=n=>{
 const p=structuredClone(n.parameters);
 if(n.type==='n8n-nodes-base.scheduleTrigger')for(const rule of p.rule.interval){
  rule.field??='days';
  if(rule.field==='days'){rule.daysInterval??=1;rule.triggerAtHour??=0;rule.triggerAtMinute??=0;}
  if(rule.field==='hours'){rule.hoursInterval??=1;rule.triggerAtMinute??=0;}
 }
 return p;
};
export function prepareInstagramRetry(...live){
 for(let i=0;i<2;i++){
  const w=live[i],prior=old[names[i]];
  assert.equal(w.id,ids[i]);assert.equal(w.versionId,versions[i]);assert.equal(w.activeVersionId,versions[i]);assert.equal(w.active,true);
  assert.equal(w.settings.timezone,'Europe/Paris');assert.equal(w.nodes.length,prior.nodes.length);
  assert.deepEqual(w.connections,prior.connections);
  assert.ok(!w.pinData||!Object.keys(w.pinData).length);
  for(const n of w.nodes){
   assert.ok(!n.disabled&&!n.retryOnFail);
   const expected=node(prior,n.name);assert.ok(expected);assert.equal(n.type,expected.type);assert.equal(n.typeVersion,expected.typeVersion);
   // Existing nodes are retained byte for byte below. Check the publication guards
   // and schedules against the reviewed release, without rewriting older installed
   // HTTP/Code/Crypto nodes to the repository's different serialized defaults.
   if(n.type==='n8n-nodes-base.postgres'||n.type==='n8n-nodes-base.scheduleTrigger'||['Préparer le traitement Instagram ciblé','Valider le traitement ciblé','Attendre la disponibilité Meta'].includes(n.name))assert.deepEqual(parameters(n),parameters(expected),'Changed guard: '+n.name);
   if(n.name==='Créer le conteneur Instagram'){
    assert.equal(n.parameters.method,'POST');assert.match(n.parameters.url,/^https:\/\/graph\.facebook\.com\/v26\.0\/[1-9][0-9]*\/media$/);
    assert.equal(n.parameters.authentication,'genericCredentialType');assert.equal(n.parameters.genericAuthType,'httpHeaderAuth');
    assert.ok(n.credentials?.httpHeaderAuth?.id);
   }
  }
 }
 return live.map((w,i)=>{
  const reviewed=JSON.parse(readFileSync(new URL('../automation/n8n/'+names[i],import.meta.url)));
  const next=structuredClone(w);
  next.nodes=reviewed.nodes.map(n=>{
   const existing=node(w,n.name);const result=existing?structuredClone(existing):structuredClone(n);
   if(!existing||n.name==='Sauver le conteneur Instagram')result.parameters=structuredClone(n.parameters);
   if(existing&&n.name==='Créer le conteneur Instagram')result.parameters.options={...result.parameters.options,timeout:15000,response:structuredClone(n.parameters.options.response)};
   if(n.parameters.url?.includes('CONFIGURER_')) result.parameters.url=existing?.parameters.url??node(live[0],'Créer le conteneur Instagram').parameters.url;
   if(!existing&&n.type==='n8n-nodes-base.postgres')result.credentials=structuredClone(node(w,'Réserver un conteneur à examiner').credentials);
   if(!existing&&n.name==='Retenter la création du conteneur Instagram')result.credentials=structuredClone(node(live[0],'Créer le conteneur Instagram').credentials);
   for(const property of ['onError','retryOnFail'])if(Object.hasOwn(n,property))result[property]=n[property];
   return result;
  });
  next.connections=structuredClone(reviewed.connections);next.active=false;next.activeVersionId=null;
  next.versionMetadata={name:'Reprise Instagram après refus certain (#121)',description:'Une seule reprise, JPEG et approbation scellés, anti-doublons et synchronisation préservés'};
  return next;
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [a,b,x,y]=process.argv.slice(2);const read=p=>JSON.parse(readFileSync(p))[0];
 const result=prepareInstagramRetry(read(a),read(b));
 for(const [i,p] of [x,y].entries())writeFileSync(p,JSON.stringify([result[i]]),{flag:'wx',mode:0o600});
 console.log('INSTAGRAM_RETRY_PREPARED');
}
