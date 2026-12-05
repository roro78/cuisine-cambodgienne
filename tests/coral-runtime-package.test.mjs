import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,readFile,writeFile,rm,readdir,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {TTS_CHAPTER_IDS} from '../scripts/coral-tts-audio.mjs';
import {REAL_SPEECH_REQUEST_CONTRACT,REAL_SPEECH_PROVIDER,coralRealSpeechRequestId} from '../scripts/coral-real-speech-request.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const liveAuthority='https://www.cuisine-du-cambodge.com/gestion-contenus/?tts_authority=1';
const jobToken='fixture-job-token-'.repeat(4);
const legacyId='a'.repeat(48);

function sampleSpeechRequest(){
 const chapters=TTS_CHAPTER_IDS.map((id,i)=>{
  const text=('Phrase technique fictive pour tester le chapitre num?ro '+i+'. ').repeat(14);
  return {id,text,sha256:hash(text)};
 });
 const request={contract:REAL_SPEECH_REQUEST_CONTRACT,creation_id:'c-'+'1'.repeat(24),
  creation_version:4,binding_sha256:'a'.repeat(64),recipe_sha256:'b'.repeat(64),
  chapters,voice:'coral',provider:REAL_SPEECH_PROVIDER,speed_milli:930,
  rights_sha256:'c'.repeat(64),reviews_sha256:'d'.repeat(64),max_spend_microusd:1000000};
 return {...request,request_id:coralRealSpeechRequestId(request)};
}
async function runRuntime(start,env,use){
 const g=await start(env,{listenPort:0});
 g.stopWorker();
 try{
  const url='http://127.0.0.1:'+g.server.address().port;
  const call=(path,options={})=>fetch(url+path,{...options,headers:{
   Authorization:'Bearer '+jobToken,...options.headers}});
  await use({g,url,call});
 }finally{await new Promise(resolve=>g.server.close(resolve));}
}

test('complete Docker allowlist imports and starts the offline worker, with old job receipts intact',async()=>{
 const dockerfile=await readFile(new URL('../deploy/coral/Dockerfile',import.meta.url),'utf8');
 const ignore=await readFile(new URL('../deploy/coral/Dockerfile.dockerignore',import.meta.url),'utf8');
 const files=dockerfile.match(/^COPY\s+([\s\S]*?)\s+\.\/scripts\/$/m)[1].match(/scripts\/[\w-]+\.mjs/g);
 assert.equal(new Set(files).size,18);
 assert.deepEqual(ignore.split(/\r?\n/).filter(x=>x.startsWith('!scripts/')).map(x=>x.slice(1)).sort(),files.toSorted());
 assert.match(dockerfile,/install -y --no-install-recommends ffmpeg/);
 assert.match(dockerfile,/USER 1000:1000/);
 assert.match(dockerfile,/r\.status===401/);
 const sandbox=await mkdtemp(join(tmpdir(),'cdc-coral-worker-'));
 try{
  const installed=join(sandbox,'app');
  for(const name of files){
   const output=join(installed,name);
   await mkdir(dirname(output),{recursive:true});
   await copyFile(new URL('../'+name,import.meta.url),output);
  }
  for(const name of files)await import(pathToFileURL(join(installed,name)).href);
  const {startEditorialJobRuntime}=await import(pathToFileURL(join(installed,'scripts/editorial-ai-job-gateway.mjs')).href);
  const root=join(sandbox,'jobs'),legacyDir=join(root,legacyId);
  const budget=join(sandbox,'budget');
  await mkdir(root,{mode:0o700});
  await mkdir(legacyDir,{mode:0o700});
  await mkdir(budget,{mode:0o700});
  const oldReceipt='{"status":"succeeded","result":"{}"}';
  await writeFile(join(legacyDir,'request.json'),JSON.stringify({
   id:legacyId,created_at:1,request:{contract:'cdc-editorial-ai-content-request-v1',brief:{kind:'culture'}}
  }),{mode:0o600});
  await writeFile(join(legacyDir,'terminal.json'),oldReceipt,{mode:0o600});
  const env={CDC_EDITORIAL_JOB_SERVICE_ENABLED:'true',CDC_EDITORIAL_JOB_DIR:root,
   CDC_EDITORIAL_JOB_TOKEN:jobToken,CDC_EDITORIAL_JOB_PROVIDER:'ollama'};
  const speech=sampleSpeechRequest();
  const path='/editorial-ai/v1/jobs/'+speech.request_id;
  const put={method:'PUT',body:JSON.stringify(speech)};
  await runRuntime(startEditorialJobRuntime,env,async({g,url,call})=>{
   assert.equal((await fetch(url+'/')).status,401);
   assert.equal((await fetch(url+path,put)).status,401);
   assert.equal((await call(path,put)).status,422);
   assert.deepEqual(await g.state(legacyId),{id:legacyId,status:'succeeded',result:'{}'});
   await g.workOnce();
   assert.deepEqual(await readdir(root),[legacyId]);
  });
  const authority={CDC_CORAL_REAL_TTS_AUTHORITY_ENDPOINT:liveAuthority,
   // A missing synthetic secret denies before any HTTPS authority or provider call.
   CDC_CORAL_REAL_TTS_AUTHORITY_TOKEN_FILE:join(sandbox,'not-a-secret')};
  const paid={...env,...authority,CDC_CORAL_REAL_TTS_ENABLED:'true',
   CDC_CORAL_REAL_TTS_MODEL_QUALIFIED:'true',CDC_CORAL_REAL_TTS_SPEND_APPROVED:'true',
   CDC_CORAL_REAL_TTS_PROJECT_BUDGET_VERIFIED:'true',CDC_CORAL_EXTERNAL_BUDGET_DIR:budget,
   CDC_CORAL_EXTERNAL_DAILY_USD:'0.75',CDC_CORAL_EXTERNAL_MONTHLY_USD:'0.75'};
  for(const gate of ['CDC_CORAL_REAL_TTS_MODEL_QUALIFIED','CDC_CORAL_REAL_TTS_SPEND_APPROVED',
    'CDC_CORAL_REAL_TTS_PROJECT_BUDGET_VERIFIED']){
   await assert.rejects(startEditorialJobRuntime({...paid,[gate]:'false'},{listenPort:0}),/NOT_APPROVED/);
  }
  await assert.rejects(startEditorialJobRuntime({...paid,CDC_CORAL_REAL_TTS_AUTHORITY_ENDPOINT:'https://example.test/'},{listenPort:0}),/AUTHORITY_CONFIG/);
  await assert.rejects(startEditorialJobRuntime({...paid,CDC_CORAL_EXTERNAL_MONTHLY_USD:'2'},{listenPort:0}),/CORAL_REAL_DISABLED/);
  await runRuntime(startEditorialJobRuntime,paid,async({g,call})=>{
   assert.equal((await call(path,put)).status,202);
   await g.workOnce();
   const result=await g.state(speech.request_id);
   assert.equal(result.status,'interrupted');
   assert.equal(result.error,'CORAL_REAL_BLOCKED');
   assert.deepEqual(await readdir(budget),[]);
  });
  await runRuntime(startEditorialJobRuntime,{...env,...authority,CDC_CORAL_RELEASE_STAGING_ENABLED:'true'},async({g,call})=>{
   const saved=await g.state(speech.request_id);
   assert.equal(saved.status,'interrupted');
   assert.equal(saved.release_staged,false);
   assert.equal((await call(path,put)).status,422);
   assert.equal((await call(path+'/resume',{method:'POST'})).status,422);
   assert.equal((await call(path+'/release',{method:'POST',body:'{}'})).status,422);
   await g.workOnce();
   assert.equal(await readFile(join(legacyDir,'terminal.json'),'utf8'),oldReceipt);
   assert.deepEqual(await readdir(budget),[]);
  });
 }finally{await rm(sandbox,{recursive:true,force:true});}
});

test('historic completed Speech can stage private inputs without opening paid routes',async()=>{
 const root=await mkdtemp(join(tmpdir(),'cdc-coral-historic-'));
 const {createCoralRealSpeechStagingJobs}=await import('../scripts/coral-speech-real-jobs.mjs');
 const {createJobGateway}=await import('../scripts/editorial-ai-job-gateway.mjs');
 const speech=sampleSpeechRequest(),id=speech.request_id;
 const folder=join(root,id),store=join(folder,'real-tts');
 const audio=Buffer.alloc(1024,23),audioSha=hash(audio),filename='final-'+audioSha+'.mp3';
 const chapters=speech.chapters.map(({id,sha256},i)=>({id,text_sha256:sha256,startSec:i,endSec:i+1}));
 const slug='atelier-synthetique-controle',workshop='atelier-pratique-'+slug;
 const intent={contract:'cdc-coral-studio-release-intent-v1',
  creation_id:speech.creation_id,creation_version:speech.creation_version,request_id:id,
  binding_sha256:speech.binding_sha256,recipe_sha256:speech.recipe_sha256,
  recipe_slug:'recette-synthetique-controle',candidate_public_slug:slug,candidate_workshop_slug:workshop,
  candidate_audio_path:'audio/workshops/'+workshop+'/atelier-coral-'+audioSha.slice(0,12)+'.mp3',
  mp3_sha256:audioSha,voice:'coral',model:'gpt-4o-mini-tts',speed_milli:930,
  mp3_bytes:audio.length,mp3_duration_seconds:7,human_publication_consent:true,
  publication_ready:false,deployment_triggered:false,chapters};
 const packet={contract:'cdc-coral-studio-private-build-inputs-v1',intent,
  profile:{contract:'cdc-coral-studio-reviewed-blueprint-v1',creationId:speech.creation_id,
   creationVersion:speech.creation_version,requestId:id,bindingSha256:speech.binding_sha256,
   media:{imageValidated:true,rightsValidated:true},visualSha256:'c'.repeat(64),
   review:{recipeValidated:true,editorialValidated:true,audioListeningValidated:true,
    mobileValidated:true,desktopValidated:true,productionApproved:true}},
  source:{kind:'atelier',id:speech.creation_id,version:speech.creation_version,slug,
   title:'Atelier synthetique de qualification',atelier_reference:{recipeSlug:intent.recipe_slug},
   atelier_scripts:{chapters:speech.chapters.map(({id,text},index)=>({id,text,index}))}}};
 const path='/editorial-ai/v1/jobs/'+id;
 let approval=false;
 const realStagingJobs=createCoralRealSpeechStagingJobs({authorize:async()=>approval});
 assert.deepEqual(Object.keys(realStagingJobs),['state','stageRelease','stageBuildInputs']);
 try{
  await mkdir(folder,{mode:0o700});
  await mkdir(store,{mode:0o700});
  await writeFile(join(folder,'request.json'),JSON.stringify({id,created_at:1,request:speech}),{mode:0o600});
  await writeFile(join(store,filename),audio,{mode:0o600});
  await writeFile(join(store,'state.json'),JSON.stringify({
   status:'succeeded',completed_chapters:7,manifest_sha256:audioSha
  }),{mode:0o600});
  await writeFile(join(store,'manifest.json'),JSON.stringify({
   request_id:id,file:filename,sha256:audioSha,bytes:audio.length,duration:7,
   chapters:chapters.map(({id,startSec,endSec})=>({id,start:startSec,end:endSec}))
  }),{mode:0o600});
  await runRuntime(async()=>{
   const gateway=await createJobGateway({root,token:jobToken,realStagingJobs,
    provider:async()=>{throw Error('PROVIDER_FORBIDDEN');}});
   await new Promise(resolve=>gateway.server.listen(0,'127.0.0.1',resolve));
   return gateway;
  },{},async({g,call})=>{
   const post=(route,body)=>call(path+route,{method:'POST',body:JSON.stringify(body)});
   assert.equal((await g.state(id)).completed_chapters,7);
   assert.equal((await post('/release',intent)).status,422);
   approval=true;
   assert.equal((await post('/release',{...intent,recipe_slug:'amok-trey'})).status,422);
   assert.equal((await post('/release',intent)).status,202);
   assert.equal((await post('/build-inputs',packet)).status,202);
   assert.equal((await g.state(id)).build_inputs_staged,true);
   assert.equal((await post('/resume',{})).status,422);
   assert.equal((await call(path+'/audio')).status,422);
   await g.workOnce();
   assert.deepEqual(await readFile(join(store,filename)),audio);
   assert.deepEqual(await readdir(folder),['real-tts','request.json']);
  });
 }finally{await rm(root,{recursive:true,force:true});}
});
