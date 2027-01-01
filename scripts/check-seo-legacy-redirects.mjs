import { expectedWorkshopHtaccess, workshopCutoverApproved, legacyWorkshopRedirects, workshopRedirectRule } from './workshop-cutover-seo.mjs';
import { legacyRedirects, legacyRedirectRule, expectedLegacyHtaccess } from './legacy-redirects-seo.mjs';
// SEO contract: one-hop historical links + canonical HTTPS/www + compiled OVH output.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const apache = read('public/.htaccess');
const lines = apache.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
const hostGuard = 'RewriteCond %{HTTP_HOST} ^(www[.])?cuisine-du-cambodge[.]com$ [NC]';
const expected = [
  'RewriteRule ^recettes-cambodgiennes/?$ https://www.cuisine-du-cambodge.com/recettes/ [R=301,L,NE]',
  'RewriteRule ^le-riz-symbole-de-vie-au-cambodge/?$ https://www.cuisine-du-cambodge.com/culture/le-riz-symbole-de-vie-au-cambodge/ [R=301,L,NE]',
  'RewriteRule ^recettes/recettes_khmeres_poulet_curry[.]php$ https://www.cuisine-du-cambodge.com/recettes/curry-poulet-khmer/ [R=301,L,NE]',
  'RewriteRule ^nom-krob-totim-dessert-cambodgien-tapioca/?$ https://www.cuisine-du-cambodge.com/recettes/nom-krob-totim/ [R=301,L,NE]',
  'RewriteRule ^recette-cambodgienne-samla-mchou-yuan/?$ https://www.cuisine-du-cambodge.com/recettes/samla-mchou-yuon/ [R=301,L,NE]',
  'RewriteRule ^recette/nataing/?$ https://www.cuisine-du-cambodge.com/recettes/nataing/ [R=301,L,NE]',
  'RewriteRule ^apprendre/video/crevettes-poivre-vert-kampot(?:/index[.]html|/)?$ https://www.cuisine-du-cambodge.com/recettes/crevettes-ciboulette-poivre-vert/ [R=301,L,NE]'
];
assert.ok(lines.includes('RewriteEngine On'), 'Apache mod_rewrite must be enabled');
assert.ok(!lines.some((line) => line.startsWith('RedirectMatch ') || line.startsWith('Redirect 301 ')),
  'Mixed mod_alias redirects could create additional hops for legacy URLs');
for (const rule of expected) {
  const at = lines.indexOf(rule);
  assert.ok(at > 0, `Missing exact historical 301: ${rule}`);
  assert.equal(lines[at - 1], hostGuard, `Missing same-domain guard before ${rule}`);
}
assert.ok(!/les-marches-cambodgiens/.test(apache),
  'Do not invent an editorially unrelated redirect for the unresolved market citation');

const canonical = [
  'RewriteCond %{HTTP_HOST} ^cuisine-du-cambodge[.]com$ [NC]',
  'RewriteRule ^(.*)$ https://www.cuisine-du-cambodge.com/$1 [R=301,L,NE]',
  'RewriteCond %{HTTP_HOST} ^www[.]cuisine-du-cambodge[.]com$ [NC]',
  'RewriteCond %{HTTPS} !=on',
  'RewriteRule ^(.*)$ https://www.cuisine-du-cambodge.com/$1 [R=301,L,NE]'
];
const afterLegacy = lines.slice(lines.indexOf(expected.at(-1)) + 1);
let last = -1;
for (const token of canonical) {
  const idx = afterLegacy.indexOf(token, last + 1);
  assert.ok(idx > last, `Canonical redirection missing or out of order: ${token}`);
  last = idx;
}
assert.equal(lines.filter((line) => line.startsWith('RewriteRule ')).length, expected.length + 2,
  'Unexpected number of historical and canonical rules');

const culture = read('src/data/culture.ts');
assert.ok(culture.includes("slug: 'le-riz-symbole-de-vie-au-cambodge'"), 'Cultural target missing');
assert.ok(existsSync('src/pages/recettes/index.astro'), 'Recipe index missing');
const sharedRecipes = read('src/data/recipes.ts');
const sitemapSource = read('src/pages/sitemap.xml.ts');
const index = read('src/pages/recettes/index.astro');
const template = read('src/pages/recettes/[slug].astro');
assert.ok(template.includes('recipeSchema') && template.includes('schema.org'), 'Recipe schema missing');
for (const slug of ['curry-poulet-khmer', 'nom-krob-totim', 'samla-mchou-yuon']) {
  assert.ok(sharedRecipes.includes(`slug: '${slug}'`), `Historical recipe missing from the shared model: ${slug}`);
}
assert.ok(sitemapSource.includes('recipes.map'), 'Sitemap missing shared recipes');
assert.ok(index.includes('recipes.map'), 'Catalog missing shared recipe cards');
assert.ok(sharedRecipes.includes("slug: 'nataing'"), 'Nataing missing from the shared recipe model');

// Legacy redirects (audit 2027-01-01): generated into the compiled file only.
// The short source must stay free of them, and every rule must be compiled.
for (const [from, to] of legacyRedirects) {
  assert.ok(!apache.includes(legacyRedirectRule(from, to)),
    `Legacy redirect must not live in the source .htaccess: ${from}`);
}
assert.equal(new Set(legacyRedirects.map(([from]) => from)).size, legacyRedirects.length,
  'Duplicate legacy redirect source');

if (existsSync('dist/')) {
  assert.ok(existsSync('dist/.htaccess'), 'Compiled Apache redirect file missing');
  assert.equal(read('dist/.htaccess'), expectedLegacyHtaccess(expectedWorkshopHtaccess(apache)), 'Compiled .htaccess differs from gated source');
  for (const [from, to] of legacyRedirects) {
    assert.ok(read('dist/.htaccess').includes(legacyRedirectRule(from, to)), 'Missing legacy 301 in compiled .htaccess: ' + from);
    assert.ok(existsSync('dist' + to + 'index.html'), 'Legacy redirect target missing after build: ' + to);
    assert.ok(!existsSync('dist/' + from + '/index.html'), 'Legacy redirect source is a live page: ' + from);
    if (/\.[a-z0-9]+$/i.test(from))
      assert.ok(!existsSync('dist/' + from), 'Legacy redirect source is a live file: ' + from);
  }
  if(workshopCutoverApproved()){
    for(const [from,to] of legacyWorkshopRedirects)
      assert.ok(read('dist/.htaccess').includes(workshopRedirectRule(from,to)),'Missing workshop 301 '+from);
  } else {
    for(const [from,to] of legacyWorkshopRedirects) assert.ok(!read('dist/.htaccess').includes(workshopRedirectRule(from,to)),'Early historical redirect '+from);
  }
  for (const file of [
    'dist/recettes/curry-poulet-khmer/index.html',
    'dist/recettes/nom-krob-totim/index.html',
    'dist/recettes/samla-mchou-yuon/index.html',
    'dist/recettes/nataing/index.html',
    'dist/culture/le-riz-symbole-de-vie-au-cambodge/index.html'
  ]) assert.ok(existsSync(file), `Missing destination after build: ${file}`);
  const sitemap = read('dist/sitemap.xml');
  assert.ok(!sitemap.includes('/apprendre/video/crevettes-poivre-vert-kampot/'),'Retired watch URL must not be indexed');
  assert.ok(sitemap.includes('/recettes/crevettes-ciboulette-poivre-vert/'),'Canonical video recipe must remain indexed');
  assert.ok(sitemap.includes('/recettes/nataing/'), 'Sitemap missing Nataing');
  for (const slug of ['curry-poulet-khmer', 'nom-krob-totim', 'samla-mchou-yuon'])
    assert.ok(sitemap.includes(`/recettes/${slug}/`), `Sitemap missing: ${slug}`);
}
console.log('PASS: historical redirects, canonical host and protocol, integrated historical recipes and build outputs');
