import test, {before, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawn, spawnSync} from 'node:child_process';

const connection=process.env.SOCIAL_TEST_DATABASE_URL;
const psql=process.env.SOCIAL_TEST_PSQL ?? 'psql';
const args=text=>[connection,'-XAtq','-v','ON_ERROR_STOP=1','-c',text];
const result=text=>spawnSync(psql,args(text),{encoding:'utf8'});
const sql=text=>{const r=result(text);assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
const read=name=>readFileSync(new URL('../automation/n8n/'+name,import.meta.url),'utf8');
const quote=value=>"'"+String(value).replaceAll("'","''")+"'";
const options={skip:!connection};
const workflow=JSON.parse(read('03-reconcile-instagram.json'));
const query=name=>workflow.nodes.find(node=>node.name===name).parameters.query;
const forward=()=>sql(read('sql/social-editorial-identity.sql'));
const rollback=()=>sql(read('sql/social-editorial-identity-rollback.sql'));
const snapshot=(source,refs=[])=>({id:source,kind:source.split(':')[0],sourceReferences:refs});
const recipe='recette:synthetic-lok-lak';
const atelier='atelier:synthetic-lok-lak-workshop';
const reference='https://www.cuisine-du-cambodge.com/recettes/synthetic-lok-lak/';
const insert=(source,day,{data=snapshot(source),id}={})=>`INSERT INTO cuisine_social.posts
  (${id===undefined?'':'id,'}source_id,source_fingerprint,source_snapshot,scheduled_date,facebook_caption,instagram_caption,image_url)
  ${id===undefined?'':'OVERRIDING SYSTEM VALUE '}
  VALUES (${id===undefined?'':id+','}${quote(source)},'synthetic-version',${quote(JSON.stringify(data))}::jsonb,
  '2030-01-${String(day).padStart(2,'0')}','synthetic facebook','synthetic instagram',
  ${quote('https://www.cuisine-du-cambodge.com/social-assets/'+source.replace(':','-')+'.jpg')});`;
const conflict=(id,source,data)=>sql(`SELECT cuisine_social.subject_conflict(${id},${quote(source)},${quote(JSON.stringify(data))}::jsonb)`);
const rejected=text=>{const r=result(text);assert.notEqual(r.status,0);assert.match(r.stderr,/social_subject_already_reserved/);};
const reserve=(id,container)=>query('Réserver un conteneur à examiner')
  .replaceAll('$1',String(id)).replaceAll('$2',quote(container)).replace('SELECT * FROM reserved','SELECT id FROM reserved');
const transition=(id,state)=>query('Enregistrer READY ou reporter').replaceAll('$1',quote(state)).replaceAll('$2',String(id));
const published=(id)=>`UPDATE cuisine_social.posts SET status='published',fb_state='published',ig_state='published',
  human_decision='approved',approved_at=NOW(),decided_at=NOW(),facebook_post_id='600${id}',
  instagram_container_id='700${id}',instagram_post_id='800${id}' WHERE id=${id};`;
const queued=(id,container)=>`UPDATE cuisine_social.posts SET status='publishing',fb_state='published',ig_state='container_created',
  human_decision='approved',approved_at=NOW(),decided_at=NOW(),facebook_post_id='600${id}',
  instagram_container_id=${quote(container)} WHERE id=${id};`;

before(()=>{
  if(!connection)return;
  sql(read('schema.sql'));
  sql(read('sql/social-subject-guard-rollback.sql'));
  sql(read('sql/social-subject-guard.sql'));
});
beforeEach(()=>{
  if(!connection)return;
  sql('TRUNCATE cuisine_social.posts RESTART IDENTITY');
  forward();
});

test('editorial family requires a valid stable ID and matching snapshot identity',options,()=>{
  for(const kind of ['recette','atelier','ingredient','technique','culture']){
    const source=kind+':synthetic-item';
    assert.equal(sql(`SELECT cuisine_social.editorial_kind(${quote(source)},${quote(JSON.stringify(snapshot(source)))}::jsonb)`),kind);
  }
  for(const data of [{}, {id:atelier}, {kind:'atelier'}, {id:atelier,kind:'recette'}, {id:'atelier:other',kind:'atelier'}]){
    assert.equal(sql(`SELECT cuisine_social.editorial_kind(${quote(atelier)},${quote(JSON.stringify(data))}::jsonb) IS NULL`),'t');
  }
  assert.equal(sql(`SELECT cuisine_social.editorial_kind('atelier:../invalid','{"id":"atelier:../invalid","kind":"atelier"}') IS NULL`),'t');
});

test('old guard reproduces the false recipe/workshop conflict before the forward migration',options,()=>{
  rollback();
  sql(insert(recipe,1));
  const before=sql('SELECT md5(to_jsonb(p)::text) FROM cuisine_social.posts p WHERE id=1');
  rejected(insert(atelier,2,{data:snapshot(atelier,[reference])}));
  forward();
  sql(insert(atelier,2,{data:snapshot(atelier,[reference])}));
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'2');
  assert.equal(sql('SELECT md5(to_jsonb(p)::text) FROM cuisine_social.posts p WHERE id=1'),before);
});

test('a second recipe of the same subject remains blocked',options,()=>{
  sql(insert(recipe,1));
  rejected(insert(recipe,2));
  const alias='recette:synthetic-recipe-alias';
  rejected(insert(alias,3,{data:snapshot(alias,[reference])}));
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'1');
});

test('a second workshop of the same subject remains blocked',options,()=>{
  sql(insert(atelier,1,{data:snapshot(atelier,[reference])}));
  rejected(insert(atelier,2,{data:snapshot(atelier,[reference])}));
  const alias='atelier:synthetic-workshop-alias';
  rejected(insert(alias,3,{data:snapshot(alias,[reference])}));
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'1');
});

test('a verified recipe followed by its verified workshop is allowed',options,()=>{
  sql(insert(recipe,1));
  sql(insert(atelier,2,{data:snapshot(atelier,[reference])}));
  assert.equal(conflict(2,atelier,snapshot(atelier,[reference])),'f');
  assert.equal(sql(`SELECT cuisine_social.subject_keys(${quote(atelier)},${quote(JSON.stringify(snapshot(atelier,[reference])))}::jsonb)::text`),`{${atelier},${recipe}}`);
});

test('a verified workshop followed by its verified recipe is allowed',options,()=>{
  sql(insert(atelier,1,{data:snapshot(atelier,[reference])}));
  sql(insert(recipe,2));
  assert.equal(conflict(2,recipe,snapshot(recipe)),'f');
});

test('different subjects remain independent',options,()=>{
  sql(insert(recipe,1));
  sql(insert('recette:synthetic-other',2));
  sql(insert('atelier:synthetic-unrelated',3,{data:snapshot('atelier:synthetic-unrelated',[
    'https://www.cuisine-du-cambodge.com/recettes/synthetic-other-workshop/',
  ])}));
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'3');
});

test('unknown, contradictory or incomplete editorial nature keeps the conservative overlap guard',options,()=>{
  sql(insert(recipe,1));
  for(const data of [
    {sourceReferences:[reference]},
    {id:atelier,sourceReferences:[reference]},
    {kind:'atelier',sourceReferences:[reference]},
    {id:atelier,kind:'recette',sourceReferences:[reference]},
    {id:'atelier:other',kind:'atelier',sourceReferences:[reference]},
  ])rejected(insert(atelier,2,{data}));
  const unknown='unknown:synthetic-item';
  rejected(insert(unknown,2,{data:{id:unknown,kind:'atelier',sourceReferences:[reference]}}));
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'1');
});

test('an incomplete historical row still protects its linked recipe and malformed references fail closed',options,()=>{
  sql(insert(atelier,1,{data:{sourceReferences:[reference]}}));
  rejected(insert(recipe,2));
  const malformed=result(insert('atelier:synthetic-malformed',3,{data:{id:'atelier:synthetic-malformed',kind:'atelier',sourceReferences:'not-an-array'}}));
  assert.notEqual(malformed.status,0);
  assert.equal(sql('SELECT count(*) FROM cuisine_social.posts'),'1');
});

test('two normal reservations of the same workshop cannot both reach publication',options,async()=>{
  sql(insert(recipe,1)+published(1));
  sql(insert(atelier,2,{data:snapshot(atelier,[reference])})+queued(2,'7002'));
  const first=spawn(psql,args(`SET application_name='editorial-identity-race';BEGIN;${reserve(2,'7002')};SELECT pg_sleep(1);COMMIT;`));
  let errors='';first.stderr.on('data',data=>errors+=data);
  const done=new Promise(resolve=>first.on('close',resolve));
  for(let i=0;i<30;i++){
    if(sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='editorial-identity-race' AND wait_event='PgSleep'")==='1')break;
    assert.notEqual(i,29,'isolated reservation lock barrier not reached');
    await new Promise(resolve=>setTimeout(resolve,20));
  }
  assert.equal(sql(reserve(2,'7002')),'');
  assert.equal(sql("SELECT count(*) FROM pg_stat_activity WHERE application_name='editorial-identity-race' AND wait_event='PgSleep'"),'1',
    'the second reservation must finish while the first still holds its transaction');
  assert.equal(await done,0,errors);
  assert.equal(sql("SELECT ig_state FROM cuisine_social.posts WHERE id=2"),'checking');
  assert.equal(sql(transition(2,'FINISHED')),'2|submitting|7002');
  assert.equal(sql(transition(2,'FINISHED')),'');
  assert.equal(sql(reserve(2,'7002')),'');
});

test('a confirmed workshop publication cannot be reserved or persisted again',options,()=>{
  sql(insert(recipe,1)+published(1));
  sql(insert(atelier,2,{data:snapshot(atelier,[reference])})+published(2));
  const before=sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p');
  assert.equal(sql(reserve(2,'7002')),'');
  const persist=query('Persister publication Instagram').replaceAll('$1',"'9002'").replaceAll('$2','2');
  assert.equal(sql(persist),'');
  assert.equal(sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p'),before);
});

test('one Meta creation retry remains idempotent and preserves the published recipe and Facebook',options,()=>{
  sql(insert(recipe,1)+published(1));
  sql(insert(atelier,2,{data:{...snapshot(atelier,[reference]),socialRights:{approved:true,sha256:'a'.repeat(64)}}}));
  sql("UPDATE cuisine_social.posts SET status='publishing',fb_state='published',ig_state='creating',human_decision='approved',approved_at=NOW(),decided_at=NOW(),facebook_post_id='6002',instagram_create_retry_at=NOW()-INTERVAL '1 min' WHERE id=2");
  sql("UPDATE cuisine_social.posts SET source_snapshot=source_snapshot||jsonb_build_object('_social_approval_seal',encode(sha256(convert_to(jsonb_build_array(facebook_caption,instagram_caption,image_url,source_snapshot->'socialRights')::text,'UTF8')),'hex')) WHERE id=2");
  const recipeBefore=sql('SELECT md5(to_jsonb(p)::text) FROM cuisine_social.posts p WHERE id=1');
  const claim=query('Réserver la seule nouvelle création Instagram').replaceAll('$1','2').replaceAll('$2',quote('a'.repeat(64)));
  assert.ok(sql(claim));assert.equal(sql(claim),'');
  const save=query('Enregistrer le résultat de la reprise Instagram').replaceAll('$1',"'9002'").replaceAll('$2','2').replaceAll('$3',"'created'");
  assert.equal(sql(save),'2|published|container_created|9002');
  assert.equal(sql(save),'');assert.equal(sql(claim),'');
  assert.equal(sql(reserve(2,'9002')),'2');
  assert.equal(sql(transition(2,'FINISHED')),'2|submitting|9002');
  const persist=query('Persister publication Instagram').replaceAll('$1',"'9102'").replaceAll('$2','2');
  assert.equal(sql(persist),'2|published|9102');assert.equal(sql(persist),'');
  assert.equal(sql("SELECT facebook_post_id||'|'||instagram_create_retry_count||'|'||instagram_post_id FROM cuisine_social.posts WHERE id=2"),'6002|1|9102');
  assert.equal(sql('SELECT md5(to_jsonb(p)::text) FROM cuisine_social.posts p WHERE id=1'),recipeBefore);
});

test('synthetic historical numbers 8 and 9 are distinct while number 13 stays untouched',options,()=>{
  sql(insert(recipe,8,{id:8})+published(8));
  sql(insert(atelier,9,{id:9,data:snapshot(atelier,[reference])}));
  const thirteen='atelier:synthetic-num-banh-chok';
  sql(insert(thirteen,13,{id:13,data:snapshot(thirteen,[
    'https://www.cuisine-du-cambodge.com/recettes/synthetic-num-banh-chok/',
  ])}));
  sql("UPDATE cuisine_social.posts SET status='approved',human_decision='approved',approved_at=NOW(),decided_at=NOW() WHERE id=13");
  const before13=sql('SELECT md5(to_jsonb(p)::text) FROM cuisine_social.posts p WHERE id=13');
  assert.equal(sql('SELECT cuisine_social.subject_conflict(id,source_id,source_snapshot) FROM cuisine_social.posts WHERE id=9'),'f');
  sql(queued(9,'7009'));
  assert.equal(sql(reserve(9,'7009')),'9');
  assert.equal(sql(transition(9,'FINISHED')),'9|submitting|7009');
  assert.equal(sql('SELECT md5(to_jsonb(p)::text) FROM cuisine_social.posts p WHERE id=13'),before13);
  assert.equal(sql("SELECT status||'|'||fb_state||'|'||ig_state FROM cuisine_social.posts WHERE id=13"),'approved|pending|pending');
});

test('rollback and repeated forward application preserve every historical row and keep the additive reader helper',options,()=>{
  sql(insert(recipe,1)+published(1));
  sql(insert(atelier,2,{data:snapshot(atelier,[reference])}));
  const before=sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p');
  rollback();
  assert.equal(conflict(2,atelier,snapshot(atelier,[reference])),'t');
  assert.equal(sql("SELECT to_regprocedure('cuisine_social.editorial_kind(text,jsonb)') IS NOT NULL"),'t');
  assert.equal(sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p'),before);
  forward();forward();
  assert.equal(conflict(2,atelier,snapshot(atelier,[reference])),'f');
  assert.equal(sql('SELECT md5(jsonb_agg(to_jsonb(p) ORDER BY id)::text) FROM cuisine_social.posts p'),before);
  assert.equal(sql("SELECT count(*) FROM pg_trigger WHERE tgrelid='cuisine_social.posts'::regclass AND tgname='cuisine_social_subject_guard'"),'1');
});
