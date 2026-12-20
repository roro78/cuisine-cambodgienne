import fs from 'node:fs';
import path from 'node:path';

/**
 * Removal contract (2026-12-20): the "Expériences / Grand Dîner Khmer"
 * prelaunch section was withdrawn by decision of the site owner because the
 * concept was never launched. This contract replaces the former prelaunch
 * contract: it guards the removal itself, and keeps the unrelated controls
 * the old contract also carried (workshop catalogue, public recipe food
 * safety, OVH release runbook).
 */
const root = process.cwd();
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const failures = [];

function requireCondition(condition, explanation) {
  if (!condition) failures.push(explanation);
}

// The three pages must stay removed.
for (const page of [
  'src/pages/experiences/index.astro',
  'src/pages/experiences/grand-diner-khmer.astro',
  'src/pages/experiences/grand-diner-khmer/carnet-de-reception.astro'
]) {
  requireCondition(!fs.existsSync(path.join(root, page)), `Withdrawn experience page must stay removed: ${page}`);
}

// No public page may link to the withdrawn routes.
function walk(dir) {
  const entries = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) entries.push(...walk(full));
    else if (/\.(astro|ts|mjs)$/.test(entry.name)) entries.push(full);
  }
  return entries;
}
for (const file of walk(path.join(root, 'src/pages'))) {
  const text = fs.readFileSync(file, 'utf8');
  requireCondition(!text.includes('/experiences/'), `Public page must not link to withdrawn experiences: ${path.relative(root, file)}`);
}

// The withdrawn routes must stay out of the XML sitemap.
const sitemap = read('src/pages/sitemap.xml.ts');
requireCondition(!sitemap.includes("'/experiences/'"), 'Withdrawn experiences must not appear in XML sitemap');
requireCondition(!sitemap.includes('carnet-de-reception'), 'Withdrawn reception notebook must stay out of sitemap');

// Existing workshop catalogue must remain present.
const workshops = read('src/data/workshops.ts');
requireCondition((workshops.match(/slug:/g) || []).length >= 6, 'Existing workshop catalog must remain present');

// Public recipe food-safety wording (PR #25) must survive.
const publicRecipeCatalogue = read('src/data/recipes.ts');
const releaseProtocol = read('docs/protocole-validation-grand-diner.md');
const experiencesPlan = read('docs/plan-commerce-experiences.md');
requireCondition(
  releaseProtocol.includes('PR #25') &&
  experiencesPlan.includes('PR #25') &&
  publicRecipeCatalogue.includes('Ne goûtez plus la préparation après l’ajout des œufs crus') &&
  publicRecipeCatalogue.includes('Goûtez uniquement lorsque le porc et toute la préparation sont complètement cuits'),
  'Food safety documentation must match the merged, published public Amok and Prahok recipes'
);
requireCondition(
  !releaseProtocol.includes('La consigne source actuelle demande une correction éditoriale') &&
  !experiencesPlan.includes('La fiche recette publique mérite une **correction éditoriale dédiée') &&
  !experiencesPlan.includes('Créer un correctif ciblé de la recette gratuite') &&
  releaseProtocol.includes('six pages sont accessibles'),
  'Release documents must not reintroduce obsolete PR #25 or workshop deployment blockers'
);

// OVH release runbook must keep documenting the manual SHA-pinned release.
const ovhRunbook = read('docs/runbook-ovh-ateliers-release.md');
const deployWorkflow = read('.github/workflows/deploy-ovh.yml');
requireCondition(
  ovhRunbook.includes('e59c104d4f356cf7f0077402430548fa4cd191f7') &&
  ovhRunbook.includes('**six** fiches d\'ateliers') &&
  ovhRunbook.includes('PR #25') &&
  ovhRunbook.includes('PR #42') &&
  ovhRunbook.includes('PR #44') &&
  ovhRunbook.includes('workflow_dispatch') &&
  ovhRunbook.includes('expected_source_sha') &&
  ovhRunbook.includes('gh workflow run deploy-ovh.yml') &&
  !ovhRunbook.includes("s'exécute **sur un push vers \`main\`**") &&
  !ovhRunbook.includes('Ce merge déclenchera le workflow') &&
  deployWorkflow.includes('workflow_dispatch:') &&
  deployWorkflow.includes('expected_source_sha:') &&
  !/on:\s*\n\s*push:/.test(deployWorkflow),
  'OVH runbook must document manual SHA-pinned release, historic lot A, and unpublished #44'
);

if (failures.length) {
  console.error('Experience removal contract failed:\n' + failures.map((failure) => '- ' + failure).join('\n'));
  process.exitCode = 1;
} else {
  console.log('Experience removal contract: PASS');
}
