// Inert fixtures for the installed n8n runtime. No HTTP, SQL or credential survives.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [out]=process.argv.slice(2);mkdirSync(out,{recursive:true});
execFileSync(process.execPath,[new URL('qualify-social-handoff-runtime.mjs',import.meta.url).pathname,out]);
const base=JSON.parse(readFileSync(out+'/FINISHED.json'));
const load=f=>JSON.parse(readFileSync(new URL('../automation/n8n/'+f,import.meta.url)));
const edge=name=>({main:[[{node:name,type:'main',index:0}]]});
const code=(name,jsCode)=>({id:'fixture-'+name,name,type:'n8n-nodes-base.code',typeVersion:2,position:[0,0],parameters:{mode:'runOnceForAllItems',jsCode}});
const entry={id:'fixture-entry',name:'Fixture Entry',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}};
for(const kind of ['FIRST','RETRY'])for(const outcome of ['CREATED','REJECTED','AMBIGUOUS']){
 const flow=kind==='FIRST'?load('02-publish-approved.json'):structuredClone(base[1]);
 const classifyName=kind==='FIRST'?'Interpréter la création Instagram':'Interpréter la seconde création Instagram';
 const saveName=kind==='FIRST'?'Sauver le conteneur Instagram':'Enregistrer le résultat de la reprise Instagram';
 const filterName=kind==='FIRST'?'Conteneur Instagram créé ?':'Conteneur de reprise créé ?';
 const downstream=kind==='FIRST'?['Préparer le traitement Instagram ciblé','Appeler le workflow 03 existant']:['Valider le traitement ciblé','Attendre la disponibilité Meta','Réserver un conteneur à examiner','Vérifier le statut conteneur','Lire le statut Meta','Enregistrer READY ou reporter','Ne garder que les conteneurs prêts','Publier Instagram une seule fois','Normaliser réponse publication Instagram','Persister publication Instagram'];
 const original=kind==='FIRST'?flow:load('03-reconcile-instagram.json');
 const classify=original.nodes.find(n=>n.name===classifyName),filter=original.nodes.find(n=>n.name===filterName);
 const reply=outcome==='CREATED'?{statusCode:200,body:{id:'99992'}}:outcome==='REJECTED'?{statusCode:400,body:{error:{code:9004,error_subcode:2207052,type:'OAuthException'}}}:{error:{code:'ETIMEDOUT'}};
 const response=code('Fixture Reply','return [{json:'+JSON.stringify(reply)+'}];');
 const save=code(saveName,"const r=$input.first().json;return [{json:{id:'99991',fb_state:'published',ig_state:r.outcome==='created'?'container_created':r.outcome==='rejected_before_create'?'creating':'manual_review',instagram_container_id:r.containerId}}];");
 flow.nodes=[entry,response,classify,save,filter,...flow.nodes.filter(n=>downstream.includes(n.name))];
 flow.connections=Object.fromEntries(Object.entries(flow.connections).filter(([name])=>downstream.includes(name)));
 Object.assign(flow.connections,{'Fixture Entry':edge(response.name),[response.name]:edge(classifyName),[classifyName]:edge(saveName),[saveName]:edge(filterName),[filterName]:edge(downstream[0])});
 flow.id=kind==='FIRST'?'AVEoRlWHNF5oBlkS':'JGqZbuNzma9ZpD7H';
 if(kind==='FIRST')flow.nodes.find(n=>n.type==='n8n-nodes-base.executeWorkflow').parameters.options.waitForSubWorkflow=true;
 const workflows=kind==='FIRST'?[flow,structuredClone(base[1])]:[flow];
 for(const w of workflows)for(const n of w.nodes)assert.ok(!n.credentials&&!['n8n-nodes-base.httpRequest','n8n-nodes-base.postgres'].includes(n.type));
 writeFileSync(out+'/'+kind+'-'+outcome+'.json',JSON.stringify(workflows));
}
console.log('SIX_INERT_RETRY_RUNTIME_FIXTURES_READY');
