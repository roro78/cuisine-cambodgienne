import {test} from 'node:test';import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';import {readFileSync} from 'node:fs';
import {prepareSocialRevision,revisionCompareAndSwapSql,revisionParameters} from '../scripts/social-revision-contract.mjs';
import {validationDeliveryReservationSql} from '../scripts/social-validation-delivery.mjs';
import {prepareAndroidRevisions} from '../scripts/prepare-social-android-revisions.mjs';
const psql=process.env.SOCIAL_REVISION_TEST_PSQL,connection=process.env.SOCIAL_REVISION_TEST_DATABASE_URL??'cdc_social_revision_qualification';
const query=text=>{const r=spawnSync(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',text],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim()};
const quote=x=>"'"+String(x).replaceAll("'","''")+"'";
const initial={source_id:'recette:fixture',source_fingerprint:'1234567890abcdef',source_snapshot:{id:'recette:fixture',fingerprint:'1234567890abcdef',socialRights:{approved:true,generated:true,sha256:'a'.repeat(64),originalSha256:'b'.repeat(64),author:'Fixture',license:'Création éditoriale interne',original:'https://example.org/a.jpg',adaptation:'Fixture',credit:'Fixture'},_social_approval_seal:'old-seal',_social_approval_history:[{revision:'earlier'}]},facebook_caption:'fb',instagram_caption:'ig',image_url:'https://www.cuisine-du-cambodge.com/social-assets/recette-fixture.jpg'};
const setup=()=>{
 assert.equal(query('SELECT current_database()'),'cdc_social_revision_qualification','never use a production database for these fixtures');
 query('DROP SCHEMA IF EXISTS cuisine_social CASCADE;'+readFileSync(new URL('../automation/n8n/schema.sql',import.meta.url),'utf8'));
 query(`INSERT INTO cuisine_social.posts(source_id,source_fingerprint,source_snapshot,scheduled_date,facebook_caption,instagram_caption,image_url,status,human_decision,human_note,decided_at) VALUES (${[initial.source_id,initial.source_fingerprint,JSON.stringify(initial.source_snapshot),'2035-01-01',initial.facebook_caption,initial.instagram_caption,initial.image_url,'revision_requested','revision_requested','Correction requested','2034-12-31T12:00:00Z'].map(quote).join(',')});`);
 return JSON.parse(query('SELECT to_jsonb(p) FROM cuisine_social.posts p WHERE id=1'));
};
const prepared=current=>prepareSocialRevision(current,{expectedRevision:'initial',targets:['facebook'],note:'Change Facebook only',facebook_caption:'A new Facebook caption'}, {nonce:'fixture-revision-001'});
const statement=p=>{
 let text=revisionCompareAndSwapSql.trim().replace(/;$/,'');
 // Substitute only the ten parameter tokens, in one pass, as SQL literals.
 const values=revisionParameters(p);return 'WITH edited AS ('+text.replace(/\$(10|[1-9])\b/g,(_,n)=>quote(values[Number(n)-1]))+') SELECT count(*) FROM edited;';
};
test('isolated PostgreSQL preserves history and applies exactly one version',{skip:!psql},()=>{
 const current=setup(),p=prepared(current);assert.equal(query(statement(p)),'1');assert.equal(query(statement(p)),'0');
 const after=JSON.parse(query('SELECT to_jsonb(p) FROM cuisine_social.posts p WHERE id=1'));
 assert.equal(after.status,'draft');assert.equal(after.instagram_caption,current.instagram_caption);assert.equal(after.image_url,current.image_url);
 for(const field of ['approved_at','human_decision','human_note','decided_at'])assert.equal(after[field],null);
 assert.equal(after.source_snapshot._social_approval_history.length,2);
 const previous=after.source_snapshot._social_approval_history[1];assert.equal(previous.source_snapshot._social_approval_seal,'old-seal');assert.equal(previous.human_note,'Correction requested');
 assert.ok(!('_social_approval_seal' in after.source_snapshot));
});
test('isolated PostgreSQL rejects partial publication and changed content',{skip:!psql},()=>{
 for(const mutation of ["fb_state='published',facebook_post_id='fb-id'","ig_state='creating'","instagram_container_id='container'","status='approved',approved_at=NOW()","facebook_caption='concurrent edit'"]){
  const current=setup(),p=prepared(current);query('UPDATE cuisine_social.posts SET '+mutation+' WHERE id=1');
  const before=query('SELECT to_jsonb(p) FROM cuisine_social.posts p');assert.equal(query(statement(p)),'0');assert.equal(query('SELECT to_jsonb(p) FROM cuisine_social.posts p'),before);
 }
});
test('isolated PostgreSQL concurrent updates produce one winner',{skip:!psql},async()=>{
 const current=setup(),p=prepared(current),sql=statement(p);
 const a=spawn(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c','BEGIN;'+sql+"SELECT 'LOCKED';SELECT pg_sleep(0.8);COMMIT;"],{stdio:['ignore','pipe','pipe']});
 let out='',err='';a.stderr.on('data',x=>err+=x);const done=new Promise(r=>a.on('close',r));
 await new Promise((resolve,reject)=>{a.stdout.on('data',x=>{out+=x;if(out.includes('LOCKED'))resolve()});a.on('error',reject);a.on('close',code=>{if(!out.includes('LOCKED'))reject(Error('first reservation failed '+code+' '+err))})});
 const second=spawnSync(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',sql],{encoding:'utf8'});
 assert.equal(second.status,0,second.stderr);assert.equal(second.stdout.trim(),'0');assert.equal(await done,0,err);assert.equal(out.split('\n')[0],'1');
});
const literalStatement=(sql,args)=>'WITH changed AS ('+sql.trim().replace(/;$/,'').replace(/\$(\d+)\b/g,(_,n)=>quote(args[Number(n)-1]))+') SELECT count(*) FROM changed;';
test('isolated PostgreSQL approval accepts only the new version and seals it once',{skip:!psql},()=>{
 const current=setup(),p=prepared(current);assert.equal(query(statement(p)),'1');
 const original=JSON.parse(readFileSync(new URL('../automation/n8n/01-drafts-email-approval.json',import.meta.url)));
 const sql=prepareAndroidRevisions(original).nodes.find(n=>n.name==='Persister la décision humaine').parameters.query;
 const approve=revision=>query(literalStatement(sql,['approved','Read and approved','1',revision]));
 assert.equal(approve('initial'),'0');assert.equal(approve('fixture-revision-001'),'1');assert.equal(approve('fixture-revision-001'),'0');
 const after=JSON.parse(query('SELECT to_jsonb(p) FROM cuisine_social.posts p WHERE id=1'));
 assert.equal(after.status,'approved');assert.equal(after.human_decision,'approved');assert.ok(after.approved_at);assert.match(after.source_snapshot._social_approval_seal,/^[a-f0-9]{64}$/);
});
test('isolated PostgreSQL reserves delivery once and never expires an ambiguous attempt',{skip:!psql},()=>{
 setup();query("UPDATE cuisine_social.posts SET status='draft',human_decision=NULL WHERE id=1");
 const reserve=()=>query(literalStatement(validationDeliveryReservationSql,['1','initial','fixture-execution']));
 assert.equal(reserve(),'1');assert.equal(reserve(),'0');
 query("UPDATE cuisine_social.posts SET source_snapshot=jsonb_set(source_snapshot,'{_social_validation_delivery,reserved_at}',to_jsonb('1900-01-01T00:00:00Z'::text)) WHERE id=1");
 assert.equal(reserve(),'0');
 query("UPDATE cuisine_social.posts SET status='revision_requested',human_decision='revision_requested' WHERE id=1");
 const current=JSON.parse(query('SELECT to_jsonb(p) FROM cuisine_social.posts p WHERE id=1'));
 const p=prepared(current);assert.equal(query(statement(p)),'1');
 assert.equal(query(literalStatement(validationDeliveryReservationSql,['1','initial','old-version'])),'0');
 assert.equal(query(literalStatement(validationDeliveryReservationSql,['1','fixture-revision-001','new-version'])),'1');
 const history=JSON.parse(query("SELECT source_snapshot->'_social_approval_history' FROM cuisine_social.posts WHERE id=1"));
 assert.equal(history.at(-1).source_snapshot._social_validation_delivery.execution,'fixture-execution');
});
test('isolated PostgreSQL concurrent delivery reservations have one winner',{skip:!psql},async()=>{
 setup();query("UPDATE cuisine_social.posts SET status='draft',human_decision=NULL WHERE id=1");
 const sql=literalStatement(validationDeliveryReservationSql,['1','initial','execution-a']);
 const a=spawn(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c','BEGIN;'+sql+"SELECT 'LOCKED';SELECT pg_sleep(0.8);COMMIT;"],{stdio:['ignore','pipe','pipe']});
 let out='',err='';a.stderr.on('data',x=>err+=x);const done=new Promise(r=>a.on('close',r));
 await new Promise((resolve,reject)=>{a.stdout.on('data',x=>{out+=x;if(out.includes('LOCKED'))resolve()});a.on('error',reject);a.on('close',code=>{if(!out.includes('LOCKED'))reject(Error('delivery reservation failed '+code+' '+err))})});
 const b=spawnSync(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',literalStatement(validationDeliveryReservationSql,['1','initial','execution-b'])],{encoding:'utf8'});
 assert.equal(b.status,0,b.stderr);assert.equal(b.stdout.trim(),'0');assert.equal(await done,0,err);assert.equal(out.split('\n')[0],'1');
});

