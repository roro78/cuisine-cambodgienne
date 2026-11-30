import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const definitions = [
  ['02-publish-approved.json','AVEoRlWHNF5oBlkS','e7cc5375-1d9a-43bf-bcd2-a24178388768',12,
    'Sauver le conteneur Instagram','d83b51ded9aa474f2b6f3aa66bf9bdedd5601a572949d62d5645371ff08f2826'],
  ['03-reconcile-instagram.json','JGqZbuNzma9ZpD7H','28e5fa01-9dd0-4178-9072-454a349bf137',8,
    'Réserver un conteneur à examiner','bb8d87e8706dffac0a8dcd123364a5948d654e7b0723c783f7bbd19fdaf66423'],
];
export function prepareInstagramHandoff(...liveWorkflows) {
  return definitions.map(([file,id,version,count,queryName,hash],index)=>{
    const live=liveWorkflows[index];
    assert.equal(live.id,id); assert.equal(live.versionId,version);
    assert.equal(live.activeVersionId,version); assert.equal(live.active,true);
    assert.equal(live.settings.timezone,'Europe/Paris');
    assert.equal(live.nodes.length,count);
    assert.ok(!live.pinData||!Object.keys(live.pinData).length);
    assert.equal(new Set(live.nodes.map(n=>n.name)).size,count);
    assert.equal(createHash('sha256').update(live.nodes.find(n=>n.name===queryName).parameters.query).digest('hex'),hash);
    assert.ok(live.nodes.every(n=>!n.disabled&&!n.retryOnFail));
    const reviewed=JSON.parse(readFileSync(new URL('../tests/fixtures/social-handoff-reviewed-delta.json',import.meta.url),'utf8'))[index];
    const next=structuredClone(live);
    const ids=new Set(live.nodes.map(n=>n.id));
    next.nodes.find(n=>n.name===queryName).parameters=structuredClone(reviewed.nodes.find(n=>n.name===queryName).parameters);
    for(const node of reviewed.nodes.filter(n=>!live.nodes.some(old=>old.name===n.name))){
      assert.ok(!ids.has(node.id));
      next.nodes.push(structuredClone(node));
    }
    // Preserve all existing nodes, credentials and settings. Only append reviewed edges.
    for(const [name,edges] of Object.entries(reviewed.connections)){
      if(!Object.hasOwn(live.connections,name)||name==='Toutes les heures - vérification Instagram')
        next.connections[name]=structuredClone(edges);
    }
    if(index===1){ next.settings.callerPolicy='workflowsFromAList'; next.settings.callerIds=definitions[0][1]; }
    next.active=false; next.activeVersionId=null;
    next.versionMetadata={name:'Synchronisation Instagram après création (#121)',description:'Appel interne ciblé du 03 et secours horaire conservé'};
    return next;
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [input02,input03,output02,output03]=process.argv.slice(2);
  const read=p=>JSON.parse(readFileSync(p,'utf8'))[0];
  const candidates=prepareInstagramHandoff(read(input02),read(input03));
  for(const [i,p] of [output02,output03].entries())writeFileSync(p,JSON.stringify([candidates[i]]),{flag:'wx',mode:0o600});
  console.log('INSTAGRAM_HANDOFF_PREPARED');
}
