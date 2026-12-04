import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,readFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {inspectCoralPrivateAstroOutput,prepareCoralPrivateAstroOverlay} from '../scripts/build-coral-private-astro-release.mjs';
import {validateCoralStudioReleaseIntent} from '../scripts/package-coral-approved-release.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const bytes=Buffer.concat([Buffer.from('ID3'),Buffer.alloc(3100,42)]);
const digest=hash(bytes), recipeSha='a'.repeat(64), sourceHash='b'.repeat(64);
const slug='atelier-qualif-seul',recipe='kroeung-jaune', id='atelier:'+slug,recipeId='recette:'+recipe;
const audioPath='audio/workshops/atelier-pratique-'+slug+'/atelier-coral-'+digest.slice(0,12)+'.mp3';
const pagePath='apprendre/pratique/'+slug+'/index.html', image='images/cuisine/sample.webp';
const intent={contract:'cdc-coral-studio-release-intent-v1',creation_id:'c-'+'a'.repeat(24),
 creation_version:2,request_id:'b'.repeat(48),binding_sha256:sourceHash,recipe_sha256:recipeSha,
 recipe_slug:recipe,candidate_public_slug:slug,candidate_workshop_slug:'atelier-pratique-'+slug,
 candidate_audio_path:audioPath,mp3_sha256:digest,mp3_bytes:bytes.length,mp3_duration_seconds:7,
 model:'gpt-4o-mini-tts',voice:'coral',speed_milli:930,human_publication_consent:true,
 publication_ready:false,deployment_triggered:false,chapters:['intro','installer','preparer','assembler',
  'maitriser','rectifier','terminer'].map((id,i)=>({id,startSec:i,endSec:i+1,text_sha256:sourceHash}))};
async function save(root,path,data){
 const full=join(root,path);await mkdir(dirname(full),{recursive:true});await writeFile(full,data);
}
const index=(x)=>JSON.stringify({items:x});
const canonical={id:recipeId,fingerprint:recipeSha,model:'recipes'};
const workshop={id,model:'cookingWorkshopGuides',fingerprint:sourceHash};
const other={id:'atelier:ancien-absent-du-build',model:'cookingWorkshopGuides'};
const amok={id:'atelier:atelier-pratique-amok-trey'};
const prior=[canonical,other], built=[canonical,workshop,amok];
const names=['social-feed.json','editorial-source-index.json','editorial-guided-fields.json'];
async function fixture(){
 const root=await mkdtemp(join(tmpdir(),'cdc-coral-private-result-')),dist=join(root,'build'),baseline=join(root,'capture');
 await save(dist,pagePath,'<a href="/recettes/'+recipe+'/">recette</a><audio src="/'+audioPath+
  '"></audio><img src="/'+image+'"><script src="/_astro/test.js"></script>');
 await save(dist,audioPath,bytes);
 await save(dist,image,Buffer.from('image existante'));
 await save(dist,'_astro/test.js','/* asset partagé */');
 const url='https://www.cuisine-du-cambodge.com/apprendre/pratique/'+slug+'/';
 for(const name of names){
  await save(baseline,name,index(prior));
  await save(dist,name,index(name===names[0]?[canonical,{...workshop,url},amok]:built));
 }
 return {root,dist,baseline,intent,audioBytes:bytes,visualPath:image};
}
test('checks exact Astro page, assets, audio, canonical linkage and measures unrelated Amok discrepancy read-only',async()=>{
 const f=await fixture();try{
  const result=await inspectCoralPrivateAstroOutput(f);
  assert.equal(result.workshopSourceSha256,sourceHash);
  assert.equal(result.audioPath,audioPath);
  assert.deepEqual(result.assets.map(x=>x.path),[image,'_astro/test.js']);
  assert.ok(result.liveSnapshot.indexes.every(row=>row.missingOrChanged.includes(other.id)));
  assert.ok(result.liveSnapshot.indexes.every(row=>row.unrelatedAdditions.includes(amok.id)));
  assert.equal(await readFile(join(f.baseline,names[0]),'utf8'),index(prior));
  assert.equal(await readFile(join(f.dist,names[1]),'utf8'),index(built));
 }finally{await rm(f.root,{recursive:true,force:true});}
});
test('refuses archived collisions, a stale recipe, wrong audio, symlink assets, or forged approval',async()=>{
 const f=await fixture();try{
  assert.throws(()=>validateCoralStudioReleaseIntent({...intent,recipe_slug:'amok-trey'}),/INTENT/);
  assert.throws(()=>validateCoralStudioReleaseIntent({...intent,simulated:true}),/INTENT/);
  assert.throws(()=>validateCoralStudioReleaseIntent({...intent,human_publication_consent:false}),/INTENT/);
  await assert.rejects(inspectCoralPrivateAstroOutput({...f,audioBytes:Buffer.alloc(bytes.length)}),/AUDIO_SHA/);
  await save(f.baseline,names[0],index([...prior,workshop]));
  await assert.rejects(inspectCoralPrivateAstroOutput(f),/BASELINE_CONFLICT/);
  await save(f.baseline,names[0],index(prior));
  await save(f.dist,names[1],index([{...canonical,fingerprint:sourceHash},workshop]));
  await assert.rejects(inspectCoralPrivateAstroOutput(f),/RECIPE_SHA_STALE/);
  await save(f.dist,names[1],index(built));
  await rm(join(f.dist,image));await symlink(join(f.dist, pagePath),join(f.dist,image));
  await assert.rejects(inspectCoralPrivateAstroOutput(f),/INPUT_FILE/);
 }finally{await rm(f.root,{recursive:true,force:true});}
});
test('overlay refuses protected Amok paths and linked historical audio trees before edits',async()=>{
 const f=await fixture();try{
  const root=join(f.root,'repo');
  const blueprint={slug,sourceRecipeSlug:recipe,media:{finishedPreparationImage:'/'+image},
   audio:{asset:{audioUrl:'/'+audioPath,chapters:[],scriptSha256:sourceHash}}};
  const media=await readFile(join(f.dist,image));
  await save(root,'public/'+image,media);
  const registry="export const cookingWorkshopGuides=[amokTrey];\n";
  await save(root,'src/data/cookingWorkshopGuides.ts',registry);
  await mkdir(join(root,'src/data/atelier-recette-guides'),{recursive:true});
  await mkdir(join(root,'src/data/atelier-recette-audio'),{recursive:true});
  await symlink(f.dist,join(root,'public/audio'));
  const overlayIntent={...intent,visualSha256:hash(media)};
  await assert.rejects(prepareCoralPrivateAstroOverlay({root,blueprint,intent:{...overlayIntent,recipe_slug:'amok-trey'},audioBytes:bytes}),/OVERLAY_IDENTITY/);
  await assert.rejects(prepareCoralPrivateAstroOverlay({root,blueprint,intent:overlayIntent,audioBytes:bytes}),/INPUT_TREE/);
  assert.equal(await readFile(join(root,'src/data/cookingWorkshopGuides.ts'),'utf8'),registry);
 }finally{await rm(f.root,{recursive:true,force:true});}
});
