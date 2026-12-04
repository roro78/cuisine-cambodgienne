import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const oldSeen = 'const seen = new Set(history.flatMap(row => [row.source_id, ...(row.subject_keys ?? [])]).filter(Boolean));';
const oldCondition = 'subjectKeys(source).some(key => seen.has(key))';
const newHistory = `const editorialKind = (id, kind) => {
  const match = /^(recette|atelier|ingredient|technique|culture):[a-z0-9]+(-[a-z0-9]+)*$/.exec(id ?? '');
  return match && match[1] === kind ? kind : null;
};
const historyConflicts = source => {
  const kind = editorialKind(source.id, source.kind);
  const keys = subjectKeys(source);
  return history.some(row => {
    const otherKind = editorialKind(row.source_id, row.editorial_kind);
    const distinct = (kind === 'recette' && otherKind === 'atelier') ||
      (kind === 'atelier' && otherKind === 'recette');
    const otherKeys = [row.source_id, ...(row.subject_keys ?? [])];
    return !distinct && keys.some(key => otherKeys.includes(key));
  });
};`;

// Change only identity comparison and its minimal history projection. In-flight
// historical items without a trusted projected kind retain the old protection.
export function prepareEditorialIdentity(input, {template=false}={}) {
  const workflow = structuredClone(input);
  if (template) {
    assert.equal(workflow.id, undefined);
    assert.equal(workflow.active, false);
  } else assert.equal(workflow.id, 'G7jJCMw6bLQE7dD4');
  const find = name => {
    const nodes = workflow.nodes.filter(node => node.name === name);
    assert.equal(nodes.length, 1, name);
    return nodes[0];
  };
  const history = find('Historique Cuisine uniquement');
  const selector = find('Choisir un contenu original');
  const code = selector.parameters.jsCode;
  if (!code.includes(newHistory)) {
    assert.equal(code.split(oldSeen).length, 2, 'Unexpected identity comparison');
    assert.equal(code.split(oldCondition).length, 2, 'Unexpected selection predicate');
    selector.parameters.jsCode = code.replace(oldSeen, newHistory).replace(oldCondition, 'historyConflicts(source)');
  }
  const query = history.parameters.query;
  if (!query.includes('AS editorial_kind')) {
    const oldProjection = 'AS subject_keys, FALSE AS slot_reserved';
    const oldSentinel = 'ARRAY[]::text[],EXISTS (';
    assert.equal(query.split(oldProjection).length, 2, 'Unexpected history projection');
    assert.equal(query.split(oldSentinel).length, 2, 'Unexpected slot sentinel');
    history.parameters.query = query.replace(oldProjection,
      'AS subject_keys, cuisine_social.editorial_kind(source_id,source_snapshot) AS editorial_kind, FALSE AS slot_reserved')
      .replace(oldSentinel, 'ARRAY[]::text[],NULL::text AS editorial_kind,EXISTS (');
  }
  return workflow;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [source,destination,mode] = process.argv.slice(2);
  assert.ok(mode === undefined || mode === '--template');
  assert.ok(source && destination, 'Supply private input and new output paths');
  const raw = JSON.parse(readFileSync(source, 'utf8'));
  const items = Array.isArray(raw) ? raw : [raw];
  assert.equal(items.length, 1);
  const next = prepareEditorialIdentity(items[0], {template:mode === '--template'});
  writeFileSync(destination, JSON.stringify(Array.isArray(raw) ? [next] : next), {flag:'wx',mode:0o600});
  console.log('EDITORIAL_IDENTITY_PREPARED', next.id);
}
