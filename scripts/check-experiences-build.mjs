import fs from 'node:fs';
import path from 'node:path';
import { workshopCutoverApproved, legacyWorkshopRedirects } from './workshop-cutover-seo.mjs';

/**
 * Checks the actual Astro build output, not merely source templates.
 * Since 2026-12-20 it also guards the withdrawal of the Expériences
 * section (routes absent), alongside the workshop and recipe checks.
 */
const root = path.join(process.cwd(), 'dist');
const fails = [];
function requirePage(route, label) {
  const file = path.join(root, ...route.split('/').filter(Boolean), 'index.html');
  if (!fs.existsSync(file)) {
    fails.push(label + ': built HTML missing at ' + path.relative(process.cwd(), file));
    return '';
  }
  const content = fs.readFileSync(file, 'utf8');
  if (!/<html\s+lang=["']fr["']/i.test(content)) fails.push(label + ': missing French document language');
  if (!/<title>[^<]+<\/title>/i.test(content)) fails.push(label + ': missing document title');
  return content;
}
// Removal (2026-12-20): the Expériences / Grand Dîner Khmer section was
// withdrawn (concept never launched). Its routes must stay absent from the
// build output; the workshop and public-recipe checks below are unchanged.
for (const route of ['/experiences/', '/experiences/grand-diner-khmer/', '/experiences/grand-diner-khmer/carnet-de-reception/']) {
  const file = path.join(root, ...route.split('/').filter(Boolean), 'index.html');
  if (fs.existsSync(file)) fails.push('Withdrawn experience route must be absent from build: ' + route);
}
const workshopSlugs = [
  'piler-aromates-au-mortier',
  'equilibrer-une-sauce',
  'saisir-viande-poele',
  'fraicheur-herbes-agrumes',
  'bouillon-leger-savoureux',
  'composer-repas-cambodgien'
];
const newWorkshopRoutes = [
  '/apprendre/pratique/kroeung-jaune/',
  '/apprendre/pratique/lok-lak-de-la-poele-a-l-assiette/',
  '/apprendre/pratique/samlor-machu-soupe-acidulee-guidee/',
  '/apprendre/pratique/num-banh-chok-sauce-et-herbes-fraiches/',
  '/apprendre/pratique/kuy-teav-bouillon-et-nouilles/',
  '/apprendre/pratique/bai-sach-chrouk-porc-riz-et-pickles/'
];
const released=workshopCutoverApproved();
const workshopRoutes=released?newWorkshopRoutes:workshopSlugs.map(s=>'/apprendre/'+s+'/');
for(const route of workshopRoutes)requirePage(route,'Workshop '+route);
if(released){
  for(const [oldSlug] of legacyWorkshopRedirects){
    const old=path.join(root,'apprendre',oldSlug,'index.html');
    if(fs.existsSync(old))fails.push('Retired workshop must be absent: '+oldSlug);
  }
}
const sitemap = path.join(root, 'sitemap.xml');
if (!fs.existsSync(sitemap)) fails.push('Sitemap was not generated');
else {
  const content = fs.readFileSync(sitemap, 'utf8');
  for(const route of workshopRoutes)if(!content.includes(route))fails.push('Sitemap omits '+route);
  if(released)for(const slug of workshopSlugs)if(content.includes('/apprendre/'+slug+'/'))fails.push('Old workshop still indexed: '+slug);
  if (content.includes('/experiences/')) fails.push('Unlaunched experiences must stay out of sitemap');
}
const amok = requirePage('/recettes/amok-trey/', 'Public Amok safety');
const prahok = requirePage('/recettes/prahok-ktis/', 'Public Prahok safety');
if (amok && !amok.includes('Ne goûtez plus la préparation')) fails.push('Amok raw-egg/fish warning from PR #25 not included');
if (prahok && !prahok.includes('Goûtez uniquement lorsque le porc')) fails.push('Prahok complete-cooking requirement from PR #25 not included');
if (fails.length) {
  console.error('Built experiences smoke FAILED:\n' + fails.map((fail) => '- ' + fail).join('\n'));
  process.exitCode = 1;
} else {
  console.log('Built experiences smoke: PASS (experiences routes absent, 6 '+(released?'released':'legacy')+' workshops, 2 safe public recipes, sitemap)');
}
