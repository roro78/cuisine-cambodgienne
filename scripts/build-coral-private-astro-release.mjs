#!/usr/bin/env node
/** Private-only recovery of the Astro build path from #248.
 * Never use on a developer checkout or public webroot. No transport/publisher.
 */
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,lstat,realpath,mkdir} from 'node:fs/promises';
import {resolve,dirname,join,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {projectCoralStudioBlueprint} from './project-coral-studio-blueprint.mjs';
import {loadCanonicalRecipes,validateWorkshopBlueprint} from './check-workshop-blueprints.mjs';
import {validateCoralStudioReleaseIntent} from './package-coral-approved-release.mjs';
import {probeAudio} from './coral-tts-audio.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const safeName=/^[a-z0-9][a-z0-9-]{2,99}$/;
const legacyWorkshopAliases=new Set(['kroeung-jaune','amok-trey']);
const fail=code=>{throw Error('CORAL_PRIVATE_BUILD_'+code);};
function below(root,path){return path.startsWith(root+sep);}
async function assertNoLinks(root,path){
 if(root!==path&&!below(root,path))fail('OUTSIDE_ROOT');
 for(let p=path;;p=dirname(p)){
  try{const s=await lstat(p);if(!s.isDirectory()||s.isSymbolicLink())fail('INPUT_TREE');}
  catch(e){if(e.code!=='ENOENT')throw e;}
  if(p===root)break;
 }
}
async function privateFile(path,max){
 const s=await lstat(path);
 if(!s.isFile()||s.isSymbolicLink()||s.size<1||s.size>max||await realpath(path)!==path)fail('INPUT_FILE');
 const bytes=await readFile(path);
 if(bytes.length!==s.size)fail('INPUT_CHANGED');
 return bytes;
}
function run(command,args,cwd){
 try{return execFileSync(command,args,{cwd,encoding:'utf8',timeout:180000,
  env:{PATH:process.env.PATH,HOME:process.env.HOME,USERPROFILE:process.env.USERPROFILE,
   SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMPDIR:process.env.TMPDIR,
   XDG_CONFIG_HOME:process.env.XDG_CONFIG_HOME,ASTRO_TELEMETRY_DISABLED:'1',CI:'1'},stdio:['ignore','pipe','pipe'],maxBuffer:2000000}).trim();}
 catch{fail('PROCESS_'+command.replace(/[^a-z]/gi,''));}
}
export function verifyPrivateBuildCheckout(root,sourceSha){
 if(!/^[a-f0-9]{40}$/.test(sourceSha??''))fail('SOURCE_SHA');
 if(resolve(run('git',['rev-parse','--show-toplevel'],root))!==root)fail('CHECKOUT_ROOT');
 if(run('git',['rev-parse','HEAD'],root)!==sourceSha)fail('WRONG_COMMIT');
 if(run('git',['rev-parse','--abbrev-ref','HEAD'],root)!=='HEAD')fail('DETACHED_CHECKOUT_REQUIRED');
 if(run('git',['status','--porcelain','--untracked-files=all'],root)!=='')fail('CHECKOUT_NOT_CLEAN');
 return sourceSha;
}
export async function prepareCoralPrivateAstroOverlay({root,blueprint,intent,audioBytes,importName='coralStudioPrivate'}){
 const slug=intent.candidate_public_slug;
 if(!safeName.test(slug)||legacyWorkshopAliases.has(slug)||intent.recipe_slug==='amok-trey'||
   intent.candidate_audio_path!=='audio/workshops/atelier-pratique-'+slug+'/atelier-coral-'+String(intent.mp3_sha256).slice(0,12)+'.mp3'||blueprint.slug!==slug||
   blueprint.sourceRecipeSlug!==intent.recipe_slug||
   blueprint.audio?.asset?.audioUrl!=='/'+intent.candidate_audio_path||
   !Buffer.isBuffer(audioBytes)||audioBytes.length!==intent.mp3_bytes||
   sha(audioBytes)!==intent.mp3_sha256)
   fail('OVERLAY_IDENTITY');
 const audioPath=resolve(root,'public',intent.candidate_audio_path);
 const guidePath=resolve(root,'src/data/atelier-recette-guides',slug+'.json');
 const audioManifestPath=resolve(root,'src/data/atelier-recette-audio','coral-studio-'+slug+'.json');
 const guideRoot=resolve(root,'src/data/atelier-recette-guides');
 const assetRoot=resolve(root,'public/audio/workshops');
 for(const path of [audioPath,guidePath,audioManifestPath]){
  if(!(path.startsWith(guideRoot+sep)||path.startsWith(assetRoot+sep)||
     path.startsWith(resolve(root,'src/data/atelier-recette-audio')+sep)))fail('OVERLAY_PATH');
 }
 // Human-reviewed existing media must be present in the pinned public tree.
 const image=resolve(root,'public',blueprint.media.finishedPreparationImage.slice(1));
 const imageRoot=resolve(root,'public/images/cuisine');
 if(await realpath(imageRoot)!==imageRoot)fail('MEDIA_ROOT');
 if(!image.startsWith(imageRoot+sep)||(await realpath(image))!==image||
   (await lstat(image)).isSymbolicLink()||
   !/^[a-f0-9]{64}$/.test(intent.visualSha256??'')||
   sha(await privateFile(image,8000000))!==intent.visualSha256)
   fail('MEDIA_SHA');
 // Intentionally check against the HUMAN profile in the caller as well.
 const reg=resolve(root,'src/data/cookingWorkshopGuides.ts');
 await assertNoLinks(root,dirname(reg));
 const text=(await privateFile(reg,20000)).toString('utf8');
 const line=text.match(/^export const cookingWorkshopGuides=\[([^\n;]+)\];$/m);
 if(!line||!/^coralStudioPrivate[0-9]*$/.test(importName)||text.includes("import "+importName+" from "))fail('REGISTRY');
 const edit="import "+importName+" from './atelier-recette-guides/"+slug+".json';\n"+
  text.replace(line[0],"export const cookingWorkshopGuides=["+line[1]+","+importName+"];");
 // Missing files are mandatory: collision with a previously published guide
 // or an older audio version must never overwrite anything.
 for(const path of [guidePath,audioManifestPath,audioPath]){
  await assertNoLinks(root,dirname(path));
  try{await lstat(path);fail('TARGET_EXISTS');}
  catch(e){if(e.code!=='ENOENT')throw e;}
 }
 await mkdir(dirname(audioPath),{recursive:true,mode:0o700});
 await writeFile(guidePath,JSON.stringify(blueprint,null,2)+'\n',{flag:'wx',mode:0o600});
 const manifest={atelier:slug,canonicalRecipe:intent.recipe_slug,
  status:'audio_validated',voice:'coral',privateTranscript:true,
  audioUrl:blueprint.audio.asset.audioUrl,
  durationSec:intent.mp3_duration_seconds,sha256:intent.mp3_sha256,
  chapters:blueprint.audio.asset.chapters,
  scriptSha256:blueprint.audio.asset.scriptSha256,
  review:{acousticListening:true,mobile:true,desktop:true},
  sourceBackend:'Coral Speech (private reviewed Studio)'};
 await writeFile(audioManifestPath,JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});
 await writeFile(audioPath,audioBytes,{flag:'wx',mode:0o600});
 await writeFile(reg,edit,{flag:'w',mode:0o600});
 return {guidePath,audioManifestPath,audioPath,registryPath:reg};
}

const INDEX=['social-feed.json','editorial-source-index.json','editorial-guided-fields.json'];
async function indexes(root){
 return Promise.all(INDEX.map(async name=>{
  const bytes=await privateFile(join(root,name),1000000);
  const items=JSON.parse(bytes.toString('utf8')).items;
  if(!Array.isArray(items)||items.some(x=>!x||typeof x.id!=='string')||
    new Set(items.map(x=>x.id)).size!==items.length)fail('INDEX');
  return {bytes,rows:new Map(items.map(x=>[x.id,x]))};
 }));
}
const AMOK_PUBLIC_PATH='apprendre/pratique/amok-trey/index.html';
const AMOK_AUDIO_PATH='audio/workshops/atelier-pratique-amok-trey/atelier-coral-v4.mp3';

export async function inspectCoralPrivateAstroOutput({dist,intent,audioBytes,baseline=null,visualPath}){
 const r=validateCoralStudioReleaseIntent(intent);
 const root=resolve(dist);
 const canonical='/recettes/'+r.recipe_slug+'/';
 const workshop='/apprendre/pratique/'+r.candidate_public_slug+'/';
 const pagePath=workshop.slice(1)+'index.html';
 const audioPath=r.candidate_audio_path;
 const html=await privateFile(join(root,pagePath),1000000);
 const rendered=html.toString('utf8');
 if(!rendered.includes('href="'+canonical+'"')||!rendered.includes('/'+audioPath)||
    !/^images\/cuisine\/[a-z0-9-]+\.webp$/.test(visualPath??'')||!rendered.includes('/'+visualPath))
  fail('ASTRO_LINK');
 const builtAudio=await privateFile(join(root,audioPath),32000000);
 if(!Buffer.isBuffer(audioBytes)||builtAudio.length!==r.mp3_bytes||
    builtAudio.toString('ascii',0,3)!=='ID3'||
    sha(builtAudio)!==r.mp3_sha256||sha(audioBytes)!==r.mp3_sha256)fail('AUDIO_SHA');
 const [social,canonicalSource,guided]=await indexes(root);
 const id='atelier:'+r.candidate_public_slug;
 const recipeId='recette:'+r.recipe_slug;
 if(canonicalSource.rows.get(recipeId)?.fingerprint!==r.recipe_sha256||
    guided.rows.get(recipeId)?.fingerprint!==r.recipe_sha256)fail('RECIPE_SHA_STALE');
 const row=canonicalSource.rows.get(id),guide=guided.rows.get(id);
 if(row?.model!=='cookingWorkshopGuides'||guide?.model!==row.model||
    !/^[a-f0-9]{64}$/.test(row.fingerprint??'')||guide.fingerprint!==row.fingerprint||
    social.rows.get(id)?.url!=='https://www.cuisine-du-cambodge.com'+workshop)fail('INDEX_BINDING');
 const dependencies=[visualPath,...new Set((rendered.match(/\/_astro\/[A-Za-z0-9_.-]+\.(?:css|m?js)\b/g)||[]).map(x=>x.slice(1)))];
 const assets=await Promise.all(dependencies.map(async path=>({path,sha256:sha(await privateFile(join(root,path),16000000))})));
 let liveSnapshot=null;
 if(baseline!==null){
  const before=await indexes(resolve(baseline));
  if(before.some(x=>x.rows.has(id)||x.rows.has('atelier:'+r.candidate_workshop_slug))||before[1].rows.get(recipeId)?.fingerprint!==r.recipe_sha256||
     before[2].rows.get(recipeId)?.fingerprint!==r.recipe_sha256)fail('BASELINE_CONFLICT');
  const compare=[social,canonicalSource,guided].map((after,j)=>({
   name:INDEX[j],baselineSha256:sha(before[j].bytes),candidateSha256:sha(after.bytes),
   unchanged:[...before[j].rows].filter(([key,v])=>JSON.stringify(after.rows.get(key))===JSON.stringify(v)).length,
   missingOrChanged:[...before[j].rows].filter(([key,v])=>JSON.stringify(after.rows.get(key))!==JSON.stringify(v)).map(([key])=>key),
   unrelatedAdditions:[...after.rows.keys()].filter(key=>key!==id&&!before[j].rows.has(key))
  }));
  liveSnapshot={indexes:compare};
 }
 return {id,workshopSourceSha256:row.fingerprint,html,builtAudio,pagePath,audioPath,assets,liveSnapshot};
}

export async function buildCoralPrivateAstroRelease({root,packetPath,audioPath,out,sourceSha,baseline=null}){
 const checkout=resolve(root),destination=resolve(out),input=resolve(packetPath),audio=resolve(audioPath);
 if(await realpath(checkout)!==checkout||!below(dirname(destination),destination)||
    await realpath(dirname(destination))!==dirname(destination)||
    [destination,input,audio].some(p=>p===checkout||below(checkout,p)||below(p,checkout))||
    [input,audio].some(p=>p===destination||below(destination,p)))fail('OUTSIDE_CHECKOUT_REQUIRED');
 try{await lstat(destination);fail('OUTPUT_EXISTS');}catch(e){if(e.code!=='ENOENT')throw e;}
 // Existing or linked dist is not trusted, even if ignored by Git.
 try{await lstat(join(checkout,'dist'));fail('FRESH_BUILD_REQUIRED');}catch(e){if(e.code!=='ENOENT')throw e;}
 verifyPrivateBuildCheckout(checkout,sourceSha);
 const packet=JSON.parse((await privateFile(input,1500000)).toString('utf8'));
 if(packet?.contract!=='cdc-coral-studio-private-build-inputs-v1'||!packet.source||
    !packet.profile||!packet.intent||Object.hasOwn(packet,'visual')||
    Object.hasOwn(packet.profile,'privateVisualVersion'))fail('PACKET_OR_NEW_MEDIA');
 const r=validateCoralStudioReleaseIntent(packet.intent);
 const bytes=await privateFile(audio,32000000);
 if(bytes.toString('ascii',0,3)!=='ID3')fail('AUDIO_HEADER');
 const measured=await probeAudio(audio).catch(()=>fail('AUDIO_PROBE'));
 if(measured.codec!=='mp3'||measured.sampleRate!==24000||measured.channels!==1||
    Math.abs(measured.duration-r.mp3_duration_seconds)>0.15)fail('AUDIO_FORMAT');
 // Archives may have chapter timings only in the signed intent. When the MP3
 // also embeds chapter metadata, the two ordered sets must agree.
 if(measured.chapters.length&&(measured.chapters.length!==7||
    measured.chapters.some((c,i)=>c.tags?.title!==r.chapters[i].id||
    Math.abs(Number(c.start_time)-r.chapters[i].startSec)>0.02||
    Math.abs(Number(c.end_time)-r.chapters[i].endSec)>0.02)))fail('AUDIO_CHAPTERS');
 const recipes=await loadCanonicalRecipes(join(checkout,'src/data/recipes.ts'));
 const projection=projectCoralStudioBlueprint({...packet,recipes,root:checkout});
 if(validateWorkshopBlueprint({...projection,status:'review'},recipes).length)fail('BLUEPRINT');
 const tracked=run('git',['ls-files','--','public/audio/workshops/*.mp3',
  'src/data/atelier-recette-guides/*.json','src/data/atelier-recette-audio/*.json'],checkout)
  .split('\n').filter(Boolean);
 if(!tracked.includes('public/'+AMOK_AUDIO_PATH)||!tracked.includes('src/data/atelier-recette-guides/amok-trey.json'))
  fail('AMOK_BASELINE_MISSING');
 const checks=await Promise.all(tracked.map(async p=>[p,sha(await privateFile(join(checkout,p),32000000))]));
 await prepareCoralPrivateAstroOverlay({root:checkout,blueprint:projection,
  intent:{...r,visualSha256:packet.profile.visualSha256},audioBytes:bytes});
 // This is a private render only: do not run the npm prebuild hooks that
 // rewrite shared image derivatives and generate the public social JPEGs.
 run(process.execPath,['node_modules/astro/astro.js','build'],checkout);
 const dist=join(checkout,'dist');
 for(const [p,hash] of checks){
  if(sha(await privateFile(join(checkout,p),32000000))!==hash)fail('HISTORY_CHANGED');
  if(p.startsWith('public/')&&sha(await privateFile(join(dist,p.slice(7)),32000000))!==hash)
   fail('HISTORICAL_AUDIO_BUILD_CHANGED');
 }
 if(!(await privateFile(join(dist,AMOK_PUBLIC_PATH),1000000)).toString('utf8').includes('/'+AMOK_AUDIO_PATH))
   fail('AMOK_REGRESSION');
 const reviewed=await inspectCoralPrivateAstroOutput({dist,intent:r,audioBytes:bytes,baseline,
   visualPath:projection.media.finishedPreparationImage.slice(1)});
 // Deliberately omit the catalogue, sitemap, recipe, historical files, all
 // three JSON indexes and social output, even if generated inside the lab.
 const entries=[[reviewed.pagePath,reviewed.html],[reviewed.audioPath,reviewed.builtAudio]];
 await mkdir(destination,{mode:0o700});
 for(const [path,data] of entries){
  const absolute=join(destination,path);
  await mkdir(dirname(absolute),{recursive:true,mode:0o700});
  await writeFile(absolute,data,{flag:'wx',mode:0o600});
 }
 const manifest={contract:'cdc-coral-private-astro-preview-v1',sourceCommit:sourceSha,workshop:reviewed.id,
  requestId:r.request_id,bindingSha256:r.binding_sha256,workshopSourceSha256:reviewed.workshopSourceSha256,
  fileHashes:entries.map(([path,data])=>({path,bytes:data.length,sha256:sha(data)})),
  assetsMustAlreadyExist:reviewed.assets,
  baselineComparison:reviewed.liveSnapshot,published:false,deployable:false,
  requires:['fresh_studio_authority','scoped_catalogue_and_recipe_link_plan',
    'live_target_collision_and_asset_check','verified_off_webroot_backup','restore_rehearsal','explicit_release_approval']};
 await writeFile(join(destination,'BUNDLE-MANIFEST-PRIVE.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});
 return manifest;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const args=process.argv.slice(2),keys=new Map([['--root','root'],['--packet','packetPath'],
   ['--audio','audioPath'],['--out','out'],['--source-sha','sourceSha'],['--baseline','baseline']]), options={};
  if(args.length%2)fail('ARGS');
  for(let i=0;i<args.length;i+=2){
   const key=keys.get(args[i]);
   if(!key||!args[i+1]||Object.hasOwn(options,key))fail('ARGS');
   options[key]=args[i+1];
  }
  if(['root','packetPath','audioPath','out','sourceSha'].some(k=>!options[k]))fail('ARGS');
  await buildCoralPrivateAstroRelease(options);
  process.stdout.write('CORAL_ASTRO_PRIVATE_PREVIEW_ONLY; NO_PUBLICATION\n');
 }catch(error){process.stderr.write(String(error.message||'CORAL_ASTRO_FAILED')+'\n');process.exitCode=1;}
}
