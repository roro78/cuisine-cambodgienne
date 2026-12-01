import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {loadLocalSocialMedia,createSocialMediaBundle} from './package-social-media.mjs';
import {installSocialMediaAssets} from './install-social-media-assets.mjs';
import {probeSocialMedia} from './probe-social-media.mjs';

export async function syncSocialMedia({publicDir,destinationDir,baseUrl,onEvent=()=>{},load=loadLocalSocialMedia,pack=createSocialMediaBundle,install=installSocialMediaAssets,probe=probeSocialMedia}){
 const base=new URL(baseUrl);
 if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||!base.pathname.endsWith('/cdc-social-media/sha256/'))throw Error('invalid_delivery_base');
 const stage=await mkdtemp(join(tmpdir(),'cdc-media-sync-'));
 let phase='load';
 try{
  const bundle=join(stage,'bundle');
  onEvent({event:'started',phase});
  const selection=await load();
  phase='pack';onEvent({event:'started',phase});
  const manifest=await pack({publicDir,outputDir:bundle,...selection});
  phase='install';onEvent({event:'started',phase});
  const installed=await install(bundle,destinationDir);
  phase='probe';onEvent({event:'started',phase});
  const checks=await probe({manifest,baseUrl});
  const result={qualified:manifest.entries.length,excluded:manifest.excluded.length,...installed,httpChecks:checks.length};
  onEvent({event:'completed',...result});
  return result;
 }catch(error){
  // No captions, URLs, credentials or arbitrary exception payload in the journal.
  onEvent({event:'failed',phase});
  throw error;
 }finally{await rm(stage,{recursive:true,force:true});}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  if(process.argv.length!==4)throw Error('usage: node scripts/sync-social-media.mjs /existing/destination https://verified-host/cdc-social-media/sha256/');
  const check=spawnSync(process.execPath,[fileURLToPath(new URL('./sync-social-rights-registry.mjs',import.meta.url))],{stdio:'inherit'});
  if(check.status!==0)throw Error('registry_check_failed');
  await syncSocialMedia({publicDir:fileURLToPath(new URL('../public/',import.meta.url)),destinationDir:process.argv[2],baseUrl:process.argv[3],onEvent:event=>console.log(JSON.stringify({time:new Date().toISOString(),...event}))});
 }catch(e){console.error(e.message);process.exitCode=1;}
}
