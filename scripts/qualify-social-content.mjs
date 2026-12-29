#!/usr/bin/env node
/** Qualification sociale: détecte aussi les changements d'une image déjà qualifiée.
 * Rapport seul par défaut. Les nouveaux médias sont immuables; la publication et
 * la validation d'un brouillon existant restent des opérations séparées.
 */
import { build } from 'esbuild';
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { socialPhotoTransform, inspectSocialDimensions } from './social-image-layout.mjs';
import { planSocialQualification, writeQualifiedAssets } from './social-asset-qualification.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const write = process.argv.length === 3 && process.argv[2] === '--write';
if (process.argv.length > 3 || (process.argv.length === 3 && !write)) throw Error('usage: node scripts/qualify-social-content.mjs [--write]');
const date = new Date().toISOString().slice(0,10).replaceAll('-','');
const bundled = await build({entryPoints:[path.join(root,'src/data/socialCatalog.ts')],bundle:true,platform:'node',format:'esm',write:false,logLevel:'error'});
const {getSocialCatalog} = await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const registryPath = path.join(root,'automation/n8n/social-rights-registry.json');
const registry = JSON.parse(await readFile(registryPath,'utf8'));
const provenance = JSON.parse(await readFile(path.join(root,'automation/n8n/social-image-provenance.json'),'utf8'));
if (registry.schemaVersion!==1 || registry.product!=='cuisine-du-cambodge' || !registry.rights) throw Error('invalid_registry');
if (provenance.schemaVersion!==1 || provenance.product!=='cuisine-du-cambodge' || !provenance.images) throw Error('invalid_provenance');
const assetsDir = path.join(root,'public/social-assets');
if(write) await mkdir(assetsDir,{recursive:true});
const report = await planSocialQualification({items:getSocialCatalog(true),registry,provenance,assetsDir,publicDir:path.join(root,'public'),date,
  render:async (bytes,options)=>(await socialPhotoTransform(sharp(bytes),options)).jpeg({quality:85,mozjpeg:true}).toBuffer(),
  validate:async (bytes,sourceId,layout)=>{
    const meta=await sharp(bytes).metadata();
    if(meta.format!=='jpeg') throw Error('invalid_social_jpeg');
    inspectSocialDimensions(meta,sourceId,layout);
  }
});
console.log(`SOCIAL_QUALIFY_${write?'WRITE':'DRY_RUN'}`);
console.log(`already qualified: ${report.alreadyQualified.length}`);
for(const line of report.qualified) console.log('QUALIFIED',line);
for(const line of report.manual) console.log('MANUAL',line);
for(const line of report.errors) console.error('ERROR',line);
if(report.errors.length) process.exit(1);
if(write && report.changes.length){
  const entries = await writeQualifiedAssets(report);
  Object.assign(registry.rights,entries);
  await writeFile(registryPath,JSON.stringify(registry,null,2)+'\n');
  const sync=spawnSync(process.execPath,[path.join(root,'scripts/sync-social-rights-registry.mjs'),'--write'],{stdio:'inherit'});
  if(sync.status!==0) throw Error('registry_sync_failed');
}
console.log(`new or changed entries: ${report.changes.length}; manual: ${report.manual.length}`);
