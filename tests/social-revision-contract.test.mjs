import {test} from 'node:test';import assert from 'node:assert/strict';
import {prepareSocialRevision,revisionParameters} from '../scripts/social-revision-contract.mjs';
const rights={approved:true,sha256:'a'.repeat(64),originalSha256:'b'.repeat(64),author:'Photographer',license:'CC BY-SA 2.0',original:'https://commons.wikimedia.org/wiki/File:Example.jpg',adaptation:'Square crop',credit:'Photographer · CC BY-SA 2.0 · Square crop · https://creativecommons.org/licenses/by-sa/2.0/'};
const row=()=>({id:'9223372036854775806',source_id:'recette:example',source_fingerprint:'1234567890abcdef',source_snapshot:{id:'recette:example',fingerprint:'1234567890abcdef',facts:['A grounded catalog fact.'],socialRights:structuredClone(rights),_social_approval_seal:'old-seal',_social_approval_history:[{revision:'old'}]},status:'revision_requested',human_decision:'revision_requested',human_note:'Please revise',fb_state:'pending',ig_state:'pending',approved_at:null,facebook_caption:'Facebook old',instagram_caption:'Instagram old',image_url:'https://www.cuisine-du-cambodge.com/social-assets/recette-example-v20261126.jpg'});
const request=()=>({expectedRevision:'initial',targets:['facebook'],note:'Text correction',facebook_caption:'New Facebook text'});
test('Facebook revision preserves Instagram, source facts, photo and original row; approval is invalidated',()=>{
 const current=row(),before=structuredClone(current),p=prepareSocialRevision(current,request(),{nonce:'revision-0001'});
 assert.deepEqual(current,before);assert.equal(p.id,current.id);assert.equal(p.candidate.instagram_caption,current.instagram_caption);
 assert.equal(p.candidate.image_url,current.image_url);assert.deepEqual(p.candidate.source_snapshot.facts,current.source_snapshot.facts);
 assert.deepEqual(p.candidate.source_snapshot.socialRights,current.source_snapshot.socialRights);
 assert.equal(p.candidate.facebook_caption,'New Facebook text');assert.ok(!p.candidate.facebook_caption.includes(rights.credit));
 assert.equal(p.candidate.status,'draft');assert.equal(p.candidate.approved_at,null);assert.equal(p.candidate.human_decision,null);
 assert.ok(!('_social_approval_seal' in p.candidate.source_snapshot));assert.ok(!('_social_approval_history' in p.candidate.source_snapshot));
 assert.deepEqual(p.expectedSnapshot,current.source_snapshot);assert.equal(revisionParameters(p).length,10);
});
test('Instagram-only and combined revisions retain rights internally without caption attribution',()=>{
 for(const scope of [['instagram'],['facebook','instagram']]){
  const r={...request(),targets:scope,instagram_caption:'New Instagram text'};if(!scope.includes('facebook'))delete r.facebook_caption;
  const p=prepareSocialRevision(row(),r);assert.equal(p.candidate.instagram_caption,'New Instagram text');assert.deepEqual(p.candidate.source_snapshot.socialRights,rights);
  if(!scope.includes('facebook'))assert.equal(p.candidate.facebook_caption,'Facebook old');
 }
});
for(const [field,value] of [['status','published'],['status','publishing'],['status','manual_review'],['fb_state','published'],['ig_state','creating'],['ig_state','submitting'],['instagram_container_id','container-id'],['facebook_post_id','fb-id'],['instagram_post_id','ig-id'],['approved_at','date'],['publishing_started_at','date']])test('no rewrite once '+field+'='+value,()=>{
 const current=row();current[field]=value;assert.throws(()=>prepareSocialRevision(current,request()),/revision_publication_started/);
});
test('stale version, missing note, empty scope and edits outside scope fail',()=>{
 for(const patch of [{expectedRevision:'old'},{note:''},{targets:[]},{targets:['facebook','facebook']},{instagram_caption:'out of scope'}])assert.throws(()=>prepareSocialRevision(row(),{...request(),...patch}));
});
test('qualified image changes only its scope and removes old caption credits',()=>{
 const current=row();for(const key of ['facebook_caption','instagram_caption'])current[key]+='\n\n'+rights.credit;
 const nextRights={...rights,sha256:'c'.repeat(64),originalSha256:'d'.repeat(64),original:'https://example.invalid/another.jpg',generated:true,license:'CC0 1.0',author:'Another photographer',credit:'Another photographer · CC0 1.0'};
 const image={sourceId:current.source_id,fingerprint:current.source_fingerprint,verifiedSha256:nextRights.sha256,rights:nextRights,imageUrl:'https://n8n.orvekio.com/cdc-social-media/sha256/'+nextRights.sha256+'.jpg'};
 const p=prepareSocialRevision(current,{expectedRevision:'initial',targets:['image'],note:'A qualified alternative'}, {qualifiedImage:image});
 for(const key of ['facebook_caption','instagram_caption']){assert.equal(p.candidate[key],key==='facebook_caption'?'Facebook old':'Instagram old');assert.ok(!p.candidate[key].includes(rights.credit));assert.ok(!p.candidate[key].includes(nextRights.credit));}
 assert.equal(p.candidate.source_snapshot.socialRights.sha256,nextRights.sha256);
 assert.throws(()=>prepareSocialRevision(current,request(),{qualifiedImage:image}),/revision_outside_scope/);
 assert.throws(()=>prepareSocialRevision(current,{expectedRevision:'initial',targets:['image'],note:'Change image'}),/not_qualified/);
 for(const patch of [{sourceId:'recette:other'},{verifiedSha256:'d'.repeat(64)},{imageUrl:'https://evil.example/a.jpg'}])assert.throws(()=>prepareSocialRevision(current,{expectedRevision:'initial',targets:['image'],note:'Change image'},{qualifiedImage:{...image,...patch}}));
});
test('caption length, control bytes and identical content cannot create a fake revision',()=>{
 assert.throws(()=>prepareSocialRevision(row(),{...request(),facebook_caption:'x'.repeat(2201)}),/caption_invalid/);
 assert.throws(()=>prepareSocialRevision(row(),{...request(),facebook_caption:'abc\u0000def'}),/caption_invalid/);
 const current=row();current.source_snapshot.socialRights={...rights,generated:true};
 assert.throws(()=>prepareSocialRevision(current,{...request(),facebook_caption:current.facebook_caption}),/unchanged/);
});
test('a new revision clears only the previous delivery reservation, preserving its expected snapshot',()=>{
 const current=row();current.source_snapshot._social_validation_delivery={revision:'initial',execution:'fixture',reserved_at:'2035-01-01'};
 const p=prepareSocialRevision(current,request(),{nonce:'revision-0002'});
 assert.deepEqual(p.expectedSnapshot._social_validation_delivery,current.source_snapshot._social_validation_delivery);
 assert.ok(!('_social_validation_delivery' in p.candidate.source_snapshot));
 assert.equal(current.source_snapshot._social_validation_delivery.revision,'initial');
});

