import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
import {prepareAndroidRevisions} from '../scripts/prepare-social-android-revisions.mjs';
const original=JSON.parse(readFileSync(new URL('../automation/n8n/01-drafts-email-approval.json',import.meta.url)));
const candidate=prepareAndroidRevisions(original);
const get=name=>candidate.nodes.find(n=>n.name===name);
const run=(name,input,refs={})=>JSON.parse(JSON.stringify(runInNewContext('(function(){'+get(name).parameters.jsCode+'})()',{$input:{first:()=>({json:input})},$:name=>({first:()=>({json:refs[name]}),last:()=>({json:refs[name]})}),$execution:{id:'fixture-9001'},$runIndex:1,structuredClone,URL,console},{timeout:1000})));
const source={id:'recette:fixture',fingerprint:'1234567890abcdef',url:'https://www.cuisine-du-cambodge.com/recettes/fixture/',facts:['A grounded fact.'],socialRights:{approved:true,generated:true,sha256:'a'.repeat(64),originalSha256:'b'.repeat(64),author:'Fixture',license:'Création éditoriale interne',original:'https://example.org/a.jpg',adaptation:'Fixture',credit:'Fixture'}};
const initial={source,sourceId:source.id,fingerprint:source.fingerprint,scheduledDate:'2035-01-01',facebookCaption:'First Facebook',instagramCaption:'First Instagram',imageUrl:'https://www.cuisine-du-cambodge.com/social-assets/recette-fixture.jpg'};
const current=()=>run('Préparer le formulaire courant',{id:'9223372036854775806',scheduled_date:'2035-01-01'},{'Vérifier et cadrer les textes':initial})[0].json;
test('adapter preserves discovery, generator, JPEG verification, initial insert and daily schedule',()=>{
 const changed=new Set(['Envoyer la demande de validation Resend','Attendre une décision via formulaire','Interpréter la décision','Persister la décision humaine']);
 for(const old of original.nodes)if(!changed.has(old.name))assert.deepEqual(get(old.name),old);
 assert.equal(candidate.active,false);assert.equal(candidate.nodes.length,original.nodes.length+5);
 assert.deepEqual(candidate.settings,original.settings);
 const hidden=get('Attendre une décision via formulaire').parameters.formFields.values.find(f=>f.fieldType==='hiddenField');assert.equal(hidden.fieldName,'ApprovalRevision');
 assert.throws(()=>prepareAndroidRevisions(candidate),/already_prepared/);
});
test('a stale or absent submitted version cannot approve a corrected form',()=>{
 const form=current();form.approval_revision='revision-new';
 for(const value of ['initial',undefined]){
  const r=run('Interpréter la décision',{Decision:'Approuver',ApprovalRevision:value},{'Préparer le formulaire courant':form});assert.deepEqual(r,[{json:{stale:true}}]);
 }
 assert.equal(candidate.connections['Formulaire actuel ?'].main[1][0].node,'Attendre une décision via formulaire');
 const r=run('Interpréter la décision',{Decision:'Approuver',ApprovalRevision:'revision-new'},{'Préparer le formulaire courant':form});assert.equal(r[0].json.decision,'approved');assert.equal(r[0].json.approvalRevision,'revision-new');
});
test('targeted manual Facebook correction leads to a new draft and a fresh approval version',()=>{
 const form=current();const decision=run('Interpréter la décision',{Decision:'Demander une modification',Commentaire:'Please change the opening','À modifier':'Facebook','Correction Facebook':'An edited opening',ApprovalRevision:'initial'},{'Préparer le formulaire courant':form})[0].json;
 const args=run('Préparer la correction ciblée',{status:'revision_requested',human_note:decision.note},{'Préparer le formulaire courant':form,'Interpréter la décision':decision,'Choisir un contenu original':{editorialOptions:[]}})[0].json.parameters;
 assert.equal(args[0],form.id);assert.equal(args[1],'initial');assert.equal(args[4],initial.instagramCaption);assert.ok(args[3].startsWith('An edited opening'));assert.ok(args[3].includes(source.url));
 const snapshot=JSON.parse(args[2]);assert.equal(snapshot._social_approval_revision,'revision-fixture-9001-1');assert.ok(!snapshot._social_approval_seal);
 const revised=run('Préparer le formulaire courant',{id:form.id,scheduled_date:'2035-01-01',source_snapshot:snapshot,facebook_caption:args[3],instagram_caption:args[4],image_url:args[5]},{'Vérifier et cadrer les textes':initial})[0].json;
 assert.equal(revised.approval_revision,'revision-fixture-9001-1');assert.equal(revised.facebookCaption,args[3]);assert.equal(revised.instagramCaption,initial.instagramCaption);
 assert.deepEqual(run('Préparer la correction ciblée',{status:'approved'}),[]);
});
test('automatic regeneration chooses only a different reviewed angle for the requested network',()=>{
 const form=current();const request={expectedRevision:'initial',targets:['instagram'],note:'Another angle'};
 const refs={'Préparer le formulaire courant':form,'Interpréter la décision':{revisionRequest:request},'Choisir un contenu original':{editorialOptions:[{facebook:'Never change Facebook',instagram:'Another reviewed Instagram'}]}};
 const r=run('Préparer la correction ciblée',{status:'revision_requested',human_note:'Another angle'},refs)[0].json.parameters;
 assert.equal(r[3],initial.facebookCaption);assert.ok(r[4].startsWith('Another reviewed Instagram'));assert.ok(r[4].endsWith('cuisine-du-cambodge.com'));
 assert.deepEqual(run('Préparer la correction ciblée',{status:'revision_requested'}, {...refs,'Choisir un contenu original':{editorialOptions:[]}}),[]);
});
test('visual revision waits for a verified alternative and never accepts a free-form URL',()=>{
 const form=current();const r=run('Préparer la correction ciblée',{status:'revision_requested'}, {'Préparer le formulaire courant':form,'Interpréter la décision':{revisionRequest:{expectedRevision:'initial',targets:['image'],note:'Another visual',imageUrl:'https://evil.example/a.jpg'}}});assert.deepEqual(r,[]);
});
test('form delivery retries keep one key per post/version and preserve existing headers',()=>{
 const mail=get('Envoyer la demande de validation Resend');
 const headers=mail.parameters.headerParameters.parameters;
 const before=original.nodes.find(n=>n.name===mail.name).parameters.headerParameters.parameters;
 assert.deepEqual(headers.slice(0,-1),before);
 const key=headers.at(-1);assert.equal(key.name,'Idempotency-Key');
 const expression=key.value.slice(3,-2);
 const value=(id,revision)=>runInNewContext(expression,{$:()=>({last:()=>({json:{id,approval_revision:revision}})})});
 assert.equal(value('11','initial'),value('11','initial'));
 assert.notEqual(value('11','initial'),value('11','revision-next'));
 assert.notEqual(value('11','initial'),value('12','initial'));
 assert.ok(value('9223372036854775806','r'.repeat(80)).length<=256);
 const unknown=structuredClone(original);
 unknown.nodes.find(n=>n.name===mail.name).parameters.headerParameters.parameters.push({name:'idempotency-key',value:'existing'});
 assert.throws(()=>prepareAndroidRevisions(unknown),/unknown_mail_headers/);
});
test('invalid inherited scope names are rejected at the form boundary',()=>{
 for(const scope of ['toString','constructor','__proto__','unrecognised'])assert.throws(()=>run('Interpréter la décision',{Decision:'Demander une modification',Commentaire:'A correction',ApprovalRevision:'initial','À modifier':scope},{'Préparer le formulaire courant':current()}),/revision_targets_invalid/);
});
test('both initial and corrected forms require an atomic delivery reservation',()=>{
 const name='Réserver l’envoi de validation',node=get(name);
 assert.equal(node.alwaysOutputData,false);
 assert.equal(candidate.connections['Brouillon inséré ?'].main[0][0].node,name);
 assert.equal(candidate.connections['Réserver la version corrigée'].main[0][0].node,name);
 assert.equal(candidate.connections[name].main[0][0].node,'Préparer le formulaire courant');
 assert.equal(get('Envoyer la demande de validation Resend').retryOnFail,false);
 assert.match(node.parameters.query,/NOT \(source_snapshot \? '_social_validation_delivery'\)/);
 assert.ok(!/INTERVAL|DELETE|TRUNCATE/.test(node.parameters.query));
});

