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
import { videoWorkshops, videoWorkshopHref } from '../data/videoWorkshops';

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
    ...videoWorkshops.map(videoWorkshopHref),
    ...recipeTechniqueGuides.map((guide) => `/techniques/${guide.slug}/`)
  ];

  const lastmodByPath = new Map(actualites.map((article) => [`/actualites/${article.slug}/`, article.date]));

  const urls = paths
    .map((path) => {
      const depth = path.split('/').filter(Boolean).length;
      const priority = path === '/' ? '1.0' : depth === 1 ? '0.9' : '0.8';
      const lastmod = lastmodByPath.get(path);
      return `  <url><loc>${new URL(path, base).href}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<priority>${priority}</priority></url>`;
    })
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  );
};
