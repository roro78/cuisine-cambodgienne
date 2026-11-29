import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
const connection=process.env.SOCIAL_TEST_DATABASE_URL;
const psql=process.env.SOCIAL_TEST_PSQL ?? 'psql';
const sql=text=>{const r=spawnSync(psql,[connection,'-XAt','-v','ON_ERROR_STOP=1','-c',text],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
const read=name=>readFileSync(new URL('../automation/n8n/'+name,import.meta.url),'utf8');
const insert=(id,day,refs='[]')=>`INSERT INTO cuisine_social.posts(source_id,source_fingerprint,source_snapshot,scheduled_date,facebook_caption,instagram_caption,image_url) VALUES ('${id}','fixture','{"sourceReferences":${refs}}','2030-01-${day}','fb','ig','https://example.com/photo.jpg');`;
test('PostgreSQL reserves a recipe and its atelier atomically and supports rollback',{skip:!connection},async()=>{
  sql(read('schema.sql'));
  sql(read('sql/social-subject-guard.sql'));
  assert.equal(sql(`SELECT cuisine_social.subject_keys('atelier:sample','{"sourceReferences":["https://www.cuisine-du-cambodge.com/recettes/sample/"]}')::text`),'{atelier:sample,recette:sample}');
  const a=spawn(psql,[connection,'-XAt','-v','ON_ERROR_STOP=1','-c',`BEGIN;${insert('recette:sample','01')}SELECT pg_sleep(1);COMMIT;`]);
  let errors='';a.stderr.on('data',x=>errors+=x);
  await new Promise(r=>setTimeout(r,250));
  const b=spawn(psql,[connection,'-XAt','-v','ON_ERROR_STOP=1','-c',insert('atelier:sample','02','["https://www.cuisine-du-cambodge.com/recettes/sample/"]')]);
  let duplicateError='';b.stderr.on('data',x=>duplicateError+=x);
  const [aCode,bCode]=await Promise.all([new Promise(r=>a.on('close',r)),new Promise(r=>b.on('close',r))]);
  assert.equal(aCode,0,errors);assert.notEqual(bCode,0);assert.match(duplicateError,/social_subject_already_reserved/);
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'1');
  sql(insert('recette:other','03'));
  sql(read('sql/social-subject-guard-rollback.sql'));
  const before=sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p');
  sql(insert('atelier:sample','04','["https://www.cuisine-du-cambodge.com/recettes/sample/"]'));
  sql(read('sql/social-subject-guard.sql'));
  const r=spawnSync(psql,[connection,'-XAt','-v','ON_ERROR_STOP=1','-c',"UPDATE cuisine_social.posts SET status='publishing' WHERE source_id='atelier:sample'"],{encoding:'utf8'});
  assert.notEqual(r.status,0);assert.match(r.stderr,/social_subject_already_reserved/);
  assert.equal(sql("SELECT status FROM cuisine_social.posts WHERE source_id='atelier:sample'"),'draft');
  const ig=spawnSync(psql,[connection,'-XAt','-v','ON_ERROR_STOP=1','-c',"UPDATE cuisine_social.posts SET ig_state='submitting' WHERE source_id='atelier:sample'"],{encoding:'utf8'});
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
  const reserve = query('Réserver un conteneur à examiner');
  assert.equal(sql(reserve.replace('SELECT * FROM reserved', 'SELECT id FROM reserved')), '9');
  assert.equal(sql(`SELECT count(*) FROM cuisine_social.posts WHERE id IN (${duplicateIds.join(',')})
    AND status='manual_review' AND ig_state='manual_review' AND facebook_post_id IS NOT NULL`), '4');
  const ready = query('Enregistrer READY ou reporter').replaceAll('$1', "'FINISHED'").replaceAll('$2', '9');
  assert.match(sql(ready), /9\|submitting\|209/);
  assert.equal(sql(reserve.replace('SELECT * FROM reserved', 'SELECT id FROM reserved')), '');
  assert.equal(sql("SELECT count(*) FROM cuisine_social.posts WHERE ig_state='submitting'"), '1');
  sql(read('sql/social-subject-guard-rollback.sql'));
});
