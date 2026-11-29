import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [sourcePath,destination]=process.argv.slice(2);
const raw=JSON.parse(readFileSync(sourcePath,'utf8'));
const workflows=Array.isArray(raw)?raw:[raw];
assert.equal(workflows.length,1);
const workflow=structuredClone(workflows[0]);
const filenames={G7jJCMw6bLQE7dD4:'01-drafts-email-approval.json',AVEoRlWHNF5oBlkS:'02-publish-approved.json'};
assert.ok(filenames[workflow.id],'Unexpected workflow');
assert.ok(!workflow.pinData||!Object.keys(workflow.pinData).length,'Pinned data');
const reviewed=JSON.parse(readFileSync(new URL('../automation/n8n/'+filenames[workflow.id],import.meta.url),'utf8'));
const node=name=>{const matches=workflow.nodes.filter(n=>n.name===name);assert.equal(matches.length,1,name);return matches[0];};
if(workflow.id==='G7jJCMw6bLQE7dD4'){
  const selector=node('Choisir un contenu original');
  const old='const seen = new Set(history.map(row => row.source_id).filter(Boolean));';
  assert.equal(selector.parameters.jsCode.split(old).length,2);
  assert.ok(selector.parameters.jsCode.includes('seen.has(source.id)'));
  const next=reviewed.nodes.find(n=>n.name===selector.name).parameters.jsCode;
  const helper=next.slice(next.indexOf('const subjectKeys ='),next.indexOf("const kinds ="));
  assert.ok(helper.includes('row.subject_keys'));
  selector.parameters.jsCode=selector.parameters.jsCode.replace(old,helper.trim()).replace('seen.has(source.id)','subjectKeys(source).some(key => seen.has(key))');
  node('Historique Cuisine uniquement').parameters.query=reviewed.nodes.find(n=>n.name==='Historique Cuisine uniquement').parameters.query;
}else{
  for(const name of ['Lire une proposition approuvée','Claim atomique uniquement si validé']){
    const target=node(name);
    const expected=reviewed.nodes.find(n=>n.name===name).parameters.query;
    assert.equal(target.parameters.query,expected.replace(' AND NOT cuisine_social.subject_conflict(id,source_id,source_snapshot)',''));
    target.parameters.query=expected;
  }
}
workflow.active=false;workflow.activeVersionId=null;
workflow.versionMetadata={name:'Protection des sujets liés (#121)',description:'Recettes et ateliers rapprochés avant proposition et réservation'};
writeFileSync(destination,JSON.stringify([workflow]),{flag:'wx',mode:0o600});
console.log('SUBJECT_GUARD_PREPARED',workflow.id);
