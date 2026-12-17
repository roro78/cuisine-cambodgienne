import assert from 'node:assert/strict';
import fs from 'node:fs';

const home = fs.readFileSync('src/pages/index.astro', 'utf8');
// The historical V16/V17 contracts remain runnable in full on legacy branches.
// The « Du marché à la tablée » homepage promotes a different architecture,
// so validate its actual scroll/keyboard guarantees instead of requiring
// removed V17 elements.
if (home.includes('V17HomeExperience')) {
  const experience = fs.readFileSync('src/components/V17HomeExperience.astro', 'utf8');
  const script = fs.readFileSync('src/scripts/v17AccueilMotion.ts', 'utf8');
  const css = fs.readFileSync('src/styles/v17-accueil-rebuild.css', 'utf8');
  assert.match(home, /<V17HomeExperience\s*\/>/);
  assert.match(experience, /data-v17r-preview/);
  assert.match(experience, /<SiteHeader\s*\/>/);
  assert.match(experience, /<SiteFooter\s*\/>/);
  assert.equal((experience.match(/<section class="v17r-/g) || []).length, 7,
    'V17 should render seven separate animated editorial scenes');
  assert.match(script, /gsap\.matchMedia\(\)/);
  assert.match(script, /prefers-reduced-motion: no-preference/);
  assert.match(script, /\(min-width: 761px\)/);
  assert.match(script, /scrub: \.75/);
  assert.doesNotMatch(script, /pin:\s*true|ScrollSmoother|window\.scrollTo/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.match(experience, /href="\/recettes\//);
  assert.match(experience, /href="\/apprendre\//);
  console.log('Motion contract OK — V17 native immersive scroll and reduced-motion');
} else if (home.includes('MarcheTableeHomeExperience')) {
  const experience = fs.readFileSync('src/components/MarcheTableeHomeExperience.astro', 'utf8');
  const script = fs.readFileSync('src/scripts/marcheTableeMotion.ts', 'utf8');
  const css = fs.readFileSync('src/styles/marche-tablee-home.css', 'utf8');
  assert.match(home, /<MarcheTableeHomeExperience\s*\/>/);
  assert.match(experience, /data-mt-home/);
  assert.match(experience, /<SiteHeader\s*\/>/);
  assert.match(experience, /<SiteFooter\s*\/>/);
  assert.equal((experience.match(/<section class="mt-act /g) || []).length, 6,
    'Marche-Tablee should render six full-screen acts');
  assert.equal((experience.match(/data-mt-seq/g) || []).length, 6,
    'Six canvas frame sequences: hero, board, mortar, counter, desserts, Angkor');
  // One market scene only: no market relay in the hero or overlapping stage.
  assert.doesNotMatch(experience, /mt-act mt-market|data-mt-handoff|accueil-marche-khmer/);
  assert.doesNotMatch(script, /data-mt-handoff|act\.handoff|is-entered/);
  assert.equal((experience.match(/class="mt-act mt-palette"/g) || []).length, 1);
  assert.equal((experience.match(/data-base="\/images\/cuisine\/accueil-frames\/aromates-planche\/"/g) || []).length, 1);
  assert.equal((experience.match(/id="mt-market-title"/g) || []).length, 1);
  // SEO texts, links and rubriques survive the refonte, in real HTML.
  for (const text of ['LE CAMBODGE', 'TOUT PART DES', 'UNE PALETTE', 'COUPER.', 'LE GOÛT', 'DES DESSERTS', 'CUISINEZ, PARTAGEZ']) {
    assert.ok(experience.includes(text), `Missing SEO heading: ${text}`);
  }
  for (const href of ['/recettes/', '/ingredients/', '/apprendre/', '/recettes/chek-ktis/', '/culture/construire-repas-cambodgien/']) {
    assert.ok(experience.includes(`href="${href}"`), `Missing link: ${href}`);
  }
  // Glossary link lives in header/footer (ghost CTA removed from the
  // palette section, Ro 2026-12-16).
  const header = fs.readFileSync('src/components/SiteHeader.astro', 'utf8');
  const footer = fs.readFileSync('src/components/SiteFooter.astro', 'utf8');
  assert.ok(header.includes('href="/glossaire/"'), 'Missing glossary link in header');
  assert.ok(footer.includes('href="/glossaire/"'), 'Missing glossary link in footer');
  for (const slug of ['amok-trey', 'lok-lak', 'num-banh-chok', 'prahok-ktis']) {
    assert.ok(experience.includes(`slug: '${slug}'`), `Missing dish: ${slug}`);
  }
  // No image credit rendered on the homepage; credits live on /credits-photos/.
  const rendered = experience.split('\n---\n').slice(1).join('\n---\n');
  assert.doesNotMatch(rendered, /crédit|credits-photos/i);
  // Scroll scrub in both directions, no hijack, reduced-motion respected.
  assert.match(script, /prefers-reduced-motion: reduce/);
  assert.match(script, /drawImage/);
  assert.doesNotMatch(script, /currentTime/);
  assert.doesNotMatch(script, /pin:\s*true|ScrollSmoother|window\.scrollTo|preventDefault/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /position: sticky/);
  // No green band under the stage when mobile browser chrome retracts,
  // and no stacked double market photo at the hero junction.
  assert.match(css, /height: 100dvh/);
  // Every junction is a scroll-driven crossfade (audit 2026-12-15):
  // following acts overlap by one viewport, stage opacity computed
  // from scroll position, never a timed transition. The market still
  // exists in exactly one copy (assertions above).
  assert.match(css, /\.mt-js \.mt-act \+ \.mt-act \{ margin-top: -100svh;/);
  assert.doesNotMatch(css, /\.mt-stage \{[^}]*transition: opacity/);
  assert.match(script, /viewport \* 0\.3 - rect\.top/);
  // CTA policy: invisible labels neither clickable nor focusable;
  // six kroeung aromatics, one real destination.
  assert.match(css, /\.mt-js \.mt-label \{[^}]*visibility: hidden; pointer-events: none;/);
  assert.equal((experience.match(/href: '\/ingredients\/kroeung\/'/g) || []).length, 6);
  // Palette head (title, hook, CTA) arrives and stays: no second
  // end panel repeating the same idea (Ro, 2026-12-16).
  assert.match(experience, /mt-palette-head" data-mt-fade="in:0\.28:0\.40"/);
  assert.doesNotMatch(experience, /mt-palette-end/);
  assert.doesNotMatch(css, /mt-palette-end/);
  // Palette composition (captures Ro 2026-12-16, prototype sources):
  // title top on the film cream, board sharp anchored bottom, no zoom,
  // no washing veil, curved labels, hook + CTA under the title.
  assert.match(script, /is-labelled', progress > 0\.60 && progress < 0\.97/);
  assert.match(experience, /data-frame-end="0\.62"/);
  assert.doesNotMatch(experience, /data-zoom=/);
  assert.doesNotMatch(css, /\.mt-accroche/);
  assert.match(css, /\.mt-palette-head \{ text-align: center; \}/);
  assert.match(css, /\.mt-palette-head h2 em \{ display: inline; \}/);
  assert.match(css, /\.mt-palette-head \.mt-actions \{ justify-content: center;/);
  assert.match(experience, /UNE PALETTE <em>d’ingrédients<\/em> D’EXCEPTION/);
  assert.equal((experience.match(/<svg width=\{item\.w\}/g) || []).length, 1);
  // Palette lightened (Ro, 2026-12-16): hook removed from display
  // (it overlapped the labels), title recomposed centered like the
  // hero caption, one CTA centered under it. Hook, market lead and
  // SEO paragraph stay in the DOM visually-hidden; glossary ghost
  // CTA removed from this section (link remains in header/footer).
  assert.match(experience, /class="mt-visually-hidden">Six aromates, une planche, un mortier/);
  assert.doesNotMatch(experience, /mt-accroche/);
  assert.equal((experience.match(/Six aromates, une planche/g) || []).length, 1);
  assert.match(experience, /class="mt-visually-hidden">Au marché, on choisit à l’œil et au nez/);
  assert.match(experience, /class="mt-visually-hidden">Citronnelle, galanga, combava, piment, poivre de Kampot/);
  assert.doesNotMatch(experience, /Ouvrir le glossaire des saveurs/);
  assert.match(css, /\.mt-visually-hidden \{[^}]*clip-path: inset\(50%\);/);
  // Prototype fidelity: Anton display, Cormorant italic accents,
  // Archivo body, loaded on the homepage; mortar one huge word.
  assert.match(css, /@font-face \{ font-family: Anton/);
  assert.match(css, /cormorant-600-italic\.woff2/);
  assert.doesNotMatch(experience, /fonts\.googleapis/);
  assert.match(css, /font-family: Anton/);
  assert.match(css, /font-family: 'Cormorant Garamond'/);
  assert.match(css, /\.mt-js \.mt-gesture-words \{[^}]*17vw/);
  assert.doesNotMatch(css, /\.mt-seq \{[^}]*transition: opacity/);
  // Prototype counter: Khmer dish names top-right of each card,
  // outline word, chili CTA (capture Ro 2026-12-16).
  for (const khmer of ['អាម៉ុកត្រី', 'ឡុកឡាក់', 'នំបញ្ចុក', 'ប្រហុកខ្ទិះ']) {
    assert.ok(experience.includes(khmer), `Missing Khmer dish name: ${khmer}`);
  }
  assert.match(experience, /class="mt-dish-khmer" lang="km"/);
  assert.match(experience, /class="mt-outline-word"[^>]*>Partage</);
  assert.match(css, /noto-serif-khmer-600\.woff2/);
  assert.match(css, /\.mt-dish-cta \{ background: #e23b22/);
  // Hero title visible at arrival, progression 0, without JS or scroll:
  // visible by default in CSS, late fade-out only, no scroll restoration
  // landing past the fade (capture Ro 2026-12-16, bowl without title).
  assert.match(experience, /mt-copy--hero" data-mt-fade="out:0\.16:0\.32"/);
  // Nav pill removed 2026-12-16 (Ro): duplicate of the site header
  // (burger on mobile, rubriques links on desktop).
  assert.ok(!experience.includes('mt-navpill'), 'Nav pill must stay removed: header already carries the rubriques');
  assert.ok(!css.includes('mt-navpill'), 'Nav pill CSS must stay removed');
  // Prototype exhaustive restoration: outline words, act
  // titles, hero final caption, steam, marquee, steps, progress bar.
  for (const needle of ['mt-progressbar', 'Cambodge</div>', 'Kuy teav</div>', 'Parfums</div>', 'LE BALLET', 'Cuisiner le kuy teav', 'mt-steam', 'direction le marché', 'mt-marquee', 'mt-hero-steps', 'tout commence', 'Le mortier les attend', 'sucre de palme prennent le relais', 'soleil se lève']) {
    assert.ok(experience.includes(needle), `Missing prototype element: ${needle}`);
  }
  assert.match(css, /\.mt-copy--hero \{ opacity: 1; visibility: visible;/);
  assert.match(experience, /history\.scrollRestoration = 'manual'/);
  assert.match(script, /if \(firstLoop\) act\.smoothed = act\.target;/);
  // No bottom-of-section gradient veil (Ro, 2026-12-16): bottom
  // shades removed on every act.
  assert.match(css, /\.mt-shade--bottom,\s*\.mt-hero \.mt-shade--bottom \{ background: none; \}/);
  // Section numbering without gap or duplicate (Ro, 2026-12-16):
  // the palette title was the unnumbered section between 01 market
  // and 02 mortar in both prototype and production; it is now 02
  // and the following chapters shift to 06.
  const chapters = [...experience.matchAll(/<p class="mt-kicker[^"]*">(0[1-6] — [^<]+)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(chapters, [
    '01 — Les produits',
    '02 — Des parfums uniques',
    '03 — Le savoir-faire',
    '04 — À table',
    '05 — Les douceurs',
    '06 — À vous de jouer',
  ]);
  // Dish cards lowered below the table title (Ro, 2026-12-16).
  assert.match(css, /\.mt-js \.mt-dish-cards \{ top: clamp\(8\.5rem, 32svh, 17rem\); \}/);
  assert.match(css, /\.mt-table \.mt-progress \{ top: calc\(clamp\(8\.5rem, 32svh, 17rem\) - 2\.4rem\); \}/);
  assert.match(css, /\.mt-js \.mt-table \.mt-dish-cards \{ top: 37\.5svh; \}/);
  assert.match(css, /\.mt-table \.mt-progress \{ top: calc\(37\.5svh - 2\.4rem\); \}/);
  // Red buttons everywhere (Ro, 2026-12-16): every homepage CTA
  // is prototype chili #e23b22 with white text, outline variants
  // included; saffron stays for accents only.
  assert.match(css, /\.mt-pill,\s*\.mt-pill--outline,\s*\.mt-pill--outline-dark,\s*\.mt-pill--chili,\s*\.mt-dish-cta \{[^}]*background: #e23b22;[^}]*color: #fff;/);
  // Single dessert button in the first panel (Ro, 2026-12-17):
  // one CTA only, "Garder une place pour le dessert", inside the
  // title block under the liaison, leaving with it, linking
  // directly to the chek ktis recipe. The second "La recette du
  // chek ktis" button was removed at Ro's request; the second
  // panel (chek ktis close-up) carries no button at all.
  const dessertAct = experience.slice(experience.indexOf('mt-act mt-dessert'), experience.indexOf('mt-act mt-finale'));
  assert.match(dessertAct, /mt-dessert-head" data-mt-fade="out:0\.52:0\.68">[\s\S]*Garder une place pour le dessert/);
  assert.equal((dessertAct.match(/Garder une place pour le dessert/g) || []).length, 1);
  assert.equal((dessertAct.match(/class="mt-pill/g) || []).length, 1);
  assert.match(dessertAct, /href="\/recettes\/chek-ktis\/">Garder une place pour le dessert/);
  assert.ok(!experience.includes('La recette du chek ktis'), 'Removed second dessert button must not return');
  // Removed at Ro's request (2026-12-17): the hero's duplicate
  // "Rencontrer les parfums" CTA, the "TOUT RETOMBE" animation
  // caption and the generic "Toutes les recettes" dessert button
  // (no dessert category exists; the chek ktis recipe is linked
  // directly). None of these may return to the homepage experience.
  for (const gone of ['Rencontrer les parfums', 'TOUT RETOMBE', 'Toutes les recettes']) {
    assert.ok(!experience.includes(gone), `Removed homepage copy must not return: ${gone}`);
  }
  // Ballet kicker corrected by Ro (2026-12-17): the hero ballet is
  // the first act, so the kicker above "LE BALLET des ingrédients"
  // reads "Acte I" (rendered "ACTE I"), not "Acte II". The numbered
  // chapters 01-06 above stay untouched: the hero is the opening
  // act, the suite then runs market 01 to finale 06 without gap.
  assert.match(experience, /mt-act-title"[^>]*>\s*<p class="mt-kicker">Acte I<\/p>\s*<p class="mt-act-title-big">LE BALLET/);
  assert.ok(!experience.includes('Acte II'), 'Ballet kicker must stay "Acte I", never "Acte II"');
  assert.equal((experience.match(/Choisir mon plat/g) || []).length, 1);
  assert.match(experience, /href="\/ingredients\/">Découvrir les ingrédients/);
  assert.match(css, /\.mt-final-caption \.mt-final-sub \{ font-size: clamp\(1\.35rem, 5\.2vw, 1\.75rem\);/);
  // Kuy teav final panel big title restored (Ro, 2026-12-17):
  // production had lost the prototype's big two-part title when
  // the animation caption was removed. Structure: eyebrow
  // "— Kuy teav", ghost word, then "LA SOUPE" in Anton dark
  // green + "des matins khmers." in Cormorant italic chili
  // (Ro's new wording), then the italic lead and the chili
  // button. "TOUT RETOMBE" stays banned (asserted above).
  const heroFinal = experience.slice(experience.indexOf('mt-final-caption'), experience.indexOf('mt-steam'));
  assert.match(heroFinal, /<p class="mt-kicker">— Kuy teav<\/p>\s*<p class="mt-final-title">LA SOUPE <em>des matins khmers\.<\/em><\/p>\s*<p class="mt-final-sub">Nouilles de riz, bouillon parfumé, herbes fraîches\.<\/p>/);
  assert.match(heroFinal, /href="\/recettes\/kuy-teav\/">Cuisiner le kuy teav/);
  assert.match(css, /\.mt-final-title \{[^}]*font-family: Anton/);
  assert.match(css, /\.mt-final-title em \{[^}]*'Cormorant Garamond'[^}]*color: #e23b22;/);
  assert.doesNotMatch(dessertAct, /mt-copy--bottom|data-mt-fade="in:/);
  assert.match(css, /\.mt-dessert-head \.mt-actions \{ margin-top: 1\.4rem; \}/);
  // Counter end panel removed (Ro, 2026-12-17): the "Composez un
  // repas à partager." panel and its "S'asseoir à la tablée ↗"
  // button, shown after the fourth dish card, must not return to
  // the homepage. The table act now ends on the fourth card and the
  // junction to the desserts runs directly through the stage
  // crossfade; the data-mt-exit-next mechanism went with the panel.
  for (const gone of ['Composez un repas', 'mt-table-actions', 'mt-table-invitation', 'data-mt-exit-next']) {
    assert.ok(!experience.includes(gone), `Removed counter end panel must not return: ${gone}`);
  }
  assert.ok(!experience.includes('S’asseoir à la tablée ↗'), 'Removed end-panel button must not return');
  assert.ok(!css.includes('mt-table-actions') && !css.includes('mt-table-invitation'),
    'Counter end panel CSS must stay removed');
  assert.ok(!script.includes('exitNext'), 'exit-next motion mechanism must stay removed');
  // With no end panel, the cards and progress stay up later and
  // fade out together at the very end of the act (0.88-0.94).
  assert.match(experience, /mt-dish-cards" data-mt-fade="out:0\.88:0\.94"/);
  assert.match(experience, /mt-progress" data-mt-fade="out:0\.88:0\.94"/);
  // Single finale button (Ro, 2026-12-17): the "Tout goûter"
  // outline button is removed; the finale keeps only
  // "Apprendre en cuisinant →" linking to /apprendre/. The
  // removed button must not return to the homepage.
  const finaleAct = experience.slice(experience.indexOf('mt-act mt-finale'));
  assert.equal((finaleAct.match(/class="mt-pill/g) || []).length, 1);
  assert.match(finaleAct, /href="\/apprendre\/">Apprendre en cuisinant/);
  assert.ok(!experience.includes('Tout goûter'), 'Removed finale button must not return: Tout goûter');
  console.log('Motion contract OK — Marche-Tablee canvas frame sequences and reduced-motion');
} else {
  await import('./check-motion-v16-contract.mjs');
}
