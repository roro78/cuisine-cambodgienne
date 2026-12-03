/** Prepare only the existing 01. No network, email, database or publication. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {revisionCompareAndSwapSql} from './social-revision-contract.mjs';
import {validationDeliveryReservationSql} from './social-validation-delivery.mjs';
const formNode='Préparer le formulaire courant';
export function prepareAndroidRevisions(original){
 const w=structuredClone(original);
 const get=name=>{const a=w.nodes.filter(n=>n.name===name);assert.equal(a.length,1,name);return a[0]};
 assert.ok(!w.nodes.some(n=>n.name===formNode),'already_prepared');
 const insert=get('Enregistrer le brouillon'),mail=get('Envoyer la demande de validation Resend'),wait=get('Attendre une décision via formulaire'),decision=get('Interpréter la décision'),persist=get('Persister la décision humaine');
 assert.ok(persist.parameters.query.includes("AND NOT (source_snapshot ? '_social_approval_revision')"),'unknown_decision_predecessor');
 assert.ok(mail.parameters.body.includes("$('Vérifier et cadrer les textes').first()"),'unknown_mail_predecessor');
 const headers=mail.parameters.headerParameters?.parameters;
 assert.ok(mail.parameters.sendHeaders===true&&Array.isArray(headers)&&!headers.some(h=>String(h.name).toLowerCase()==='idempotency-key'),'unknown_mail_headers');
 headers.push({name:'Idempotency-Key',value:`={{'cuisine-social-validation-'+$('${formNode}').last().json.id+'-'+$('${formNode}').last().json.approval_revision}}`});
 // No automatic resend after an ambiguous failure. Do not age out a reservation.
 mail.retryOnFail=false;
 assert.ok(!mail.onError||mail.onError==='stopWorkflow','unknown_mail_error_policy');
 const code=(id,name,jsCode,position)=>({id,name,type:'n8n-nodes-base.code',typeVersion:2,position,parameters:{mode:'runOnceForAllItems',jsCode}});
 const form=code('cdc-revision-current-form',formNode,`const structuredClone=value=>JSON.parse(JSON.stringify(value));
const saved=$input.first().json;
const initial=$('Vérifier et cadrer les textes').first().json;
const source=saved.source_snapshot??initial.source;
const facebookCaption=saved.facebook_caption??initial.facebookCaption;
const instagramCaption=saved.instagram_caption??initial.instagramCaption;
const imageUrl=saved.image_url??initial.imageUrl;
const row={id:saved.id,scheduled_date:saved.scheduled_date,source_id:source.id,source_fingerprint:source.fingerprint,source_snapshot:source,facebook_caption:facebookCaption,instagram_caption:instagramCaption,image_url:imageUrl,status:'draft',human_decision:null,approved_at:null,fb_state:'pending',ig_state:'pending'};
return [{json:{...initial,id:saved.id,source,facebookCaption,instagramCaption,imageUrl,row,approval_revision:source._social_approval_revision??'initial'}}];`,[1500,300]);
 for(const n of [mail,wait])for(const field of ['body','formDescription'])if(typeof n.parameters[field]==='string')n.parameters[field]=n.parameters[field].replaceAll("$('Vérifier et cadrer les textes').first()",`$('${formNode}').last()`);
 wait.parameters.formDescription=`={{ 'Relisez cette version avant de confirmer. Une correction exige une nouvelle approbation.\\n\\nFACEBOOK :\\n'+$('${formNode}').last().json.facebookCaption+'\\n\\nINSTAGRAM :\\n'+$('${formNode}').last().json.instagramCaption+'\\n\\nVisuel : '+$('${formNode}').last().json.imageUrl+'\\n\\nCrédits : '+$('${formNode}').last().json.source.socialRights.credit }}`;
 wait.parameters.formFields.values.push(
  {fieldType:'hiddenField',fieldName:'ApprovalRevision',fieldLabel:'ApprovalRevision',fieldValue:`={{$('${formNode}').last().json.approval_revision}}`},
  {fieldLabel:'À modifier',fieldType:'dropdown',fieldOptions:{values:['Facebook','Instagram','Les deux textes','Visuel'].map(option=>({option}))},requiredField:false},
  {fieldLabel:'Correction Facebook',fieldType:'textarea',placeholder:'Facultatif : votre texte proposé. Sinon, autre angle relu.',requiredField:false},
  {fieldLabel:'Correction Instagram',fieldType:'textarea',placeholder:'Facultatif : votre texte proposé. Sinon, autre angle relu.',requiredField:false}
 );
 let js=decision.parameters.jsCode;
 js=js.replace("const saved=$('Enregistrer le brouillon').first().json;",`const saved=$('${formNode}').last().json;\nconst body=incoming?.data??incoming?.body??incoming;\nconst submitted=String(body?.ApprovalRevision??'');\nif(submitted!==saved.approval_revision)return [{json:{stale:true}}];`);
 assert.ok(js.includes('submitted!==saved.approval_revision'),'unknown_decision_code');
 js=js.replace('return [{json:{id,decision,note}}];',`const scope={'Facebook':['facebook'],'Instagram':['instagram'],'Les deux textes':['facebook','instagram'],'Visuel':['image']}[String(body?.['À modifier']??'Les deux textes')||'Les deux textes'];
if(decision==='revision_requested'&&!Array.isArray(scope))throw Error('revision_targets_invalid');
const revisionRequest=decision==='revision_requested'?{expectedRevision:saved.approval_revision,targets:scope,note,
 ...(String(body?.['Correction Facebook']??'').trim()?{facebook_caption:String(body['Correction Facebook']).trim()}:{}),
 ...(String(body?.['Correction Instagram']??'').trim()?{instagram_caption:String(body['Correction Instagram']).trim()}:{}),
}:null;
return [{json:{id,decision,note,approvalRevision:saved.approval_revision,revisionRequest,stale:false}}];`);
 decision.parameters.jsCode=js;
 const guard=structuredClone(get('Brouillon inséré ?'));Object.assign(guard,{id:'cdc-current-form-guard',name:'Formulaire actuel ?',position:[2280,300]});
 guard.parameters.conditions.conditions[0].leftValue='={{$json.stale === false}}';
 persist.parameters.query=persist.parameters.query.replace("AND NOT (source_snapshot ? '_social_approval_revision')","AND COALESCE(source_snapshot->>'_social_approval_revision','initial')=$4 AND fb_state='pending' AND ig_state='pending' AND facebook_post_id IS NULL AND instagram_container_id IS NULL AND instagram_post_id IS NULL AND publishing_started_at IS NULL AND published_at IS NULL");
 persist.parameters.options.queryReplacement='={{[$json.decision,$json.note,$json.id,$json.approvalRevision]}}';
 const module=readFileSync(new URL('./social-revision-contract.mjs',import.meta.url),'utf8').replace(/^import .*?;\r?\n/m,'').replaceAll('export ','');
 const prepare=code('cdc-prepare-scoped-revision','Préparer la correction ciblée',`const structuredClone=value=>JSON.parse(JSON.stringify(value));
const persisted=$input.first().json;
if(persisted.status!=='revision_requested')return [];
const current=structuredClone($('${formNode}').last().json.row);
current.status='revision_requested';current.human_decision='revision_requested';current.human_note=persisted.human_note;
const request=structuredClone($('Interpréter la décision').last().json.revisionRequest);
if(request.targets.includes('image')){console.warn('revision_pending_qualified_alternative_image');return [];}
const options=$('Choisir un contenu original').first().json.editorialOptions??[];
for(const target of request.targets){
 const field=target+'_caption';
 if(!request[field]){
  const alternative=options.find(option=>typeof option[target]==='string'&&!current[field].startsWith(option[target]));
  if(!alternative){console.warn('revision_pending_editorial_alternative');return [];}
  request[field]=alternative[target];
 }
 const link=target==='facebook'?current.source_snapshot.url:'cuisine-du-cambodge.com';
 if(link&&!request[field].includes(link))request[field]+='\\n\\n'+link;
}
const prepared=(()=>{${module}\nreturn revisionParameters(prepareSocialRevision(current,request,{nonce:'revision-'+$execution.id+'-'+$runIndex}));})();
return [{json:{parameters:prepared}}];`,[2700,500]);
 const cas=structuredClone(insert);Object.assign(cas,{id:'cdc-reserve-scoped-revision',name:'Réserver la version corrigée',position:[2920,500]});
 cas.parameters.query=revisionCompareAndSwapSql;cas.parameters.options.queryReplacement='={{$json.parameters}}';
 const delivery=structuredClone(insert);Object.assign(delivery,{id:'cdc-reserve-validation-delivery',name:'Réserver l’envoi de validation',position:[1380,300]});
 delivery.parameters.query=validationDeliveryReservationSql;
 delivery.parameters.options.queryReplacement="={{[$json.id,$json.source_snapshot?._social_approval_revision??'initial',String($execution.id)]}}";
 // A zero-row reservation must stop the branch, not manufacture an empty item.
 delivery.alwaysOutputData=false;
 w.nodes.push(form,guard,prepare,cas,delivery);
 const edge=node=>({node,type:'main',index:0});
 const inserted=w.connections['Brouillon inséré ?'].main[0];assert.equal(inserted[0].node,mail.name);inserted[0]=edge(delivery.name);
 w.connections[delivery.name]={main:[[edge(form.name)]]};
 w.connections[form.name]={main:[[edge(mail.name)]]};
 w.connections[decision.name]={main:[[edge(guard.name)]]};
 w.connections[guard.name]={main:[[edge(persist.name)],[edge(wait.name)]]};
 w.connections[persist.name]={main:[[edge(prepare.name)]]};
 w.connections[prepare.name]={main:[[edge(cas.name)]]};
 w.connections[cas.name]={main:[[edge(delivery.name)]]};
 w.active=false;delete w.activeVersionId;
 return w;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [input,output]=process.argv.slice(2);assert.ok(input&&output,'input/output_required');
 const raw=JSON.parse(readFileSync(input));const next=Array.isArray(raw)?[prepareAndroidRevisions(raw[0])]:prepareAndroidRevisions(raw);
 writeFileSync(output,JSON.stringify(next,null,2)+'\n',{flag:'wx',mode:0o600});
}

