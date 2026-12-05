import test from 'node:test';
import assert from 'node:assert/strict';
import {cultureEvidenceFromBrief,stagedCultureCandidate} from '../scripts/editorial-ai-job-gateway.mjs';

const sources=['https://example.org/a','https://example.org/b','https://example.org/c'];
const facts=['Le premier énoncé synthétique a suffisamment de caractères.',
  'Le deuxième énoncé synthétique provient d’un registre fictif.'];
const brief={kind:'culture',title:'Culture synthétique',angle:'Attribution avant édition',objective:'Fixture',
  context:'Sources : '+sources.join('; ')+'\nFaits autorisés : '+facts.join('; ')};
const mapped=context=>({...brief,context:brief.context+'\nCorrespondances : '+context});

test('historic manual notes with no mapping remain valid',()=>{
  assert.equal(cultureEvidenceFromBrief(brief).attribution,undefined);
});

test('invalid, duplicate, or uncovered fact-to-source references fail closed',()=>{
  for(const entry of ['1=1,2; 2=4','1=2,2; 2=1,3','1=1; 2=2','1=1,2','1=1,2; 1=3','1=1,2; 2=3;',
    '1=1,2; 2=3\nCorrespondances : 1=1,2; 2=3','1=1,2; 2=3\nSources : https://example.org/a']){
    assert.throws(()=>cultureEvidenceFromBrief(mapped(entry)),/CULTURE_EVIDENCE_REQUIRED/,entry);
  }
  assert.throws(()=>cultureEvidenceFromBrief({...brief,context:mapped('1=1,2; 2=3').context.replace('/a;','/a?secret=fixture;')}),/CULTURE_EVIDENCE_REQUIRED/);
});

test('multiple source references survive only in the private note; deterministic sections remain exact',async()=>{
  const plan={eyebrow:'Rubrique de test',
    intro:'Cette introduction synthétique ne constitue pas un article à publier.',
    seoDescription:'Cette description locale est limitée à la qualification.',
    summary:'Ce résumé ne se substitue pas à la vérification humaine.',
    section_titles:['Premier fait synthétique','Deuxième fait synthétique']};
  let calls=0;
  const input=mapped('1=1,2; 2=3'), evidence=cultureEvidenceFromBrief(input);
  assert.deepEqual(evidence.attribution,[[1,2],[3]]);
  const result=JSON.parse(await stagedCultureCandidate({brief:input},async request=>{
    calls++;
    assert.deepEqual(request.context.facts,facts);
    assert.deepEqual(Object.keys(request.context),['title','angle','objective','facts']);
    assert.ok(!JSON.stringify(request.context).includes('example.org'));
    return JSON.stringify(plan);
  },evidence));
  assert.equal(calls,1);
  assert.match(result.research_note,/1=1,2\n2=3/);
  assert.ok(result.research_note.includes(sources[0]));
  assert.deepEqual(result.fields.sections.flatMap(x=>x.paragraphs),facts);
  const {research_note,...reader}=result;
  assert.ok(!JSON.stringify(reader).includes('example.org'));
});
