#!/usr/bin/env node
/**
 * Qualification sociale automatique des nouveaux contenus — voir
 * docs/SOCIAL-ELIGIBILITE-AUTOMATIQUE.md.
 *
 * Pour chaque source du catalogue social (src/data/socialCatalog.ts) qui a
 * une image mais pas encore d'autorisation au registre des droits
 * (automation/n8n/social-rights-registry.json) :
 *  - si l'image est déclarée « créée avec l'IA pour le site » dans
 *    automation/n8n/social-image-provenance.json (déclarations de la page
 *    /credits-photos/), le script génère le JPEG social versionné manquant
 *    (même transformation que scripts/build-social-assets.mjs, jamais
 *    d'écrasement d'un fichier existant), calcule les empreintes et ajoute
 *    l'entrée au registre dans le format exact des entrées existantes ;
 *  - sinon (photo sous licence tierce ou provenance non déclarée), il ne
 *    qualifie RIEN : le contenu est listé « à qualifier à la main ».
 *
 * Sans argument : rapport seul, aucune écriture. Avec --write : applique,
 * puis resynchronise la copie du registre embarquée dans le sélecteur n8n
 * via scripts/sync-social-rights-registry.mjs --write (aucun autre nœud du
 * workflow n'est touché). Idempotent : une entrée déjà au registre n'est
 * jamais régénérée ni modifiée.
 */
import { build } from 'esbuild';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile, writeFile, access, copyFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { socialPhotoTransform, inspectSocialDimensions } from './social-image-layout.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const write = process.argv.length === 3 && process.argv[2] === '--write';
if (process.argv.length > 3 || (process.argv.length === 3 && !write)) {
  throw new Error('usage: node scripts/qualify-social-content.mjs [--write]');
}
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const exists = async (p) => access(p).then(() => true, () => false);
const todayVersion = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `v${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
};
const DEFAULT_ASSET_VERSION = 'v20261126'; // doit suivre le défaut du sélecteur n8n
const INTERNAL_CREDIT = 'Illustration créée avec l’IA pour Cuisine du Cambodge. Recadrage social carré. Provenance : https://www.cuisine-du-cambodge.com/credits-photos/#illustrations-ia';

// Catalogue : même chargement que scripts/build-social-assets.mjs.
const bundled = await build({
  entryPoints: [path.join(root, 'src/data/socialCatalog.ts')],
  bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'error'
});
const encoded = Buffer.from(bundled.outputFiles[0].text).toString('base64');
const { getSocialCatalog } = await import(`data:text/javascript;base64,${encoded}`);
const items = getSocialCatalog(true);

const registryPath = path.join(root, 'automation/n8n/social-rights-registry.json');
const registry = JSON.parse(await readFile(registryPath, 'utf8'));
const provenance = JSON.parse(await readFile(path.join(root, 'automation/n8n/social-image-provenance.json'), 'utf8'));
if (registry.schemaVersion !== 1 || registry.product !== 'cuisine-du-cambodge') throw new Error('invalid_registry');
if (provenance.schemaVersion !== 1 || provenance.product !== 'cuisine-du-cambodge') throw new Error('invalid_provenance');

const assetsDir = path.join(root, 'public/social-assets');
const assetFiles = await readdir(assetsDir);
const report = { qualified: [], alreadyQualified: [], manual: [], errors: [] };
const newEntries = {};

for (const item of items) {
  const [kind, slug] = item.id.split(':');
  if (!item.originalImageUrl) { report.manual.push(`${item.id} — aucune image au catalogue`); continue; }
  const imagePath = new URL(item.originalImageUrl).pathname;
  const existing = registry.rights[item.id];
  if (existing) {
    const version = existing.assetVersion ?? DEFAULT_ASSET_VERSION;
    const versioned = path.join(assetsDir, `${kind}-${slug}-${version}.jpg`);
    if (!(await exists(versioned))) report.errors.push(`${item.id} — JPEG versionné absent : ${path.basename(versioned)}`);
    else report.alreadyQualified.push(item.id);
    continue;
  }
  const declared = provenance.images[imagePath];
  if (!declared || declared.generated !== true) {
    report.manual.push(`${item.id} — image ${imagePath} : provenance non déclarée IA (photo tierce ou non déclarée), qualification manuelle requise`);
    continue;
  }
  // JPEG non versionné : produit par le prebuild ; régénéré ici seulement s'il manque.
  const unversioned = path.join(assetsDir, `${kind}-${slug}.jpg`);
  let generatedNow = false;
  if (!(await exists(unversioned))) {
    if (write) {
      const input = path.join(root, 'public', imagePath.slice(1));
      await (await socialPhotoTransform(sharp(input), { sourceId: item.id }))
        .jpeg({ quality: 85, mozjpeg: true })
        .toFile(unversioned);
      generatedNow = true;
    }
  }
  // JPEG versionné : réutilise l'existant, sinon copie du non versionné du jour.
  const prior = assetFiles.filter((f) => new RegExp(`^${kind}-${slug}-v[0-9]{8}\\.jpg$`).test(f));
  let version; let versionedPath;
  if (prior.length === 1) {
    version = prior[0].slice(kind.length + slug.length + 2, -4);
    versionedPath = path.join(assetsDir, prior[0]);
  } else if (prior.length > 1) {
    report.errors.push(`${item.id} — plusieurs JPEG versionnés présents (${prior.join(', ')})`);
    continue;
  } else {
    version = todayVersion();
    versionedPath = path.join(assetsDir, `${kind}-${slug}-${version}.jpg`);
    if (write && (await exists(unversioned))) await copyFile(unversioned, versionedPath);
  }
  if (write) {
    const meta = await sharp(versionedPath).metadata();
    if (meta.format !== 'jpeg') throw new Error(`Invalid social JPEG: ${versionedPath}`);
    inspectSocialDimensions(meta, item.id);
    const jpegBytes = await readFile(versionedPath);
    const originalBytes = await readFile(path.join(root, 'public', imagePath.slice(1)));
    const entry = {
      path: imagePath,
      ...(version !== DEFAULT_ASSET_VERSION ? { assetVersion: version } : {}),
      sha256: sha256(jpegBytes),
      generated: true,
      author: 'Cuisine du Cambodge',
      license: 'Création éditoriale interne',
      original: item.originalImageUrl,
      adaptation: 'Recadrage social 1080 × 1080',
      credit: INTERNAL_CREDIT,
      originalSha256: sha256(originalBytes)
    };
    newEntries[item.id] = entry;
    report.qualified.push(`${item.id} — ${path.basename(versionedPath)}${generatedNow ? ' (JPEG régénéré)' : ''}`);
  } else {
    report.qualified.push(`${item.id} — à qualifier (dry-run, relancer avec --write)`);
  }
}

if (report.errors.length) {
  for (const line of report.errors) console.error('ERROR', line);
  process.exit(1);
}
if (write && Object.keys(newEntries).length) {
  Object.assign(registry.rights, newEntries);
  // Conserve l'ordre historique : entrées existantes d'abord, ajouts à la fin.
  await writeFile(registryPath, JSON.stringify(registry, null, 2) + '\n');
  const sync = spawnSync(process.execPath, [path.join(root, 'scripts/sync-social-rights-registry.mjs'), '--write'], { stdio: 'inherit' });
  if (sync.status !== 0) throw new Error('registry_sync_failed');
  const gitignore = await readFile(path.join(root, '.gitignore'), 'utf8');
  const version = todayVersion();
  if (!gitignore.includes(`!public/social-assets/*-${version}.jpg`)) {
    console.log(`ACTION REQUISE : ajouter à .gitignore la ligne « !public/social-assets/*-${version}.jpg » pour versionner les nouveaux JPEG.`);
  }
}
console.log(`SOCIAL_QUALIFY_${write ? 'WRITE' : 'DRY_RUN'}`);
console.log(`already qualified: ${report.alreadyQualified.length}`);
for (const line of report.qualified) console.log('QUALIFIED', line);
for (const line of report.manual) console.log('MANUAL', line);
console.log(`new entries: ${Object.keys(newEntries).length}; manual: ${report.manual.length}`);
