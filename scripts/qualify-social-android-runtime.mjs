/** Offline fixture for the actual installed n8n runtime. No credentials or I/O.
 * SQL semantics are tested separately against isolated PostgreSQL.
 * The Wait fixture simulates an old submitted form between correction/approval.
 */
import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
import {prepareAndroidRevisions} from './prepare-social-android-revisions.mjs';
const original=JSON.parse(readFileSync(new URL('../automation/n8n/01-drafts-email-approval.json',import.meta.url)));
const candidate=prepareAndroidRevisions(original);
const source={id:'recette:fixture',fingerprint:'1234567890abcdef',url:'https://www.cuisine-du-cambodge.com/recettes/fixture/',facts:['A grounded fixture fact.'],socialRights:{approved:true,generated:true,sha256:'a'.repeat(64),originalSha256:'b'.repeat(64),author:'Fixture',license:'Création éditoriale interne',original:'https://example.org/a.jpg',adaptation:'Fixture',credit:'Fixture'}};
const initial={source,sourceId:source.id,fingerprint:source.fingerprint,scheduledDate:'2035-01-01',facebookCaption:'First Facebook',instagramCaption:'First Instagram',imageUrl:'https://www.cuisine-du-cambodge.com/social-assets/recette-fixture.jpg'};
const code=(name,jsCode)=>({id:'fixture-'+name,name,type:'n8n-nodes-base.code',typeVersion:2,position:[0,0],parameters:{mode:'runOnceForAllItems',jsCode}});
const select=code('Choisir un contenu original','return [{json:'+JSON.stringify({...initial,editorialOptions:[]})+'}];');
const verify=code('Vérifier et cadrer les textes','return [{json:'+JSON.stringify(initial)+'}];');
const insert=code('Enregistrer le brouillon',"return [{json:{id:'99991',scheduled_date:'2035-01-01'}}];");
const mail=code('Envoyer la demande de validation Resend',"return $input.all();");
const wait=code('Attendre une décision via formulaire',`const current=$('Préparer le formulaire courant').last().json;
if($runIndex===0)return [{json:{Decision:'Demander une modification',Commentaire:'Only Facebook','À modifier':'Facebook','Correction Facebook':'A corrected fixture Facebook',ApprovalRevision:current.approval_revision}}];
return [{json:{Decision:'Approuver',ApprovalRevision:$runIndex===1?'initial':current.approval_revision}}];`);
const persist=code('Persister la décision humaine',"const d=$input.first().json;return [{json:{id:d.id,status:d.decision,human_note:d.note}}];");
const cas=code('Réserver la version corrigée',"const a=$input.first().json.parameters;return [{json:{id:a[0],scheduled_date:'2035-01-01',source_snapshot:JSON.parse(a[2]),facebook_caption:a[3],instagram_caption:a[4],image_url:a[5]}}];");
const delivery=code('Réserver l’envoi de validation',`const saved=$input.first().json;const source=JSON.parse(JSON.stringify(saved.source_snapshot??${JSON.stringify(source)}));
if(source._social_validation_delivery)return [];
source._social_validation_delivery={revision:source._social_approval_revision??'initial',execution:String($execution.id),reserved_at:'2035-01-01T00:00:00Z'};
return [{json:{...saved,source_snapshot:source}}];`);
const pick=name=>candidate.nodes.find(n=>n.name===name);
candidate.nodes=[{id:'fixture-entry',name:'Fixture Entry',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}},select,verify,insert,delivery,pick('Préparer le formulaire courant'),mail,wait,pick('Interpréter la décision'),pick('Formulaire actuel ?'),persist,pick('Préparer la correction ciblée'),cas];
const edge=name=>({main:[[{node:name,type:'main',index:0}]]});
candidate.connections={...Object.fromEntries(Object.entries(candidate.connections).filter(([name])=>candidate.nodes.some(n=>n.name===name))),'Fixture Entry':edge(select.name),[select.name]:edge(verify.name),[verify.name]:edge(insert.name),[insert.name]:edge(delivery.name)};
for(const c of Object.values(candidate.connections))for(const port of c.main)for(const e of port)assert.ok(candidate.nodes.some(n=>n.name===e.node),'unreachable_fixture_target');
Object.assign(candidate,{id:'cdc-android-offline-qualification',name:'CDC Android offline qualification',active:false});
assert.ok(!candidate.nodes.some(n=>n.credentials||n.type==='n8n-nodes-base.httpRequest'||n.type==='n8n-nodes-base.postgres'||n.type==='n8n-nodes-base.wait'));
writeFileSync(process.argv[2],JSON.stringify(candidate),{flag:'wx',mode:0o600});
console.log('OFFLINE_ANDROID_FIXTURE_READY');

