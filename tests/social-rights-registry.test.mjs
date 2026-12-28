import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
const registryPath='automation/n8n/social-rights-registry.json';
const workflowPath='automation/n8n/01-drafts-email-approval.json';
const scriptPath='scripts/sync-social-rights-registry.mjs';
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),'cdc-rights-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 await mkdir(join(dir,'automation/n8n'),{recursive:true});
 await mkdir(join(dir,'scripts'));
 for(const p of [registryPath,workflowPath,scriptPath])await copyFile(new URL(p,root),join(dir,p));
 const registry=JSON.parse(await readFile(join(dir,registryPath),'utf8'));
 const run=(...args)=>spawnSync(process.execPath,[join(dir,scriptPath),...args],{encoding:'utf8'});
 const save=()=>writeFile(join(dir,registryPath),JSON.stringify(registry));
 return {dir,registry,run,save};
}
test('existing registry matches selector without rewriting',async t=>{
 const f=await fixture(t);const p=join(f.dir,workflowPath);const before=await readFile(p,'utf8');
 const r=f.run();assert.equal(r.status,0,r.stderr);assert.equal(await readFile(p,'utf8'),before);
});
for(const [name,mutate] of [
 ['invalid digest',r=>Object.values(r.rights)[0].sha256='bad'],
 ['missing license',r=>delete Object.values(r.rights)[0].license],
 ['path traversal',r=>Object.values(r.rights)[0].path='/images/../bad.jpg'],
 ['invalid version',r=>Object.values(r.rights)[0].assetVersion='bad'],
 ['wrong product',r=>r.product='other']
]){
 test(name+' fails without writing',async t=>{
  const f=await fixture(t);const p=join(f.dir,workflowPath);const before=await readFile(p,'utf8');
  mutate(f.registry);await f.save();assert.notEqual(f.run('--write').status,0);assert.equal(await readFile(p,'utf8'),before);
 });
}
test('valid change requires explicit write and preserves other nodes',async t=>{
 const f=await fixture(t);const p=join(f.dir,workflowPath);const before=JSON.parse(await readFile(p,'utf8'));
 Object.values(f.registry.rights)[0].credit+=' Test fixture.';await f.save();
 assert.notEqual(f.run().status,0);const r=f.run('--write');assert.equal(r.status,0,r.stderr);
 assert.equal(f.run().status,0);
 const after=JSON.parse(await readFile(p,'utf8'));
 const node=w=>w.nodes.find(n=>n.name==='Choisir un contenu original');
 assert.notEqual(node(before).parameters.jsCode,node(after).parameters.jsCode);
 node(after).parameters.jsCode=node(before).parameters.jsCode;
 assert.deepEqual(after,before);
});


test('accepts a content-addressed portrait version while preserving existing workflow nodes',async t=>{
 const f=await fixture(t);const first=Object.values(f.registry.rights)[0];first.assetVersion='v20261228-0123456789ab';first.assetLayout='portrait';await f.save();assert.equal(f.run('--write').status,0);assert.equal(f.run().status,0);
});
