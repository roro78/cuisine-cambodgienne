import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm,cp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {syncSocialMedia} from '../scripts/sync-social-media.mjs';
import {loadLocalSocialMedia} from '../scripts/package-social-media.mjs';
import {probeSocialMedia} from '../scripts/probe-social-media.mjs';
const root=new URL('../',import.meta.url);
test('real catalog media are verified, immutable and reusable through the entire orchestrator',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'cdc-real-sync-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const dest=join(dir,'objects');await mkdir(dest);
 const events=[],reads=[];
 const args={publicDir:new URL('public/',root).pathname,destinationDir:dest,baseUrl:'https://example.org/cdc-social-media/sha256/',onEvent:e=>events.push(e),probe:o=>probeSocialMedia({...o,fetchImpl:async(url,options)=>{
  const name=new URL(url).pathname.split('/').pop();reads.push(options.headers['User-Agent']);
  return new Response(await readFile(join(dest,name)),{headers:{'Content-Type':'image/jpeg'}});
 }})};
 const count=(await loadLocalSocialMedia()).qualified.length;
 const first=await syncSocialMedia(args);assert.equal(first.added,count);assert.equal(first.httpChecks,count*2);
 const second=await syncSocialMedia(args);assert.equal(second.added,0);assert.equal(second.verified,count);
 assert.equal(reads.filter(x=>x==='Meta-ExternalAgent').length,count*2);
 assert.deepEqual(events.slice(0,4).map(x=>x.phase),['load','pack','install','probe']);
 // A tampered existing object must stop before any outgoing probe, never overwrite.
 const {qualified}=await loadLocalSocialMedia();const path=join(dest,qualified[0].source.socialRights.sha256+'.jpg');
 await writeFile(path,'changed');const before=reads.length;
 await assert.rejects(syncSocialMedia(args),/media_(?:digest_mismatch|file_invalid)/);
 assert.equal(reads.length,before);assert.equal(await readFile(path,'utf8'),'changed');
 assert.deepEqual(events.at(-1),{event:'failed',phase:'install'});
});
test('the delivery wrapper excludes concurrent runs and releases after process exit',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'cdc-lock-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const scripts=join(dir,'scripts'),dest=join(dir,'assets');await mkdir(scripts);await mkdir(dest);
 await cp(new URL('scripts/run-social-media-sync.sh',root),join(scripts,'run-social-media-sync.sh'));
 await writeFile(join(scripts,'sync-social-media.mjs'),"console.log('LOCKED'); setTimeout(()=>{},500)");
 const start=()=>spawn('/bin/sh',[join(scripts,'run-social-media-sync.sh'),dest,'https://example.org/cdc-social-media/sha256/']);
 const closed=p=>new Promise((res,rej)=>{p.on('error',rej);p.on('close',res)});
 const first=start();const ended=closed(first);await new Promise(r=>first.stdout.once('data',r));
 assert.equal(await closed(start()),75);assert.equal(await ended,0);
 const third=start();assert.equal(await closed(third),0);
});

test('a newly qualified source uses the same pack/install/probe path without publication',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'cdc-new-sync-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const dest=join(dir,'objects'),pub=join(dir,'public');await mkdir(dest);await mkdir(join(pub,'social-assets'),{recursive:true});
 const {qualified}=await loadLocalSocialMedia();const chosen=structuredClone(qualified[0]);
 // Synthetic identity is confined to this temporary fixture. No rights decision
 // or new source is written into the production registry.
 chosen.sourceId=chosen.source.id='technique:fixture-new-qualified';
 const filename='technique-fixture-new-qualified-v20261201.jpg';
 const priorName=new URL(chosen.imageUrl).pathname.split('/').pop();
 chosen.imageUrl=chosen.source.imageUrl='https://www.cuisine-du-cambodge.com/social-assets/'+filename;
 const original=chosen.source.socialRights.path.slice(1);
 await mkdir(join(pub,original,'..'),{recursive:true});
 await cp(new URL('public/'+original,root),join(pub,original));
 await cp(new URL('public/social-assets/'+priorName,root),join(pub,'social-assets',filename));
 let probes=0;
 const result=await syncSocialMedia({publicDir:pub,destinationDir:dest,baseUrl:'https://example.org/cdc-social-media/sha256/',load:async()=>({qualified:[chosen],excluded:[]}),probe:o=>probeSocialMedia({...o,fetchImpl:async url=>{probes++;return new Response(await readFile(join(dest,new URL(url).pathname.split('/').pop())),{headers:{'Content-Type':'image/jpeg'}})}})});
 assert.equal(result.qualified,1);assert.equal(result.added,1);assert.equal(probes,2);
});
