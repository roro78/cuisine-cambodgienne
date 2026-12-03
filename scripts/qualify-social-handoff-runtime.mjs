// Produce non-publishable fixtures for the real installed n8n runtime.
// SQL concurrency is tested separately against PostgreSQL 17. No real credential or HTTP survives.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const [out]=process.argv.slice(2);
mkdirSync(out,{recursive:true});
const load=f=>JSON.parse(readFileSync(new URL('../automation/n8n/'+f,import.meta.url)));
for(const state of ['FINISHED','IN_PROGRESS','ERROR','EMPTY']){
 const parent=load('02-publish-approved.json'),child=load('03-reconcile-instagram.json');
 const id02='AVEoRlWHNF5oBlkS',id03='JGqZbuNzma9ZpD7H';
 Object.assign(parent,{id:id02});Object.assign(child,{id:id03});
 for(const w of [parent,child])for(const n of w.nodes)delete n.credentials;
 const call=parent.nodes.find(n=>n.type==='n8n-nodes-base.executeWorkflow');
 // Await the fixture child so the CLI can record its final result.
 call.parameters.options.waitForSubWorkflow=true;
 const prep=parent.nodes.find(n=>n.name==='Préparer le traitement Instagram ciblé');
 parent.nodes=[{id:'fixture-entry',name:'Fixture Entry',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}},
 {id:'fixture-row',name:'Fixture persisted row',type:'n8n-nodes-base.code',typeVersion:2,position:[200,0],parameters:{mode:'runOnceForAllItems',jsCode:"return [{json:{id:'99991',instagram_container_id:'99992',fb_state:'published',ig_state:'container_created'}}];"}},prep,call];
 const edge=name=>({main:[[{node:name,type:'main',index:0}]]});
 parent.connections={'Fixture Entry':edge('Fixture persisted row'),'Fixture persisted row':edge(prep.name),[prep.name]:edge(call.name)};
 const reachable=new Set(); const visit=name=>{if(reachable.has(name))return;reachable.add(name);for(const port of child.connections[name]?.main??[])for(const edge of port)visit(edge.node);};
 visit('Recevoir le conteneur créé du 02');
 child.nodes=child.nodes.filter(n=>reachable.has(n.name));child.connections=Object.fromEntries(Object.entries(child.connections).filter(([name])=>reachable.has(name)));
 for(const n of child.nodes){
  if(n.name==='Attendre la disponibilité Meta')n.parameters={resume:'timeInterval',amount:0,unit:'seconds'};
  const fake={
   'Réserver un conteneur à examiner':state==='EMPTY'?'return [];':"return [{json:{id:'99991',instagram_container_id:'99992',fb_state:'published',ig_state:'checking'}}];",
   'Vérifier le statut conteneur':`return [{json:{id:'99992',status_code:'${state}'}}];`,
   'Enregistrer READY ou reporter':"const r=$input.first().json;return [{json:{id:r.id,instagram_container_id:r.containerId,ig_state:r.status==='FINISHED'?'submitting':r.status==='IN_PROGRESS'?'container_created':'manual_review'}}];",
   'Publier Instagram une seule fois':"if($input.first().json.ig_state!=='submitting')throw Error('fixture_publish_not_ready');return [{json:{id:'99993'}}];",
   'Persister publication Instagram':"const r=$input.first().json;if(r.metaId!=='99993'||r.postId!=='99991')throw Error('fixture_normalized_publication_mismatch');return [{json:{fixturePublished:true,id:r.metaId,postId:r.postId}}];",
  }[n.name];
  if(fake){n.type='n8n-nodes-base.code';n.typeVersion=2;n.parameters={mode:'runOnceForAllItems',jsCode:fake};}
 }
 assert.ok(![parent,child].some(w=>w.nodes.some(n=>n.type==='n8n-nodes-base.httpRequest'||n.type==='n8n-nodes-base.postgres'||n.credentials)));
 writeFileSync(out+'/'+state+'.json',JSON.stringify([parent,child]));
}
console.log('FOUR_OFFLINE_RUNTIME_FIXTURES_READY');
