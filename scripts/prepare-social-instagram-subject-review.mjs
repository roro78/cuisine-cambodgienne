import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';

const [input, output] = process.argv.slice(2);
const [live] = JSON.parse(readFileSync(input, 'utf8'));
assert.equal(live.id, 'JGqZbuNzma9ZpD7H');
assert.equal(live.versionId, 'e0c40b7f-0e3d-47e6-bca9-2025801d2b06');
assert.equal(live.activeVersionId, live.versionId);
assert.equal(live.settings.timezone, 'Europe/Paris');
assert.equal(live.nodes.length, 8);
assert.ok(!live.pinData || !Object.keys(live.pinData).length);
const reviewed = JSON.parse(readFileSync(new URL('../automation/n8n/03-reconcile-instagram.json', import.meta.url), 'utf8'));
const expected = {
  "Réserver un conteneur à examiner": "7f725da0886f62a6b016f62706c5d70ea47ef93ec0794ae689a5d9641852a5da",
  "Enregistrer READY ou reporter": "e3bbe481fd5c7f78c56a65f032f4faa64c3e5abaa5e60d0ef818d6af94490cbc"
};
const candidate = structuredClone(live);
for (const [name, hash] of Object.entries(expected)) {
  const matches = candidate.nodes.filter(node => node.name === name);
  assert.equal(matches.length, 1);
  const node = matches[0];
  assert.equal(node.type, 'n8n-nodes-base.postgres');
  assert.ok(node.credentials.postgres.id);
  assert.equal(createHash('sha256').update(node.parameters.query).digest('hex'), hash, name);
  node.parameters.query = reviewed.nodes.find(item => item.name === name).parameters.query;
}
candidate.active = false;
candidate.activeVersionId = null;
candidate.versionMetadata = {
  name: 'Revue automatique des sujets en doublon (#121)',
  description: 'Contrôle générique avant rapprochement et soumission Instagram',
};
writeFileSync(output, JSON.stringify([candidate]), {flag: 'wx', mode: 0o600});
console.log('INSTAGRAM_SUBJECT_REVIEW_PREPARED');
