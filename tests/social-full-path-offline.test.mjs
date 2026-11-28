import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const load = filename => JSON.parse(readFileSync(new URL('../automation/n8n/' + filename, import.meta.url), 'utf8'));
const schema = readFileSync(new URL('../automation/n8n/schema.sql', import.meta.url), 'utf8');
const workflows = [load('01-drafts-email-approval.json'), load('02-publish-approved.json'),
  load('03-reconcile-instagram.json')];
const node = (workflow, name) => {
  const matches = workflow.nodes.filter(item => item.name === name);
  assert.equal(matches.length, 1, 'Expected exactly one node: ' + name);
  return matches[0];
};
const sql = (workflow, name) => node(workflow, name).parameters.query;

test('draft, email and human form remain ordered and bounded to 72 hours', () => {
  const [drafts] = workflows;
  const insert = node(drafts, 'Enregistrer le brouillon');
  assert.match(insert.parameters.query, /INSERT INTO cuisine_social\.posts/);
  assert.match(insert.parameters.query, /ON CONFLICT \(scheduled_date\) DO NOTHING/);
  assert.equal(drafts.connections[insert.name].main[0][0].node, 'Brouillon inséré ?');
  assert.equal(drafts.connections['Brouillon inséré ?'].main[0][0].node,
    'Envoyer la demande de validation Resend');
  const email = node(drafts, 'Envoyer la demande de validation Resend');
  for (const required of ['source.url', 'imageUrl', 'facebookCaption', 'instagramCaption',
    '$execution.resumeFormUrl', 'AUCUNE PUBLICATION']) assert.match(email.parameters.body, new RegExp(required.replace('$', '\\$')));
  const wait = node(drafts, 'Attendre une décision via formulaire');
  assert.equal(wait.parameters.limitWaitTime, true);
  assert.equal(wait.parameters.resumeAmount, 72);
  assert.equal(wait.parameters.resumeUnit, 'hours');
});

test('approval, rejection, revision and expiry all fail closed without implicit approval', () => {
  const code = node(workflows[0], 'Interpréter la décision').parameters.jsCode;
  assert.match(code, /d==='Approuver'\?'approved'/);
  assert.match(code, /d==='Demander une modification'\?'revision_requested':'rejected'/);
  assert.match(code, /commentaire_requis_pour_modification/);
  assert.doesNotMatch(code, /Number\(saved\.id\)/);
  assert.match(code, /9223372036854775807/);
  assert.match(sql(workflows[0], 'Persister la décision humaine'), /WHERE id=\$3 AND status='draft'/);
  assert.doesNotMatch(code, /\?\?'approved'/);
});

test('scheduled Facebook claim requires explicit approval and a due date', () => {
  const claim = sql(workflows[1], 'Claim atomique uniquement si validé');
  for (const guard of ["status='approved'", "human_decision='approved'", 'approved_at IS NOT NULL',
    'decided_at IS NOT NULL', "scheduled_date <= (NOW() AT TIME ZONE 'Europe/Paris')::date",
    "fb_state='pending'", "ig_state='pending'", 'FOR UPDATE SKIP LOCKED']) assert.ok(claim.includes(guard), guard);
});

test('Facebook and Instagram success responses are historized with state guards', () => {
  const facebook = sql(workflows[1], 'Mémoriser le résultat Facebook');
  assert.match(facebook, /fb_state='published'/);
  assert.match(facebook, /facebook_post_id=\$1/);
  assert.match(facebook, /WHERE id=\$2 AND fb_state='submitting'/);
  const container = sql(workflows[1], 'Sauver le conteneur Instagram');
  assert.match(container, /instagram_container_id=CASE WHEN \$3='created' THEN \$1/);
  assert.match(container, /WHERE id=\$2 AND status='publishing' AND fb_state='published' AND ig_state='creating'/);
  const published = sql(workflows[2], 'Persister publication Instagram');
  assert.match(published, /instagram_post_id=\$1/);
  assert.match(published, /published_at=NOW\(\)/);
  assert.match(published, /WHERE id=\$2 AND ig_state='submitting'/);
});

test('existing Instagram containers repeat status checks and isolate terminal errors', () => {
  const reserve = sql(workflows[2], 'Réserver un conteneur à examiner');
  assert.match(reserve, /fb_state='published'/);
  assert.match(reserve, /ig_state='container_created'/);
  assert.match(reserve, /FOR UPDATE SKIP LOCKED/);
  const transition = sql(workflows[2], 'Enregistrer READY ou reporter');
  assert.match(transition, /WHEN \$1='FINISHED' THEN 'submitting'/);
  assert.match(transition, /WHEN \$1='IN_PROGRESS' THEN 'container_created'/);
  assert.match(transition, /ELSE 'manual_review'/);
});

test('ambiguous external interruptions remain fail-closed to prevent duplicate publication', () => {
  const facebookClaim = sql(workflows[1], 'Claim atomique uniquement si validé');
  assert.match(facebookClaim, /fb_state='pending'/);
  assert.doesNotMatch(facebookClaim, /fb_state IN \('pending','submitting'\)/);
  const instagramReserve = sql(workflows[2], 'Réserver un conteneur à examiner');
  assert.match(instagramReserve, /ig_state='container_created'/);
  assert.doesNotMatch(instagramReserve, /ig_state IN \('container_created','submitting'\)/);
  assert.match(schema, /dead workflow leaves 'submitting' \/ 'creating' untouched by cron/i);
  assert.match(schema, /Reconcile platform state manually before changing them/i);
});

test('database uniqueness and atomic claims prevent concurrent duplicate work', () => {
  assert.match(schema, /UNIQUE \(scheduled_date\)/);
  assert.match(schema, /UNIQUE \(source_id,source_fingerprint,scheduled_date\)/);
  assert.match(sql(workflows[1], 'Claim atomique uniquement si validé'), /FOR UPDATE SKIP LOCKED LIMIT 1/);
  assert.match(sql(workflows[2], 'Réserver un conteneur à examiner'), /FOR UPDATE SKIP LOCKED LIMIT 1/);
});

test('no offline workflow fixture is active and only reviewed Meta nodes can publish', () => {
  for (const workflow of workflows) assert.equal(workflow.active, false);
  const urls = workflows.flatMap(workflow => workflow.nodes.map(item => item.parameters?.url).filter(Boolean));
  const publishing = urls.filter(url => /graph\.facebook\.com.*\/(photos|media|media_publish)$/.test(url));
  assert.equal(publishing.length, 4);
  assert.ok(!workflows[0].nodes.some(item => String(item.parameters?.url || '').includes('graph.facebook.com')));
});

test('Instagram create retries only the documented explicit rejection, and only once', () => {
  const classify = (flow, name, response) => runInNewContext(
    '(function(){' + node(flow, name).parameters.jsCode + '})()',
    { $input: { all: () => [{ json: response }] } },
  )[0].json.outcome;
  const explicit = {
    statusCode: 400,
    body: { error: { type: 'OAuthException', code: 9004, error_subcode: 2207052 } },
  };
  const first = response => classify(workflows[1], 'Interpréter la création Instagram', response);
  const second = response => classify(workflows[2], 'Interpréter la seconde création Instagram', response);
  assert.equal(first(explicit), 'rejected_before_create');
  assert.equal(second(explicit), 'manual_review');
  for (const ambiguous of [
    { error: { code: 'ETIMEDOUT' } },
    { ...explicit, statusCode: 502 },
    { ...explicit, body: { ...explicit.body, id: '987' } },
    { statusCode: 200, body: {} },
    { statusCode: 200, body: { id: '1_2' } },
  ]) assert.equal(first(ambiguous), 'manual_review');
  for (const parse of [first,second]) {
    assert.equal(parse({ statusCode: 200, body: { id: '987' } }), 'created');
  }
});

test('the hourly retry checks the exact image and takes a single atomic reservation before Meta', () => {
  const workflow = workflows[2];
  const claim = sql(workflow, 'Réserver la seule nouvelle création Instagram');
  for (const guard of ["fb_state='published'", 'instagram_container_id IS NULL', 'instagram_post_id IS NULL',
    'instagram_create_retry_at <= NOW()', 'instagram_create_retry_count=0', 'FOR UPDATE SKIP LOCKED',
    'instagram_create_retry_count=1', 'instagram_create_retry_at=NULL', '_social_approval_seal',
    "source_snapshot->'socialRights'->>'sha256'=$2"]) assert.ok(claim.includes(guard), guard);
  assert.equal(workflow.connections['Confirmer le JPEG de reprise'].main[0][0].node,
    'Réserver la seule nouvelle création Instagram');
  const gate = node(workflow, 'Vérifier la réservation de reprise Instagram');
  assert.equal(workflow.connections[gate.name].main[0][0].node, 'Retenter la création du conteneur Instagram');
  const verified = { id: '7', asset_sha256: 'a'.repeat(64) };
  const gateRuntime = rows => runInNewContext('(function(){' + gate.parameters.jsCode + '})()', {
    $: () => ({ first: () => ({ json: verified }) }),
    $input: { all: () => rows.map(json => ({json})) },
  });
  assert.equal(gateRuntime([{ success:true }]).length, 0);
  assert.throws(() => gateRuntime([{ ...verified, id: '8', instagram_caption: 'Kep' }]), /reservation_invalide/);
  assert.equal(gateRuntime([{ ...verified, instagram_caption: 'Kep' }]).length, 1);
  assert.doesNotMatch(node(workflow, 'Retenter la création du conteneur Instagram').parameters.url, /\/photos$/);
});
