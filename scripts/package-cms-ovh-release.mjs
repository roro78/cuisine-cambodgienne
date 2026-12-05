#!/usr/bin/env node
/**
 * Build an isolated CMS-only OVH release package. NO FTP, API calls or deploy.
 * Run only after Astro build: node scripts/package-cms-ovh-release.mjs dist /tmp/cms-ovh-bundle [--studio-only]
 */
import { copyFile, mkdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cmsReception } from './check-cms-ovh-readiness.mjs';

const publicIndexes=['social-feed.json','editorial-source-index.json','editorial-guided-fields.json'];
const studioFiles=[
 'gestion-contenus/index.php',
 'gestion-contenus/lib.php',
 'gestion-contenus/publication-gap-audit.php',
 'gestion-contenus/.htaccess',
 'gestion-contenus/atelier-narrations.json',
 'gestion-contenus/coral-v2-contract.json',
 'gestion-contenus/coral-v2-ai.php',
 'gestion-contenus/narrations-export.php',
 'gestion-contenus/coral-real-speech-bridge.php',
 'gestion-contenus/coral-real-speech-request.php'
];
function containsPath(parent,child){
 const path=relative(parent,child);
 return path===''||(!isAbsolute(path)&&path!=='..'&&!path.startsWith('..'+sep));
}
export async function packageCmsRelease({dist,out,studioOnly=false}){
 const source=await realpath(dist),destination=resolve(out);
 if(typeof studioOnly!=='boolean')throw Error('INVALID_STUDIO_SCOPE');
 // Resolve existing ancestors before removing an earlier package, including junctions.
 let ancestor=destination;
 let actualDestination;
 for(;;ancestor=dirname(ancestor)){
  try{
   actualDestination=resolve(await realpath(ancestor),relative(ancestor,destination));
   break;
  }catch(error){
   if(error.code!=='ENOENT'||dirname(ancestor)===ancestor)throw error;
  }
 }
 if(containsPath(source,actualDestination)||containsPath(actualDestination,source))throw Error('INVALID_DESTINATION');
 const filenames=studioOnly?studioFiles:[...publicIndexes,...studioFiles];
 await cmsReception({dir:source});
 for(const filename of filenames){
  const info=await stat(join(source,filename));
  if(!info.isFile()||info.size>524288)throw Error('INVALID_FILE_'+filename);
 }
 await rm(destination,{recursive:true,force:true});
 await mkdir(destination,{recursive:true,mode:0o700});
 const files=[];
 for(const filename of filenames){
  const input=join(source,filename),output=join(destination,filename);
  await mkdir(dirname(output),{recursive:true});
  await copyFile(input,output);
  const data=await readFile(output);
  files.push({path:filename,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
 }
 const manifest={
  contract:'cdc-ovh-cms-bundle-v1',
  ...(studioOnly?{scope:'studio-only'}:{}),
  staticFiles:filenames.length,
  files,
  requires:{
   protocol:'https',
   php:'8.2+',
   credentialFile:'~/.cuisine-asset-portal/config.php',
   protectedDrafts:'~/.cuisine-asset-portal/editorial-drafts/',
   manualUpload:true,
   existingContentUntouched:true
  },
  note:'No website-wide upload or automatic publication. Restore these exact files on failure.'
 };
 await writeFile(join(destination,'CMS-OVH-MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n',{mode:0o600});
 await writeFile(join(destination,'README.txt'),
  'Cuisine du Cambodge — CMS OVH scoped release (NO AUTO DEPLOY)\n'+
  (studioOnly
   ?'Transfer only the Studio files listed in the manifest. The three public indexes are excluded.\n'
   :'Transfer only the public indexes and Studio files listed in the manifest.\n')+
  'Before transfer, BACK UP any existing versions of the exact paths listed in the manifest.\n'+
  'Require HTTPS, executable PHP and Apache denies for all private PHP helpers AND atelier-narrations.json; keep config outside webroot.\n'+
  'This package intentionally excludes optional AI adapters and never enables an AI provider.\n'+
  'Do not transfer CMS-OVH-MANIFEST.json or README.txt into the site webroot.\n'+
  'Do not trigger ovh-production full-site replacement or any n8n/Meta workflow.\n'+
  'After transfer run: node scripts/check-cms-ovh-readiness.mjs --url https://www.cuisine-du-cambodge.com/\n'+
  'On a failed login or index check, restore the backed-up files and block CMS access.\n',
  {mode:0o600});
 return manifest;
}
async function main(){
 const [dist,out,...rest]=process.argv.slice(2);
 if(!dist||!out||rest.length>1||(rest.length&&rest[0]!=='--studio-only'))
  throw Error('Usage: node package-cms-ovh-release.mjs DIST OUTPUT_DIR [--studio-only]');
 const manifest=await packageCmsRelease({dist,out,studioOnly:rest[0]==='--studio-only'});
 process.stdout.write('CMS_OVH_SCOPED_PACKAGE_READY '+JSON.stringify({
  files:manifest.staticFiles,destination:resolve(out)
 })+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{await main()}catch(e){process.stderr.write('CMS_OVH_PACKAGE_BLOCKED '+(e?.message||'UNKNOWN')+'\n');process.exitCode=1}
}
