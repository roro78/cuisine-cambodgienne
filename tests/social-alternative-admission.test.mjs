import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyAlternativeCatalog} from '../scripts/social-alternative-admission.mjs';
const id='recette:amok-trey', digest=c=>c.repeat(64);
const sources={[id]:{fingerprint:'a'.repeat(16),rights:{sha256:digest('c'),originalSha256:digest('d'),original:'https://example.invalid/original'}}};
function fixture(){
 const rights={approved:true,generated:false,license:'CC0 1.0',author:'Fixture',original:'https://example.invalid/alternative',adaptation:'Fixture crop',credit:'Fixture',sha256:digest('a'),originalSha256:digest('b')};
 return {sourceId:id,fingerprint:sources[id].fingerprint,imageUrl:'https://www.cuisine-du-cambodge.com/social-assets/fixture-alt.jpg',rights,evidence:{reviewReference:'fixture',visualReviewReference:'fixture',rightsReviewReference:'fixture',checkedAt:'2026-12-03T00:00:00Z',publicHttp:200,deliveryHttp:200,publicDecodedJpeg:true,deliveryDecodedJpeg:true,width:1080,height:1080,publicSha256:rights.sha256,deliverySha256:rights.sha256,originalSha256:rights.originalSha256,deliveryUrl:'https://n8n.orvekio.com/cdc-social-media/sha256/'+rights.sha256+'.jpg'}};
}
test('admit complete fixture without modifying input',()=>{const q=fixture(),before=JSON.stringify(q);const result=qualifyAlternativeCatalog([q],sources);assert.equal(result.catalog[id].length,1);assert.equal(result.excluded.length,0);assert.equal(JSON.stringify(q),before);assert.notEqual(result.catalog[id][0].rights,q.rights);});
for(const [name,mutate,reason] of [
 ['unknown source',q=>q.sourceId='recette:unknown','unknown_source'],
 ['fingerprint mismatch',q=>q.fingerprint='b'.repeat(16),'source_fingerprint_mismatch'],
 ['unapproved rights',q=>q.rights.approved=false,'rights_incomplete'],
 ['unqualified attribution',q=>q.rights.license='CC BY-SA 4.0','caption_attribution_unqualified'],
 ['external URL',q=>q.imageUrl='https://example.invalid/a.jpg','invalid_public_url'],
 ['HTTP 404',q=>q.evidence.publicHttp=404,'media_evidence_incomplete'],
 ['wrong digest',q=>q.evidence.deliverySha256=digest('e'),'media_evidence_incomplete'],
 ['invalid JPEG',q=>q.evidence.publicDecodedJpeg=false,'media_evidence_incomplete'],
 ['missing review',q=>delete q.evidence.visualReviewReference,'media_evidence_incomplete'],
 ['same original',q=>{q.rights.originalSha256=digest('d');q.evidence.originalSha256=digest('d');},'original_or_previously_used'],
 ['wrong width',q=>q.evidence.width=720,'media_evidence_incomplete'],
 ['wrong mirror',q=>q.evidence.deliveryUrl='https://example.invalid/image.jpg','media_evidence_incomplete']
])test(name,()=>{const q=fixture();mutate(q);const result=qualifyAlternativeCatalog([q],sources);assert.equal(Object.keys(result.catalog).length,0);assert.equal(result.excluded[0].reason,reason);});
test('reject duplicate alternative',()=>{const r=qualifyAlternativeCatalog([fixture(),fixture()],sources);assert.equal(r.catalog[id].length,1);assert.equal(r.excluded[0].reason,'duplicate_alternative');});
test('empty inventory never creates approvals',()=>{const r=qualifyAlternativeCatalog([],sources);assert.equal(Object.keys(r.catalog).length,0);assert.equal(r.excluded.length,0);});
