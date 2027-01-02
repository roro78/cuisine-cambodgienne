import type { APIRoute } from 'astro';
import { recipes } from '../data/recipes';
import { restoredRecipes } from '../data/restoredRecipes';
import { ingredientGuides } from '../data/ingredients';
import { cultureArticles } from '../data/culture';
import { actualites } from '../data/actualites';
import { workshops } from '../data/workshops';
import { getWorkshopPresentation } from '../data/workshopPresentation';
import { releasedCookingWorkshopGuides, completeCookingWorkshopCutoverReady } from '../data/cookingWorkshopGuides';
import { recipeTechniqueGuides } from '../data/recipeTechniques';

const staticPaths = ['/', '/recettes/', '/ingredients/', '/culture/', '/actualites/', '/apprendre/', '/a-propos/', '/glossaire/', '/credits-photos/', '/techniques/'];

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://www.cuisine-du-cambodge.com');
  const paths = [
    ...staticPaths,
    ...recipes.map((recipe) => `/recettes/${recipe.slug}/`),
    ...restoredRecipes.map((recipe) => `/recettes/${recipe.slug}/`),
    ...ingredientGuides.map((ingredient) => `/ingredients/${ingredient.slug}/`),
    ...cultureArticles.map((article) => `/culture/${article.slug}/`),
    ...actualites.map((article) => `/actualites/${article.slug}/`),
    ...(!completeCookingWorkshopCutoverReady ? workshops.map((workshop) => `/apprendre/${workshop.slug}/`) : []),
    ...releasedCookingWorkshopGuides.map((guide) => `/apprendre/pratique/${getWorkshopPresentation(guide).publicSlug}/`),
    ...recipeTechniqueGuides.map((guide) => `/techniques/${guide.slug}/`)
  ];

  const lastmodByPath = new Map(actualites.map((article) => [`/actualites/${article.slug}/`, article.date]));

  // Date de dernière modification réelle des autres pages : le lot GA4 + Search
  // Console (PR #358, déployé le 2027-01-01) a modifié le <head> de toutes les
  // pages via BaseLayout, et le lot titres + descriptions (PR #359, même jour)
  // a retouché les 10 recettes prioritaires. Vérifié page par page dans
  // l'historique de la branche ovh-production (git log du fichier HTML compilé
  // de chaque page) : 2027-01-01 pour les 61 URL du sitemap.
  // À avancer à chaque lot qui modifie le HTML compilé des pages concernées.
  // Les articles Actualités gardent leur date éditoriale (article.date),
  // qui prime sur cette date par défaut.
  // Lot du 2027-01-02 (vagues suivantes, bloc 1) : 6 recettes restaurées
  // ajoutées ; les sections « recettes liées » des fiches existantes sont
  // recalculées, donc le HTML compilé des pages recettes change ce jour-là.
  // Lot du 2027-01-02 (riz coco-taro, clôture du bloc 1) : 1 recette
  // restaurée ajoutée le même jour, même effet sur les pages recettes.
  // Lot du 2027-01-02 (vagues suivantes, bloc 2) : le banh chéo restauré
  // est ajouté le même jour.
  // Lot du 2027-01-02 (vagues suivantes, bloc 2 — suite et fin, lot V31) :
  // les 5 dernières recettes du bloc sont ajoutées le même jour, avec des
  // illustrations IA autorisées par Ro (leurs photos d'origine sont
  // absentes des archives) ; même effet sur les pages recettes.
  const siteLastmod = '2027-01-02';

  const urls = paths
    .map((path) => {
      const depth = path.split('/').filter(Boolean).length;
      const priority = path === '/' ? '1.0' : depth === 1 ? '0.9' : '0.8';
      const lastmod = lastmodByPath.get(path) ?? siteLastmod;
      return `  <url><loc>${new URL(path, base).href}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<priority>${priority}</priority></url>`;
    })
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  );
};
