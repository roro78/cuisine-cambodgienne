import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const n8n = (f) => JSON.parse(readFileSync(new URL(`../automation/n8n/${f}`, import.meta.url), 'utf8'));
const sql = readFileSync(new URL('../automation/n8n/schema.sql', import.meta.url), 'utf8');
const text = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

for (const f of ['01-drafts-email-approval.json','02-publish-approved.json','03-reconcile-instagram.json']) {
  test(`${f} is a connected inactive workflow with no embedded credentials`, () => {
    const w = n8n(f);
    const names = new Set(w.nodes.map((node) => node.name));
    assert.equal(names.size, w.nodes.length);
    assert.equal(w.active, false);
    assert.equal(w.settings.timezone, 'Europe/Paris');
    for (const node of w.nodes) {
      assert.equal(node.credentials, undefined, `${node.name} has an embedded credential`);
      assert.equal(node.disabled, undefined);
    }
    for (const [src, edges] of Object.entries(w.connections)) {
      assert.ok(names.has(src));
      for (const targets of edges.main) for (const target of targets) assert.ok(names.has(target.node));
    }
  });
}

test('outbound Meta publication cannot precede an approved atomic DB claim', () => {
  const w = n8n('02-publish-approved.json');
  const names = w.nodes.map((n) => n.name);
  assert.ok(names.indexOf('Claim atomique uniquement si validé') < names.indexOf('Publier la photo Facebook'));
  const claim = w.nodes.find((n) => n.name === 'Claim atomique uniquement si validé');
  assert.match(claim.parameters.query, /status='approved'/);
  assert.match(claim.parameters.query, /human_decision='approved'/);
  assert.match(claim.parameters.query, /approved_at IS NOT NULL/);
  assert.match(claim.parameters.query, /decided_at IS NOT NULL/);
  assert.match(claim.parameters.query, /FOR UPDATE SKIP LOCKED/);
  assert.match(sql, /UNIQUE \(scheduled_date\)/);
  assert.match(sql, /fb_state.*DEFAULT 'pending'/);
  assert.match(sql, /ig_state.*DEFAULT 'pending'/);
});

test('Instagram media_publish only occurs after Meta container status is FINISHED', () => {
  const w=n8n('03-reconcile-instagram.json');
  const reservation=w.nodes.find((n)=>n.name==='Réserver un conteneur à examiner').parameters.query;
  assert.match(reservation,/human_decision='approved'/);
  assert.match(reservation,/approved_at IS NOT NULL/);
  assert.match(reservation,/decided_at IS NOT NULL/);
  assert.match(reservation,/fb_state='published'/);
  const query=w.nodes.find((n)=>n.name==='Enregistrer READY ou reporter').parameters.query;
  assert.match(query,/WHEN \$1='FINISHED' THEN 'submitting'/);
  assert.match(query,/ELSE 'manual_review'/);
  assert.ok(w.nodes.some((n)=>n.name==='Ne garder que les conteneurs prêts'));
});

test('source content catalog is data-derived and rejects invented duplicate IDs', () => {
  const s=text('src/data/socialCatalog.ts');
  assert.match(s,/\.\.\.recipes\.map/);
  assert.match(s,/\.\.\.ingredientGuides\.map/);
  assert.match(s,/\.\.\.cultureArticles\.map/);
  assert.match(s,/completeCookingWorkshopCutoverReady/, 'V2 workshop cutover must remain guarded');
  assert.match(s,/releasedCookingWorkshopGuides\.map/, 'Released guides must be supported');
  assert.match(s,/workshops\.map/, 'Historical six-workshop fallback must remain');
  assert.match(s,/\.\.\.recipeTechniqueGuides\.map/);
  assert.match(s,/social_catalog_duplicate_ids/);
  assert.match(s,/sha256/);
});

test('restored historical recipes enter social catalog without auto-publishable images', () => {
  const s=text('src/data/socialCatalog.ts');
  assert.match(s,/import \{ restoredRecipes \} from '\.\/restoredRecipes'/);
  assert.match(s,/\.\.\.restoredRecipes\.map/);
  assert.match(s,/undefined, 'none', recipe\.sources\.map/);
  assert.match(s,/releasedCookingWorkshopGuides/,'Current workshop social entries must survive the port');
});

test('Resend email never runs when PostgreSQL draft insertion returns no id', () => {
  const w=n8n('01-drafts-email-approval.json');
  const insert=w.nodes.find(n=>n.name==='Enregistrer le brouillon');
  const gate=w.nodes.find(n=>n.name==='Brouillon inséré ?');
  assert.ok(insert, 'Postgres insert must exist');
  assert.ok(gate, 'Explicit insert guard must exist');
  assert.match(insert.parameters.query,/ON CONFLICT \(scheduled_date\) DO NOTHING RETURNING id/);
  assert.equal(gate.type,'n8n-nodes-base.if');
  assert.equal(gate.parameters.conditions.conditions.length,1);
  const condition=gate.parameters.conditions.conditions[0];
  assert.match(condition.leftValue,/Number\.isSafeInteger/);
  assert.match(condition.leftValue,/9223372036854775807/);
  assert.match(condition.leftValue,/canonical\.length/);
  assert.equal(condition.operator.type,'boolean');
  assert.equal(condition.operator.operation,'true');
  // PostgreSQL BIGINT accepts canonical decimal strings up to signed int64 max.
  const validInsertId = (raw) => {
    const text=typeof raw==='string'?raw.trim():typeof raw==='number'&&Number.isSafeInteger(raw)?String(raw):'';
    if(!/^(?:0*[1-9]\d*)$/.test(text)) return false;
    const canonical=text.replace(/^0+/,'');
    return canonical.length<19||(canonical.length===19&&canonical<='9223372036854775807');
  };
  for (const id of [1,'1',42,'9007199254740993','9223372036854775807','00042']) assert.equal(validInsertId(id),true);
  for (const id of [null,undefined,'',0,'0',-1,'bad',{},true,'9223372036854775808']) assert.equal(validInsertId(id),false);
  assert.match(sql,/id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY/);
  assert.deepEqual(w.connections['Enregistrer le brouillon'].main[0].map(edge=>edge.node),['Brouillon inséré ?']);
  assert.deepEqual(w.connections['Brouillon inséré ?'].main[0].map(edge=>edge.node),['Envoyer la demande de validation Resend']);
  assert.deepEqual(w.connections['Brouillon inséré ?'].main[1],[]);
  assert.equal(w.active,false,'Do not activate workflow when modifying export');
});

test('approval uses email and an explicit form POST; missing action cannot record a decision', () => {
  const w=n8n('01-drafts-email-approval.json');
  const approval=w.nodes.find(n=>n.name==='Attendre une décision via formulaire');
  assert.equal(approval.parameters.resume,'form');
  assert.equal(approval.parameters.limitWaitTime,true);
  const decision=w.nodes.find(n=>n.name==='Interpréter la décision');
  assert.match(decision.parameters.jsCode,/d==='Approuver'\?'approved'/);
  assert.doesNotMatch(decision.parameters.jsCode,/Number\(saved\.id\)/);
  assert.match(decision.parameters.jsCode,/9223372036854775807/);
  assert.match(decision.parameters.jsCode,/const id=text\.replace\(\/\^0\+\//);
  assert.ok(!w.nodes.some(n=>/graph\.facebook\.com\/.*\/(photos|media_publish)/.test(n.parameters?.url||'')));
});

test('a revision request is non-publishable, auditable, and requires a human note', () => {
  const w=n8n('01-drafts-email-approval.json');
  const fields=w.nodes.find(n=>n.name==='Attendre une décision via formulaire').parameters.formFields.values;
  assert.ok(fields.some(f=>f.fieldOptions?.values?.some(v=>v.option==='Demander une modification')));
  assert.ok(fields.some(f=>f.fieldLabel==='Commentaire'&&f.fieldType==='textarea'));
  const decision=w.nodes.find(n=>n.name==='Interpréter la décision');
  assert.match(decision.parameters.jsCode,/commentaire_requis_pour_modification/);
  assert.match(sql,/revision_requested/);
  assert.match(sql,/human_note TEXT/);
});

test('Facebook claim preflight drops n8n success:true and refuses invalid rows', () => {
  const w=n8n('02-publish-approved.json');
  const guard=w.nodes.find(n=>n.name==='Vérifier la réservation avant Meta');
  assert.equal(guard.type,'n8n-nodes-base.code');
  assert.deepEqual(w.connections['Claim atomique uniquement si validé'].main[0].map(x=>x.node),
    [guard.name]);
  assert.deepEqual(w.connections[guard.name].main[0].map(x=>x.node),
    ['Publier la photo Facebook']);
  const verified={id:'9007199254740993',asset_sha256:'a'.repeat(64),approval_seal:'b'.repeat(64),media_url:'https://n8n.orvekio.com/cdc-social-media/sha256/'+'a'.repeat(64)+'.jpg'};
  const run = rows => vm.runInNewContext(
    '(function(){\n'+guard.parameters.jsCode+'\n})()', {
      $input:{all:()=>rows.map(json=>({json}))},
      $:()=>({first:()=>({json:verified})})
    });
  assert.deepEqual(Array.from(run([])),[]);
  assert.deepEqual(Array.from(run([{success:true}])),[]);
  assert.deepEqual(Array.from(run([{}])),[]);
  const row={
    id:'9007199254740993',source_id:'ingredient:kroeung',status:'publishing',
    fb_state:'submitting',ig_state:'creating',human_decision:'approved',
    approved_at:'2026-10-21T20:48:15Z',decided_at:'2026-10-21T20:48:15Z',
    facebook_post_id:null,
    image_url:'https://www.cuisine-du-cambodge.com/social-assets/ingredient-kroeung.jpg',
    facebook_caption:'Kroeung: une page a decouvrir.',
    instagram_caption:'Kroeung: notre cuisine.',
    source_snapshot:{socialRights:{sha256:verified.asset_sha256},_social_approval_seal:verified.approval_seal},
  };
  assert.equal(run([row])[0].json.id,row.id,'exact BIGINT must survive');
  const invalid=[
    {...row,id:9007199254740993},
    {...row,fb_state:'pending'},
    {...row,human_decision:'rejected'},
    {...row,facebook_post_id:'already-posted'},
    {...row,image_url:undefined},
    {...row,image_url:'https://evil.example/remote.jpg'},
    {...row,facebook_caption:''},
    {...row,instagram_caption:null},
    {...row,approved_at:null},
    {...row,source_snapshot:{socialRights:{sha256:'c'.repeat(64)},_social_approval_seal:verified.approval_seal}},
  ];
  for(const candidate of invalid) assert.throws(()=>run([candidate]),/claim_|facebook_/);
  assert.throws(()=>run([row,row]),/claim_ambigu/);
  assert.equal(w.active,false);
  const fb=w.nodes.find(n=>n.name==='Publier la photo Facebook');
  assert.equal(fb.parameters.contentType,'form-urlencoded');
  assert.equal(fb.parameters.sendHeaders,false);
  assert.deepEqual(fb.parameters.bodyParameters.parameters.map(p=>p.name),['url','caption']);
});

test('social feed sources favor succinct facts and preserve article originals', () => {
  const source = text('src/data/socialCatalog.ts');
  assert.match(source,/recipe\.description, recipe\.context/);
  assert.doesNotMatch(source.split('// Restored historical recipes')[0],/\.\.\.recipe\.steps\.slice\(0, 3\)\.map/);
  assert.match(source,/article\.intro\.split/);
  assert.match(source,/ingredient\.slug === 'kroeung'/);
  assert.match(sql,/UNIQUE \(scheduled_date\)/);
});

test('Meta SQL ignores malformed IDs and suppresses empty items before a following HTTP call', () => {
  const publish = n8n('02-publish-approved.json');
  const reconcile = n8n('03-reconcile-instagram.json');
  const sqlFor = (workflow, name) => workflow.nodes.find(node => node.name === name).parameters.query;
  const numericId = "$1 ~ '^[1-9][0-9]*$'";
  for (const [workflow, step] of [
    [publish, 'Sauver le conteneur Instagram'],
    [reconcile, 'Persister publication Instagram'],
  ]) {
    assert.ok(sqlFor(workflow, step).includes(numericId));
  }
  const facebook = sqlFor(publish, 'Mémoriser le résultat Facebook');
  assert.ok(facebook.includes("$1 ~ '^[1-9][0-9]*(_[1-9][0-9]*)?$'"));
  assert.match(facebook, /SELECT \* FROM recorded$/);
  const reservation = sqlFor(reconcile, 'Réserver un conteneur à examiner');
  assert.ok(reservation.includes("instagram_container_id ~ '^[1-9][0-9]*$'"));
  assert.match(reservation, /SELECT \* FROM reserved$/);
});
