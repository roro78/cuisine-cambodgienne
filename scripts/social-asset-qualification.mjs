/** Plan/commit immutable, rights-checked social media revisions. No runtime calls. */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const DEFAULT_ASSET_VERSION = 'v20261126';
export const VERSION_PATTERN = /^v[0-9]{8}(?:-[a-f0-9]{12})?$/;
const ORIGIN = 'https://www.cuisine-du-cambodge.com';
const IMAGE_PATH = /^\/images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:webp|jpg|jpeg|png)$/i;
const SOURCE_ID = /^(recette|ingredient|culture|atelier|technique):[a-z0-9-]+$/;
const safePath = p => { if (!IMAGE_PATH.test(p ?? '')) throw Error('invalid_image_path'); return p; };
const readOptional = p => readFile(p).catch(e => { if (e.code === 'ENOENT') return null; throw e; });

/** A distinct selected image or a changed source digest supersedes the active registry
 * entry, never the older risk-reviewed JPEG. Existing intentional catalogPath aliases
 * are respected (e.g. documentary credits). Unknown changed provenance fails closed.
 */
export async function planSocialQualification({items, registry, provenance, assetsDir, publicDir, date, render, validate}) {
  if (!/^\d{8}$/.test(date)) throw Error('invalid_qualification_date');
  const report = { qualified: [], alreadyQualified: [], manual: [], errors: [], changes: [] };
  for (const item of items) {
    try {
      if (!SOURCE_ID.test(item.id)) throw Error('invalid_source_id');
      const existing = registry.rights[item.id];
      if (!item.originalImageUrl) { report.manual.push(`${item.id} — aucune image au catalogue`); continue; }
      const u = new URL(item.originalImageUrl);
      if (u.origin !== ORIGIN || u.search || u.hash) throw Error('invalid_image_origin');
      const imagePath = safePath(u.pathname);
      const layout = item.imageLayout ?? 'square';
      if (!['square','portrait'].includes(layout)) throw Error('invalid_image_layout');
      const isRecipeCard = item.id.startsWith('recette:') && layout === 'portrait' &&
        item.imageTemplate === 'fiche-recette-v1' && /^[a-f0-9]{64}$/.test(item.recipeCardFingerprint ?? '') &&
        /^\/images\/social\/recettes\//.test(imagePath);
      if (item.id.startsWith('recette:') && layout === 'portrait' && !isRecipeCard) {
        report.manual.push(`${item.id} — fiche recette non validée ou ingrédients modifiés`); continue;
      }
      const stem = item.id.replace(':','-');
      const existingVersion = existing?.assetVersion ?? DEFAULT_ASSET_VERSION;
      if (existing) {
        if (!VERSION_PATTERN.test(existingVersion)) throw Error('invalid_previous_version');
        const priorBytes = await readFile(path.join(assetsDir, `${stem}-${existingVersion}.jpg`));
        if (digest(priorBytes) !== existing.sha256) throw Error('registered_jpeg_digest_mismatch');
      }
      // A deliberately approved alternate source remains active while the documented
      // catalog path is unchanged. An explicit new socialImage changes that path.
      const activePath = existing?.catalogPath === imagePath ? safePath(existing.path) : imagePath;
      const originalBytes = await readFile(path.join(publicDir, activePath.slice(1)));
      const originalSha256 = digest(originalBytes);
      const unchanged = existing && (existing.catalogPath ?? existing.path) === imagePath &&
        existing.path === activePath && existing.originalSha256 === originalSha256 &&
        (existing.assetLayout ?? 'square') === layout &&
        (!isRecipeCard || (existing.assetTemplate === item.imageTemplate && existing.recipeCardFingerprint === item.recipeCardFingerprint));
      if (unchanged) { report.alreadyQualified.push(item.id); continue; }
      if (provenance.images[activePath]?.generated !== true) {
        const message = `${item.id} — ${activePath}: provenance IA non déclarée; qualification manuelle requise`;
        if (existing) report.errors.push(message); else report.manual.push(message);
        continue;
      }
      // Always render from the selected original bytes, NOT a potentially stale
      // unversioned JPEG or an arbitrary older revision in the directory.
      const bytes = await render(originalBytes, { sourceId:item.id, layout });
      await validate(bytes, item.id, layout);
      const sha256 = digest(bytes);
      const version = `v${date}-${sha256.slice(0,12)}`;
      const file = path.join(assetsDir, `${stem}-${version}.jpg`);
      const prior = await readOptional(file);
      if (prior && digest(prior) !== sha256) throw Error('immutable_asset_collision');
      const adaptation = layout === 'portrait' ? 'Visuel éditorial portrait 1080 × 1350' : 'Recadrage social 1080 × 1080';
      const entry = {
        path: activePath,
        ...(activePath !== imagePath ? { catalogPath: imagePath } : {}),
        assetVersion: version,
        ...(layout !== 'square' ? { assetLayout: layout } : {}),
        ...(isRecipeCard ? { assetTemplate: item.imageTemplate, recipeCardFingerprint: item.recipeCardFingerprint } : {}),
        sha256, generated: true, author:'Cuisine du Cambodge', license:'Création éditoriale interne',
        original: ORIGIN + activePath, adaptation,
        credit:`Illustration créée avec l’IA pour Cuisine du Cambodge. ${adaptation}. Provenance : ${ORIGIN}/credits-photos/#illustrations-ia`,
        originalSha256
      };
      report.changes.push({ id:item.id, file, bytes, entry, previousVersion:existing ? existingVersion : null });
      report.qualified.push(`${item.id} — ${path.basename(file)}${existing ? ' (nouvelle version)' : ' (nouvelle source)'}`);
    } catch (e) { report.errors.push(`${item.id} — ${e.message}`); }
  }
  return report;
}

/** Write only content-addressed new files, never replacing an existing version. */
export async function writeQualifiedAssets(report) {
  if (report.errors.length) throw Error('qualification_blocked');
  for (const {file,bytes,entry} of report.changes) {
    try { await writeFile(file, bytes, {flag:'wx'}); }
    catch (e) {
      if (e.code !== 'EEXIST' || digest(await readFile(file)) !== entry.sha256) throw e;
    }
  }
  return Object.fromEntries(report.changes.map(c => [c.id,c.entry]));
}
