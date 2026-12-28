import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {digest,planSocialQualification,writeQualifiedAssets} from '../scripts/social-asset-qualification.mjs';
const origin='https://www.cuisine-du-cambodge.com';
const id='recette:samla-mchou-yuon';
const a='/images/cuisine/ancienne.webp',b='/images/social/recettes/selection-portrait.jpg';
const old=Buffer.from('ancienne-image'),replacement=Buffer.from('nouveau-visuel'),oldJpeg=Buffer.from('ancien-jpeg');
async function fixture(t){
 const root=await mkdtemp(path.join(tmpdir(),'cdc-social-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const publicDir=path.join(root,'public'),assetsDir=path.join(publicDir,'social-assets');
 await mkdir(path.join(publicDir,'images/cuisine'),{recursive:true});await mkdir(path.join(publicDir,'images/social/recettes'),{recursive:true});await mkdir(assetsDir);
 await writeFile(path.join(publicDir,a.slice(1)),old);await writeFile(path.join(publicDir,b.slice(1)),replacement);
 const previous=path.join(assetsDir,'recette-samla-mchou-yuon-v20261218.jpg');await writeFile(previous,oldJpeg);
 const registry={rights:{[id]:{path:a,assetVersion:'v20261218',sha256:digest(oldJpeg),originalSha256:digest(old),generated:true}}};
 const provenance={images:{[a]:{generated:true},[b]:{generated:true}}};
 const render=async(bytes,{layout})=>Buffer.concat([Buffer.from(layout+':'),bytes]);
 const validate=async()=>{};
 const run=(selected=a,layout='square')=>planSocialQualification({items:[{id,originalImageUrl:origin+selected,...(layout==='portrait'?{imageLayout:'portrait',imageTemplate:'fiche-recette-v1',recipeCardFingerprint:'a'.repeat(64)}:{})}],registry,provenance,assetsDir,publicDir,date:'20261228',render,validate});
 return {root,publicDir,assetsDir,previous,registry,provenance,run};
}
test('already registered matching input and output remains untouched',async t=>{
 const f=await fixture(t);const r=await f.run();assert.deepEqual(r.alreadyQualified,[id]);assert.equal(r.changes.length,0);assert.deepEqual(await readFile(f.previous),oldJpeg);
});
test('selected portrait supersedes the registry without replacing the old approval JPEG',async t=>{
 const f=await fixture(t);const r=await f.run(b,'portrait');assert.deepEqual(r.errors,[]);assert.equal(r.changes.length,1);
 assert.equal((await readdir(f.assetsDir)).length,1,'dry-run must not write new files');
 const entry=r.changes[0].entry;assert.equal(entry.path,b);assert.equal(entry.assetLayout,'portrait');assert.equal(entry.assetTemplate,'fiche-recette-v1');assert.equal(entry.recipeCardFingerprint,'a'.repeat(64));assert.match(entry.assetVersion,/^v20261228-[a-f0-9]{12}$/);
 Object.assign(f.registry.rights,await writeQualifiedAssets(r));assert.deepEqual(await readFile(f.previous),oldJpeg);
 assert.equal(digest(await readFile(r.changes[0].file)),entry.sha256);
 assert.deepEqual((await f.run(b,'portrait')).alreadyQualified,[id]);
});
test('changed bytes under unchanged pathname are detected; two same-day revisions never collide',async t=>{
 const f=await fixture(t);const file=path.join(f.publicDir,a.slice(1));await writeFile(file,replacement);
 const r=await f.run();assert.equal(r.changes.length,1);Object.assign(f.registry.rights,await writeQualifiedAssets(r));
 await writeFile(file,Buffer.from('troisième version'));const r2=await f.run();assert.notEqual(r.changes[0].file,r2.changes[0].file);
 await writeQualifiedAssets(r2);assert.deepEqual(await readFile(f.previous),oldJpeg);
});
test('changed unqualified provenance blocks existing source instead of silently keeping old image',async t=>{
 const f=await fixture(t);delete f.provenance.images[b];const r=await f.run(b,'portrait');assert.equal(r.changes.length,0);assert.equal(r.errors.length,1);await assert.rejects(writeQualifiedAssets(r),/qualification_blocked/);
});
test('tampered or missing versioned JPEG fails closed',async t=>{
 const f=await fixture(t);await writeFile(f.previous,Buffer.from('tampered'));assert.match((await f.run(b)).errors[0],/digest_mismatch/);
 await rm(f.previous);assert.equal((await f.run(b)).errors.length,1);
});
test('intentional approved alternate with catalogPath remains stable',async t=>{
 const f=await fixture(t);f.registry.rights[id].catalogPath=b;const r=await f.run(b);assert.deepEqual(r.alreadyQualified,[id]);
});
test('unqualified new source remains manual rather than gaining approval',async t=>{
 const f=await fixture(t);delete f.registry.rights[id];delete f.provenance.images[b];const r=await f.run(b,'portrait');assert.equal(r.manual.length,1);assert.equal(r.changes.length,0);assert.equal(r.errors.length,0);
});
test('a stale unversioned JPEG cannot be reused when the original has changed',async t=>{
 const f=await fixture(t);await writeFile(path.join(f.assetsDir,'recette-samla-mchou-yuon.jpg'),oldJpeg);const r=await f.run(b);assert.equal(r.changes[0].entry.sha256,digest(Buffer.concat([Buffer.from('square:'),replacement])));
});
