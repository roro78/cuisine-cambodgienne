import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
const connection=process.env.SOCIAL_TEST_DATABASE_URL;
const psql=process.env.SOCIAL_TEST_PSQL ?? 'psql';
const sql=text=>{const r=spawnSync(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',text],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
const read=name=>readFileSync(new URL('../automation/n8n/'+name,import.meta.url),'utf8');
const insert=(id,day,refs='[]')=>`INSERT INTO cuisine_social.posts(source_id,source_fingerprint,source_snapshot,scheduled_date,facebook_caption,instagram_caption,image_url) VALUES ('${id}','fixture','{"sourceReferences":${refs}}','2030-01-${day}','fb','ig','https://example.com/photo.jpg');`;
test('PostgreSQL reserves a recipe and its atelier atomically and supports rollback',{skip:!connection},async()=>{
  sql(read('schema.sql'));
  sql(read('sql/social-subject-guard.sql'));
  assert.equal(sql(`SELECT cuisine_social.subject_keys('atelier:sample','{"sourceReferences":["https://www.cuisine-du-cambodge.com/recettes/sample/"]}')::text`),'{atelier:sample,recette:sample}');
  const a=spawn(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',`BEGIN;${insert('recette:sample','01')}SELECT pg_sleep(1);COMMIT;`]);
  let errors='';a.stderr.on('data',x=>errors+=x);
  await new Promise(r=>setTimeout(r,250));
  const b=spawn(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',insert('atelier:sample','02','["https://www.cuisine-du-cambodge.com/recettes/sample/"]')]);
  let duplicateError='';b.stderr.on('data',x=>duplicateError+=x);
  const [aCode,bCode]=await Promise.all([new Promise(r=>a.on('close',r)),new Promise(r=>b.on('close',r))]);
  assert.equal(aCode,0,errors);assert.notEqual(bCode,0);assert.match(duplicateError,/social_subject_already_reserved/);
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'1');
  sql(insert('recette:other','03'));
  sql(read('sql/social-subject-guard-rollback.sql'));
  const before=sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p');
  sql(insert('atelier:sample','04','["https://www.cuisine-du-cambodge.com/recettes/sample/"]'));
  sql(read('sql/social-subject-guard.sql'));
  const r=spawnSync(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',"UPDATE cuisine_social.posts SET status='publishing' WHERE source_id='atelier:sample'"],{encoding:'utf8'});
  assert.notEqual(r.status,0);assert.match(r.stderr,/social_subject_already_reserved/);
  assert.equal(sql("SELECT status FROM cuisine_social.posts WHERE source_id='atelier:sample'"),'draft');
  const ig=spawnSync(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',"UPDATE cuisine_social.posts SET ig_state='submitting' WHERE source_id='atelier:sample'"],{encoding:'utf8'});
  assert.notEqual(ig.status,0);assert.match(ig.stderr,/social_subject_already_reserved/);
  const snapshot=sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p');
  sql(read('sql/social-subject-guard-rollback.sql'));
  assert.equal(sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p'),snapshot);
  assert.ok(before);
});

test('workflow 03 automatically reviews historical conflicts for every source family', {skip: !connection}, () => {
  sql('TRUNCATE cuisine_social.posts RESTART IDENTITY');
  const groups = [
    ['recette:synthetic-dish', 'atelier:synthetic-workshop', '["https://www.cuisine-du-cambodge.com/recettes/synthetic-dish/"]'],
    ['ingredient:synthetic-paste', 'ingredient:synthetic-paste', '[]'],
    ['culture:synthetic-market', 'culture:synthetic-market', '[]'],
    ['technique:synthetic-cut', 'technique:synthetic-cut', '[]'],
  ];
  const duplicateIds = [];
  for (let index = 0; index < groups.length; index++) {
    const [original, duplicate, references] = groups[index];
    sql(insert(original, String(index * 2 + 1).padStart(2, '0')));
    sql(insert(duplicate, String(index * 2 + 2).padStart(2, '0'), references));
    duplicateIds.push(index * 2 + 2);
  }
  sql(insert('culture:unrelated-place', '09'));
  sql(`UPDATE cuisine_social.posts SET status='publishing',fb_state='published',
    ig_state='container_created',human_decision='approved',approved_at=NOW(),decided_at=NOW(),
    facebook_post_id=(100+id)::text,instagram_container_id=(200+id)::text`);
  sql("UPDATE cuisine_social.posts SET status='published',ig_state='published' WHERE id IN (1,3,5,7)");
  sql(read('sql/social-subject-guard.sql'));
  const workflow = JSON.parse(read('03-reconcile-instagram.json'));
  const query = name => workflow.nodes.find(node => node.name === name).parameters.query;
  const reserve = query('Réserver un conteneur à examiner').replaceAll('$1','NULL').replaceAll('$2','NULL');
  assert.equal(sql(reserve.replace('SELECT * FROM reserved', 'SELECT id FROM reserved')), '9');
  assert.equal(sql(`SELECT count(*) FROM cuisine_social.posts WHERE id IN (${duplicateIds.join(',')})
    AND status='manual_review' AND ig_state='manual_review' AND facebook_post_id IS NOT NULL`), '4');
  const ready = query('Enregistrer READY ou reporter').replaceAll('$1', "'FINISHED'").replaceAll('$2', '9');
  assert.match(sql(ready), /9\|submitting\|209/);
  assert.equal(sql(reserve.replace('SELECT * FROM reserved', 'SELECT id FROM reserved')), '');
  assert.equal(sql("SELECT count(*) FROM cuisine_social.posts WHERE ig_state='submitting'"), '1');
  sql(read('sql/social-subject-guard-rollback.sql'));
});

test('targeted handoff and hourly fallback serialize on the same container and never republish', {skip:!connection},async()=>{
  sql('TRUNCATE cuisine_social.posts RESTART IDENTITY');
  sql(read('sql/social-subject-guard.sql'));
  sql(insert('culture:handoff-target','10'));
  sql(insert('culture:handoff-other','11'));
  sql("UPDATE cuisine_social.posts SET status='publishing',fb_state='published',ig_state='container_created',human_decision='approved',approved_at=NOW(),decided_at=NOW(),facebook_post_id=(100+id)::text,instagram_container_id=(200+id)::text");
  const workflow=JSON.parse(read('03-reconcile-instagram.json'));
  const query=name=>workflow.nodes.find(n=>n.name===name).parameters.query;
  const reserve=(id=null,container=null)=>query('Réserver un conteneur à examiner').replaceAll('$1',id??'NULL').replaceAll('$2',container?`'${container}'`:'NULL').replace('SELECT * FROM reserved','SELECT id FROM reserved');
  const transition=(id,state)=>query('Enregistrer READY ou reporter').replaceAll('$1',`'${state}'`).replaceAll('$2',String(id));
  // Neither a stale container nor a nonexistent target can consume another queued row.
  assert.equal(sql(reserve(1,'999')),'');assert.equal(sql(reserve(99,'299')),'');
  const first=spawn(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',`SET application_name='handoff-race';BEGIN;${reserve(1,'201')};SELECT pg_sleep(1);COMMIT;`]);
  let error='';first.stderr.on('data',d=>error+=d);
  const done=new Promise(resolve=>first.on('close',resolve));
  for(let i=0;i<30;i++){
    if(sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='handoff-race' AND wait_event='PgSleep'")==='1')break;
    assert.notEqual(i,29,'first reservation never reached the lock barrier');
    await new Promise(r=>setTimeout(r,20));
  }
  assert.equal(sql(reserve(1,'201')),''); // simultaneous second handoff
  assert.equal(sql(reserve()),'2'); // simultaneous hourly worker skips the locked target
  assert.equal(await done,0,error);
  assert.equal(sql("SELECT ig_state FROM cuisine_social.posts WHERE id=1"),'checking');
  assert.match(sql(transition(1,'IN_PROGRESS')),/1\|container_created\|201/);
  // Read-only Meta IN_PROGRESS requeues the same container, never creates another one.
  assert.equal(sql(reserve(1,'201')),'1');
  assert.match(sql(transition(1,'FINISHED')),/1\|submitting\|201/);
  assert.equal(sql(reserve(1,'201')),'');
  const persist=query('Persister publication Instagram').replaceAll('$1',"'3001'").replaceAll('$2','1');
  assert.match(sql(persist),/1\|published\|3001/);
  assert.match(sql(persist),/^(?:UPDATE 0)?$/);assert.equal(sql(reserve(1,'201')),'');
  assert.equal(sql("SELECT facebook_post_id||'|'||instagram_container_id FROM cuisine_social.posts WHERE id=1"),'101|201');
  assert.match(sql(transition(2,'ERROR')),/2\|manual_review\|202/);
  assert.equal(sql(reserve()),'');
});

test('partial, terminal and ambiguous publication states remain excluded from the new trigger', {skip:!connection},()=>{
  sql('TRUNCATE cuisine_social.posts RESTART IDENTITY');
  for(let i=1;i<=8;i++)sql(insert('culture:isolated-'+i,String(i+11)));
  sql("UPDATE cuisine_social.posts SET status='publishing',fb_state='published',ig_state='container_created',human_decision='approved',approved_at=NOW(),decided_at=NOW(),facebook_post_id=(100+id)::text,instagram_container_id=(200+id)::text");
  sql("UPDATE cuisine_social.posts SET ig_state=CASE id WHEN 1 THEN 'creating' WHEN 2 THEN 'checking' WHEN 3 THEN 'submitting' WHEN 4 THEN 'manual_review' WHEN 5 THEN 'published' ELSE ig_state END WHERE id<=5");
  sql("UPDATE cuisine_social.posts SET instagram_post_id='3005',status='published' WHERE id=5");
  sql("UPDATE cuisine_social.posts SET fb_state='submitting' WHERE id=6");
  sql("UPDATE cuisine_social.posts SET human_decision='rejected',approved_at=NULL WHERE id=7");
  // A stored Instagram ID also prevents publication if an inconsistent legacy state says container_created.
  sql("UPDATE cuisine_social.posts SET instagram_post_id='3008' WHERE id=8");
  const w=JSON.parse(read('03-reconcile-instagram.json'));
  const reserve=w.nodes.find(n=>n.name==='Réserver un conteneur à examiner').parameters.query;
  for(let i=1;i<=8;i++)assert.equal(sql(reserve.replaceAll('$1',String(i)).replaceAll('$2',`'${200+i}'`)),'');
  assert.equal(sql(reserve.replaceAll('$1','NULL').replaceAll('$2','NULL')),'');
});

test('certain-failure retry serializes two workers, preserves Facebook, and rejoins the same handoff', {skip:!connection},async()=>{
 sql('TRUNCATE cuisine_social.posts RESTART IDENTITY');
 sql(insert('culture:retry-fixture','21'));
 const workflow=JSON.parse(read('03-reconcile-instagram.json'));
 const query=name=>workflow.nodes.find(n=>n.name===name).parameters.query;
 sql(`UPDATE cuisine_social.posts SET status='publishing',fb_state='published',ig_state='creating',human_decision='approved',approved_at=NOW(),decided_at=NOW(),facebook_post_id='71001',instagram_create_retry_at=NOW()-INTERVAL '1 min',source_snapshot='{"socialRights":{"approved":true,"sha256":"${'a'.repeat(64)}"}}'`);
 sql(`UPDATE cuisine_social.posts SET source_snapshot=source_snapshot||jsonb_build_object('_social_approval_seal',encode(sha256(convert_to(jsonb_build_array(facebook_caption,instagram_caption,image_url,source_snapshot->'socialRights')::text,'UTF8')),'hex'))`);
 assert.match(sql(query('Choisir une reprise Instagram admissible')),/^1\|a{64}$/);
 const reserve=query('Réserver la seule nouvelle création Instagram').replaceAll('$1','1').replaceAll('$2',`'${'a'.repeat(64)}'`);
 const first=spawn(psql,[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',`SET application_name='retry-race';BEGIN;${reserve};SELECT pg_sleep(1);COMMIT;`]);
 let error='';first.stderr.on('data',d=>error+=d);const done=new Promise(resolve=>first.on('close',resolve));
 for(let i=0;i<30;i++){
  if(sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='retry-race' AND wait_event='PgSleep'")==='1')break;
  assert.notEqual(i,29,'retry lock barrier not reached');await new Promise(r=>setTimeout(r,20));
 }
 assert.equal(sql(reserve),'');assert.equal(await done,0,error);assert.equal(sql(reserve),'');
 assert.equal(sql("SELECT facebook_post_id||'|'||instagram_create_retry_count||'|'||(instagram_create_retry_at IS NULL)::text FROM cuisine_social.posts"),'71001|1|true');
 const save=query('Enregistrer le résultat de la reprise Instagram').replaceAll('$1',"'72001'").replaceAll('$2','1').replaceAll('$3',"'created'");
 assert.match(sql(save),/^1\|published\|container_created\|72001(?:\nUPDATE 1)?$/);assert.match(sql(save),/^(?:UPDATE 0)?$/);
 assert.equal(sql(reserve),'');
 const check=query('Réserver un conteneur à examiner').replaceAll('$1','1').replaceAll('$2',"'72001'");
 assert.match(sql(check),/72001/);
 const ready=query('Enregistrer READY ou reporter').replaceAll('$1',"'IN_PROGRESS'").replaceAll('$2','1');
 assert.equal(sql(ready),'1|container_created|72001');assert.equal(sql(reserve),'');
 assert.equal(sql("SELECT facebook_post_id FROM cuisine_social.posts"),'71001');
});

test('retry excludes stale approvals, ambiguous outcomes, terminal IDs and subject conflicts', {skip:!connection},()=>{
 sql('TRUNCATE cuisine_social.posts RESTART IDENTITY');
 for(let i=1;i<=9;i++)sql(insert('culture:retry-negative-'+i,String(i+21)));
 sql(`UPDATE cuisine_social.posts SET status='publishing',fb_state='published',ig_state='creating',human_decision='approved',approved_at=NOW(),decided_at=NOW(),facebook_post_id=(71000+id)::text,instagram_create_retry_at=NOW()-INTERVAL '1 min',source_snapshot='{"socialRights":{"approved":true,"sha256":"${'a'.repeat(64)}"}}'`);
 sql(`UPDATE cuisine_social.posts SET source_snapshot=source_snapshot||jsonb_build_object('_social_approval_seal',encode(sha256(convert_to(jsonb_build_array(facebook_caption,instagram_caption,image_url,source_snapshot->'socialRights')::text,'UTF8')),'hex'))`);
 sql("UPDATE cuisine_social.posts SET instagram_create_retry_at=NULL WHERE id=1");
 sql("UPDATE cuisine_social.posts SET instagram_create_retry_count=1 WHERE id=2");
 sql("UPDATE cuisine_social.posts SET facebook_caption='changed after approval' WHERE id=3");
 sql("UPDATE cuisine_social.posts SET human_decision='revision_requested' WHERE id=4");
 sql("UPDATE cuisine_social.posts SET instagram_container_id='72005' WHERE id=5");
 sql("UPDATE cuisine_social.posts SET instagram_post_id='73006' WHERE id=6");
 sql("UPDATE cuisine_social.posts SET ig_state='submitting' WHERE id=7");
 sql("UPDATE cuisine_social.posts SET fb_state='submitting' WHERE id=8");
 sql("UPDATE cuisine_social.posts SET instagram_create_retry_at=NOW()+INTERVAL '1 hour' WHERE id=9");
 const w=JSON.parse(read('03-reconcile-instagram.json'));const query=name=>w.nodes.find(n=>n.name===name).parameters.query;
 assert.equal(sql(query('Choisir une reprise Instagram admissible')),'');
 for(let i=1;i<=9;i++)assert.equal(sql(query('Réserver la seule nouvelle création Instagram').replaceAll('$1',String(i)).replaceAll('$2',`'${'a'.repeat(64)}'`)),'');
 // A legacy conflict introduced before the subject guard is also excluded from creation retries.
 sql(read('sql/social-subject-guard-rollback.sql'));
 sql(insert('culture:retry-negative-9','31'));
 sql("UPDATE cuisine_social.posts SET instagram_create_retry_at=NOW()-INTERVAL '1 min' WHERE id=9");
 sql(read('sql/social-subject-guard.sql'));
 assert.equal(sql(query('Réserver la seule nouvelle création Instagram').replaceAll('$1','9').replaceAll('$2',`'${'a'.repeat(64)}'`)),'');
 assert.equal(sql(query('Choisir une reprise Instagram admissible')),'');
 assert.equal(sql("SELECT status||'|'||ig_state||'|'||facebook_post_id FROM cuisine_social.posts WHERE id=9"),'manual_review|manual_review|71009');
});
