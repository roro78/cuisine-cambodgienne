import fs from 'node:fs';

const header = fs.readFileSync('src/components/SiteHeader.astro','utf8');
const navigation = fs.readFileSync('src/scripts/navigation.ts','utf8');
const globalStyles = fs.readFileSync('src/styles/global.css','utf8');
const learn = fs.readFileSync('src/pages/apprendre/index.astro','utf8');
const workshopDetail = fs.readFileSync('src/pages/apprendre/[slug].astro','utf8');
const workshopData = fs.readFileSync('src/data/workshops.ts','utf8');
const culture = fs.readFileSync('src/pages/culture/index.astro','utf8');
const about = fs.readFileSync('src/pages/a-propos.astro','utf8');
const glossary = fs.readFileSync('src/pages/glossaire/index.astro','utf8');
const glossaryStyles = fs.readFileSync('src/styles/v16-editorial.css','utf8');
const recipeListing = fs.readFileSync('src/pages/recettes/index.astro','utf8');
const recipeFilters = fs.readFileSync('src/scripts/recipeFilters.ts','utf8');
const layout = fs.readFileSync('src/layouts/BaseLayout.astro','utf8');
const recipes = fs.readFileSync('src/pages/recettes/[slug].astro','utf8');
const home = fs.readFileSync('src/pages/index.astro','utf8');
const cultureData = fs.readFileSync('src/data/culture.ts','utf8');
const recipeData = fs.readFileSync('src/data/recipes.ts','utf8');
const ingredientData = fs.readFileSync('src/data/ingredients.ts','utf8');
const glossaryData = fs.readFileSync('src/data/glossary.ts','utf8');

const failures = [];

const requiredNav = ['Recettes','Glossaire','Ateliers','Carnets','À propos'];
requiredNav.forEach((label) => {
  if (!header.includes(`>${label}<`)) failures.push(`Header navigation missing: ${label}`);
});
if (header.includes('>Ingrédients<') || header.includes('>Apprendre<') || header.includes('>Culture<')) {
  failures.push('Header must use V16 editorial labels instead of Ingredients/Apprendre/Culture');
}
if (!header.includes('href="/glossaire/"') || !header.includes('href="/apprendre/"') || !header.includes('href="/culture/"')) {
  failures.push('V16 navigation routes are incomplete');
}

if (!learn.includes('Les ateliers') || !learn.includes('Les gestes qui donnent du goût.')) {
  failures.push('Learning page must remain workshop-led, not recipe-led');
}
const workshopCount = (workshopData.match(/\bn: '\d{2}'/g) ?? []).length;
if (workshopCount !== 6) {
  failures.push(`Workshop data must expose exactly 6 workshops, found ${workshopCount}`);
}
if (!learn.includes('href={`/apprendre/${workshop.slug}/`}') || !learn.includes('Commencer l’atelier')) {
  failures.push('Workshop cards must route to dedicated workshop detail pages');
}
if (!workshopDetail.includes("'@type': 'HowTo'") || !workshopDetail.includes('Vous avez réussi si…') || !workshopDetail.includes('Passer à la pratique')) {
  failures.push('Workshop detail must keep HowTo semantics, success cues and recipe practice links');
}
if (!recipes.includes('getWorkshopsForRecipe') || !recipes.includes('recipe-workshops')) {
  failures.push('Recipe detail must link back to relevant workshops');
}

if (!culture.includes('Carnets du Cambodge') || !culture.includes('Des marchés animés aux repas partagés.')) {
  failures.push('Culture page must keep the Carnets editorial identity');
}

const aboutRequired = [
  'À propos de Cuisine du Cambodge',
  'Cuisine du Cambodge est un site en français entièrement consacré à la cuisine cambodgienne.',
  'Il a été créé parce que cette cuisine est très peu présente sur le web francophone, alors qu’elle a ses plats, ses ingrédients et ses techniques bien à elle.',
  'Le site propose des recettes cambodgiennes détaillées, un glossaire des ingrédients, des ateliers pour apprendre les gestes, et des carnets sur la culture culinaire du pays.',
  'Les recettes sont adaptées aux produits que l’on trouve en France. Quand un ingrédient est difficile à trouver, un remplacement est proposé et expliqué.',
  'Par où commencer ?',
  'Voir les crédits photo →'
];
aboutRequired.forEach((text) => {
  if (!about.includes(text)) failures.push('About page missing validated text: ' + text);
});
const aboutRemoved = ['Le point de départ', 'Les trois piliers du projet', 'Notre façon de faire', 'Ce qui nous tient à cœur', 'Le Cambodge se transmet aussi à table.'];
aboutRemoved.forEach((text) => {
  if (about.includes(text)) failures.push('About page must not reintroduce removed editorial block: ' + text);
});


if (culture.includes('cultureArticles[3]') || !culture.includes("article.slug === featuredSlug") ||
    !culture.includes("article.slug !== featuredSlug") || !culture.includes("const featuredSlug = 'kep-marche-crabe-poivre'")) {
  failures.push('Culture featured carnet must be selected by stable slug and excluded from the card grid');
}
if (culture.includes("time:'05:30'") || culture.includes("time:'08:30'") ||
    !culture.includes('moment.moment') || !culture.includes('Quatre regards sur les lieux et la mémoire.')) {
  failures.push('Culture editorial perspectives must remain timeless and avoid invented daily clock times');
}
const culturalStoryLinks = [
  '/culture/le-riz-symbole-de-vie-au-cambodge/',
  '/culture/comprendre-le-kroeung/',
  '/culture/kep-marche-crabe-poivre/'
];
culturalStoryLinks.forEach((href) => {
  if (!culture.includes(href)) failures.push('Missing cultural story path: ' + href);
});
if (culture.includes('/apprendre/') || culture.includes('/recettes/') ||
    culture.includes('culinaryPath') || !culture.includes('heritagePath')) {
  failures.push('Culture homepage must tell cultural stories, not funnel to workshops or recipes');
}
if (!cultureData.includes("slug: 'comprendre-le-kroeung'") ||
    !cultureData.includes("slug: 'le-riz-symbole-de-vie-au-cambodge'") ||
    !cultureData.includes("slug: 'kep-marche-crabe-poivre'")) {
  failures.push('Culture story path must reference existing carnet slugs');
}
if (!fs.existsSync('src/pages/credits-photos.astro')) {
  failures.push('About photo credits CTA must point to a real page');
}
if (!culture.includes('aria-label="Parcours à travers les Carnets du Cambodge"') ||
    !glossaryStyles.includes('.v16-journal-path-grid a:focus-visible') ||
    !glossaryStyles.includes('.v16-journal-path-grid{grid-template-columns:1fr}')) {
  failures.push('Culture history path must remain keyboard-accessible and responsive');
}
if (!about.includes('class="v16-about-transparency"') ||
    !about.includes('href="/credits-photos/"') ||
    !about.includes('href="/culture/"') ||
    !glossaryStyles.includes('.v16-about-transparency a:focus-visible')) {
  failures.push('About must provide accessible sources and photo credits links');
}

if (!glossary.includes('data-glossary-search') || !glossary.includes('data-glossary-family') || !glossary.includes('data-glossary-card')) {
  failures.push('Glossary must keep search, family filters and filterable entries');
}
if (!glossaryStyles.includes('.v16-glossary-card[hidden]{display:none}')) {
  failures.push('Glossary filters must actually hide cards despite the author-level display:grid style');
}
if (!glossary.includes("visible === 0 ? 'Aucun terme trouvé'")) {
  failures.push('Glossary must announce an empty search result correctly');
}
if (recipeListing.includes("import { initRecipeFilters }") ||
    !layout.includes("import('../scripts/recipeFilters')")) {
  failures.push('Recipe filters should be initialized exactly once by the global layout');
}
if (!recipeFilters.includes("visible === 0 ? 'Aucune recette trouvée'")) {
  failures.push('Recipe filters must announce empty filter results correctly');
}

if (!recipes.includes('recipe-v15 recipe-v16') || !recipes.includes('La recette, étape par étape.')) {
  failures.push('Recipe detail must keep the V16 culinary editorial layer');
}

if (about.includes('Et si le goût ou la texture seront différents') || !about.includes('un remplacement est proposé et expliqué')) {
  failures.push('About ingredient substitutions must use natural, accurate French');
}
if (recipes.includes('Prenez votre temps, goûtez et ajustez.') ||
    !recipes.includes('Ne goûtez jamais une préparation contenant de la viande, du poisson ou des œufs crus.')) {
  failures.push('Guided recipe headings cannot invite tasting raw ingredients');
}

const toneCorpus = [home, learn, workshopDetail, workshopData, culture, about, glossary, recipes, cultureData, recipeData, ingredientData, glossaryData].join('\n');
const forbiddenArtificialCopy = [
  'Le Cambodge se mange tôt.',
  'Le produit donne le ton.',
  'On ne cuisine pas un plat seul.',
  'le prahok travaille en arrière-plan',
  'construire l’acidité',
  'terrain d’apprentissage',
  'comprendre cette architecture',
  'Une version praticable, pas une version universelle.',
  'Ce que le site ne veut pas devenir.',
  'Cuire, goûter, ajuster.'
];
forbiddenArtificialCopy.forEach((phrase) => {
  if (toneCorpus.toLowerCase().includes(phrase.toLowerCase())) {
    failures.push(`Artificial editorial phrasing reintroduced: ${phrase}`);
  }
});

if (!culture.includes("href:'/culture/construire-repas-cambodgien/', cta:'Lire le carnet →'")) {
  failures.push('The everyday-life card must link to its cultural carnet, not a recipe');
}
if (culture.includes("title:'Au petit matin, les gargotes sont déjà ouvertes'")) {
  failures.push('Old recipe-oriented morning card must not return to the culture homepage');
}
if (!culture.includes('<strong>{moment.cta}</strong>')) failures.push('Editorial cards must accurately label linked cultural destination');

if (!navigation.includes("const desktopQuery = window.matchMedia('(min-width: 901px)')") ||
    !navigation.includes("desktopQuery.addEventListener('change', onViewportChange)") ||
    !navigation.includes("desktopQuery.removeEventListener('change', onViewportChange)")) {
  failures.push('Open mobile drawer must close and unlock scrolling when viewport becomes desktop');
}
if (!navigation.includes("event.key === 'Tab'") ||
    !navigation.includes("event.shiftKey && document.activeElement === first") ||
    !navigation.includes("focusables[0] ?? dialog") ||
    !navigation.includes("dialog?.contains(document.activeElement)")) {
  failures.push('Mobile modal must focus inside the dialog and contain keyboard navigation');
}
if (!header.includes('role="dialog" aria-modal="true" aria-labelledby="mobile-menu-title"') ||
    !header.includes('aria-label="Menu de navigation"')) {
  failures.push('Mobile drawer must declare the dialog role and consistent accessible name');
}
if (!navigation.includes('el.inert = open ? true') ||
    !navigation.includes('restoreBackground()') ||
    !navigation.includes("document.addEventListener('pointerdown', onOutsidePointer)") ||
    !navigation.includes("document.removeEventListener('pointerdown', onOutsidePointer)")) {
  failures.push('Mobile modal must isolate background and support backdrop dismissal with cleanup');
}
if (!globalStyles.includes('.mobile-menu summary:focus-visible') ||
    !globalStyles.includes('.mobile-menu-panel nav a:focus-visible')) {
  failures.push('Mobile navigation must display visible focus indicators');
}

if (!navigation.includes('if (closedForDesktop) brandLink?.focus()') ||
    !navigation.includes('(desktopQuery.matches ? brandLink : summary)?.focus()')) {
  failures.push('Closing mobile drawer on desktop resize must return focus to visible desktop navigation');
}

if (!header.includes('class="mobile-menu-close" type="button" aria-label="Fermer le menu"') ||
    !navigation.includes("const focusables = [closeButton, ...links]") ||
    !navigation.includes("closeButton?.addEventListener('click', closeMenu)") ||
    !navigation.includes("closeButton?.removeEventListener('click', closeMenu)")) {
  failures.push('Modal mobile drawer must have an accessible in-dialog close button in the focus cycle');
}
if (!header.includes('aria-label="Fermer le menu"><span aria-hidden="true">×</span></button>') ||
    header.includes('>Fermer <span') ||
    !globalStyles.includes('.mobile-menu-panel{\n  inset:0;z-index:90;') ||
    !navigation.includes("dialog.style.opacity = '0'")) {
  failures.push('Mobile menu must be fullscreen above the header from the first frame, with a single cross close button');
}
if (!globalStyles.includes('.mobile-menu summary:focus-visible{outline:3px solid #49351f') ||
    !globalStyles.includes('.site-nav[data-site-header].is-overlay-top .mobile-menu summary:focus-visible') ||
    !globalStyles.includes('.mobile-menu-close:focus-visible')) {
  failures.push('Mobile light-header summary focus ring must contrast; dark drawer controls need visible focus');
}

if (!/\.mobile-menu-panel nav a\{\s*color:#f7f2e8;/.test(globalStyles)) {
  failures.push('Mobile menu links must use explicit light text, overriding the old dark inherited navigation color');
}
if (!globalStyles.includes('color:rgba(247,242,232,.8);')) {
  failures.push('Mobile menu secondary labels must maintain readable contrast on the dark panel');
}
if (/\.mobile-menu\[open\] \.mobile-menu-panel nav a:nth-child\(/.test(globalStyles)) {
  failures.push('Mobile menu items must no longer appear in delayed, staggered animations');
}
if (!navigation.includes('dialog.animate(') || !navigation.includes("willChange = 'opacity'") ||
    navigation.includes('translate3d') ||
    !globalStyles.includes('transform:none;\n}\n.mobile-menu[open] .mobile-menu-panel{transform:none}') ||
    /\.mobile-menu[^{]*\{[^}]*backdrop-filter/.test(globalStyles)) {
  failures.push('Mobile menu must fade via WAAPI opacity only (no vertical displacement), without backdrop blur repaint');
}
// Cause racine dépassement haut : le backdrop-filter du header en
// fait le bloc conteneur du panneau fixed. Les classes menu-open
// doivent être posées AVANT menu.open, flou supprimé sans transition.
if (!(navigation.indexOf("classList.add('menu-open')") > -1 &&
      navigation.indexOf("classList.add('menu-open')") < navigation.indexOf('menu.open = true')) ||
    !globalStyles.includes('html.menu-open .site-nav[data-site-header]{\n  transition:none;\n  backdrop-filter:none;') ||
    !globalStyles.includes('.mobile-menu-panel{height:100svh;max-height:100svh}') ||
    /transition:[^;]*backdrop-filter/.test(globalStyles.slice(globalStyles.lastIndexOf('cause racine du dépassement')))) {
  failures.push('Mobile menu: menu-open classes must precede opening, header blur removed instantly, panel height locked to 100svh');
}
if (globalStyles.includes('backdrop-filter:blur(2px);')) {
  failures.push('Mobile drawer backdrop must not incur expensive blur repaint during opening');
}

if (failures.length) {
  console.error('Editorial contract failed:');
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('Editorial contract OK — V16 navigation and page identities');
