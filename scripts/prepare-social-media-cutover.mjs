#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const workflowId = 'AVEoRlWHNF5oBlkS';
const predecessorVersion = 'a14e8351-63f5-4fc2-8a6e-8fd98996758f';
const predecessorDigest = '5f631f0e4c27ac191dd3cbcca1c5d2cf148b3d269f9d3b8d892590026e346b87';
const claimName = 'Claim atomique uniquement si validé';

function withExportDefaults(node, parameters) {
  const type=node.type.split('.').at(-1);
  if (type === 'scheduleTrigger' && Array.isArray(parameters.rule?.interval)) {
    parameters.rule.interval=parameters.rule.interval.map(interval=>({
      field:'days', daysInterval:1, triggerAtMinute:0, ...interval,
    }));
  }
  if (type === 'crypto') return {action:'hash',binaryPropertyName:'data',type:'SHA256',encoding:'hex',...parameters};
  if (type === 'code') return {mode:'runOnceForAllItems',...parameters};
  if (node.name === 'Publier la photo Facebook') return {sendHeaders:false,specifyBody:'keypair',...parameters};
  if (node.name === 'Télécharger le JPEG à vérifier') {
    if (parameters.options?.response?.response?.responseFormat === 'file') {
      parameters.options.response.response.outputPropertyName ??= 'data';
    }
    return {method:'GET',...parameters};
  }
  return parameters;
}

export function prepareSocialMediaCutover(live, baseline, reviewed) {
  assert.equal(live.id, workflowId, 'Unexpected workflow identity');
  assert.equal(live.versionId, predecessorVersion, 'Unexpected workflow version');
  if (live.activeVersionId != null) assert.equal(live.activeVersionId, predecessorVersion, 'Saved/published versions differ');
  assert.equal(live.name, baseline.name);
  assert.equal(reviewed.name, baseline.name);
  assert.equal(live.settings?.timezone, baseline.settings.timezone, 'Unexpected timezone');
  assert.equal(live.settings?.executionOrder, baseline.settings.executionOrder, 'Unexpected execution order');
  assert.ok(!live.pinData || !Object.keys(live.pinData).length, 'Unexpected pinned data');
  assert.equal(live.nodes.length, baseline.nodes.length, 'Unexpected live node count');
  assert.ok(isDeepStrictEqual(live.connections, baseline.connections), 'Unexpected live connections');

  const currentNodes = new Map(live.nodes.map(node => [node.name,node]));
  const originals = new Map(baseline.nodes.map(node => [node.name,node]));
  const liveIds = new Set(live.nodes.map(node => node.id));
  assert.equal(currentNodes.size, live.nodes.length, 'Repeated live node name');
  assert.equal(liveIds.size, live.nodes.length, 'Repeated live node ID');
  const claim = currentNodes.get(claimName);
  assert.ok(claim?.credentials?.postgres?.id, 'Production PostgreSQL credential reference is absent');
  for (const source of baseline.nodes) {
    const current = currentNodes.get(source.name);
    assert.ok(current, 'Unexpected node identity: ' + source.name);
    assert.equal(current.type, source.type, 'Unexpected node type: ' + source.name);
    assert.equal(current.typeVersion, source.typeVersion, 'Unexpected node version: ' + source.name);
    assert.ok(current.disabled !== true && current.retryOnFail !== true, 'Unexpected node behavior: ' + source.name);
    assert.equal(current.onError ?? 'stopWorkflow', source.onError ?? 'stopWorkflow',
      'Unexpected error handling: ' + source.name);
    const parameters=structuredClone(current.parameters);
    if (/\/CONFIGURER_[A-Z_]+\//.test(source.parameters.url ?? '')) {
      assert.ok(/^https:\/\/graph\.facebook\.com\/v26\.0\/[1-9][0-9]*\/(photos|media)$/.test(parameters.url),
        'Unexpected Meta URL: ' + source.name);
      assert.equal(parameters.url.split('/').at(-1), source.parameters.url.split('/').at(-1));
      assert.ok(current.credentials?.httpHeaderAuth?.id, 'Production Meta credential reference is absent');
      parameters.url=source.parameters.url;
    }
    assert.ok(isDeepStrictEqual(withExportDefaults(source,parameters), source.parameters),
      'Unexpected parameters: ' + source.name);
  }

  const result=structuredClone(live);
  result.nodes=reviewed.nodes.map(node => {
    const source=originals.get(node.name);
    if (!source) {
      const added=structuredClone(node);
      assert.ok(!liveIds.has(added.id), 'New node ID already exists');
      if (added.type === 'n8n-nodes-base.postgres') added.credentials=structuredClone(claim.credentials);
      return added;
    }
    const current=structuredClone(currentNodes.get(node.name));
    current.position=structuredClone(node.position);
    for (const key of new Set([...Object.keys(source.parameters),...Object.keys(node.parameters)])) {
      if (isDeepStrictEqual(source.parameters[key],node.parameters[key])) continue;
      if (Object.hasOwn(node.parameters,key)) current.parameters[key]=structuredClone(node.parameters[key]);
      else delete current.parameters[key];
    }
    return current;
  });
  result.connections=structuredClone(reviewed.connections);
  return result;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , baselinePath, livePath, outputPath] = process.argv;
  try {
    assert.equal(process.argv.length, 5, 'Usage: prepare-social-media-cutover.mjs BASELINE_JSON PRIVATE_LIVE_JSON PRIVATE_NEW_JSON');
    const baselineBytes=readFileSync(baselinePath);
    assert.equal(createHash('sha256').update(baselineBytes).digest('hex'), predecessorDigest, 'Unrecognized predecessor');
    const live=JSON.parse(readFileSync(livePath,'utf8'));
    const reviewed=JSON.parse(readFileSync(new URL('../automation/n8n/02-publish-approved.json',import.meta.url),'utf8'));
    const source=Array.isArray(live) ? live[0] : live;
    assert.ok(!Array.isArray(live) || live.length === 1, 'Export must contain only workflow 02');
    const candidate=prepareSocialMediaCutover(source,JSON.parse(baselineBytes),reviewed);
    writeFileSync(outputPath, JSON.stringify([candidate],null,2)+'\n',{flag:'wx',mode:0o600});
    console.log('SOCIAL_WORKFLOW_02_CANDIDATE_READY');
  } catch (error) {
    console.error(error.message);
    process.exitCode=1;
  }
}
