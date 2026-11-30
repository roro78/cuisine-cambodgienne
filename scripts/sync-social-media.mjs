import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {loadLocalSocialMedia,createSocialMediaBundle} from './package-social-media.mjs';
import {installSocialMediaAssets} from './install-social-media-assets.mjs';
import {probeSocialMedia} from './probe-social-media.mjs';

export async function syncSocialMedia({publicDir,destinationDir,baseUrl,load=loadLocalSocialMedia,pack=createSocialMediaBundle,install=installSocialMediaAssets,probe=probeSocialMedia}){
 const base=new URL(baseUrl);
 if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||!base.pathname.endsWith('/cdc-social-media/sha256/'))throw Error('invalid_delivery_base');
 const stage=await mkdtemp(join(tmpdir(),'cdc-media-sync-'));
 try{
  const bundle=join(stage,'bundle');
  const selection=await load();
  const manifest=await pack({publicDir,outputDir:bundle,...selection});
  const installed=await install(bundle,destinationDir);
  const checks=await probe({manifest,baseUrl});
  return {qualified:manifest.entries.length,excluded:manifest.excluded.length,...installed,httpChecks:checks.length};
 }finally{await rm(stage,{recursive:true,force:true});}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  if(process.argv.length!==4)throw Error('usage: node scripts/sync-social-media.mjs /existing/destination https://verified-host/cdc-social-media/sha256/');
  const check=spawnSync(process.execPath,[fileURLToPath(new URL('./sync-social-rights-registry.mjs',import.meta.url))],{stdio:'inherit'});
  if(check.status!==0)throw Error('registry_check_failed');
  console.log(JSON.stringify(await syncSocialMedia({publicDir:fileURLToPath(new URL('../public/',import.meta.url)),destinationDir:process.argv[2],baseUrl:process.argv[3]})));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
