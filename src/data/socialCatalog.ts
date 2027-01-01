import { actualites } from './actualites';
import { getWorkshopPresentation } from './workshopPresentation';
import { createHash } from 'node:crypto';
import { recipes } from './recipes';
import { RECIPE_CARD_TEMPLATE, verifiedRecipeCard } from './recipeSocialCard';
import { restoredRecipes } from './restoredRecipes';
import { ingredientGuides } from './ingredients';
import { cultureArticles } from './culture';
import { workshops } from './workshops';
import { releasedCookingWorkshopGuides, completeCookingWorkshopCutoverReady } from './cookingWorkshopGuides';
import { recipeTechniqueGuides } from './recipeTechniques';

export type SocialSourceKind = 'recette' | 'ingredient' | 'culture' | 'atelier' | 'technique';
export interface SocialSource {
  id: string;
  kind: SocialSourceKind;
  title: string;
  url: string;
  summary: string;
  facts: string[];
  sourceReferences: string[];
  originalImageUrl: string | null;
  imageUrl: string | null;
  imageRole: 'article' | 'illustration' | 'none';
  imageLayout?: 'portrait';
  imageTemplate?: 'fiche-recette-v1';
  recipeCardFingerprint?: string;
  publishedOn?: string;
  fingerprint: string;
}

const BASE_URL = 'https://www.cuisine-du-cambodge.com';
const full = (path: string): string => new URL(path, BASE_URL).href;
const compact = (list: Array<string | undefined | null>, max = 8): string[] =>
  [...new Set(list.map(item => String(item ?? '').trim()).filter(Boolean))].slice(0, max);
const fingerprint = (value: object): string => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

const create = (
  kind: SocialSourceKind,
  slug: string,
  title: string,
  path: string,
  summary: string,
  facts: string[],
  sourceImage: string | undefined,
  imageRole: SocialSource['imageRole'] = 'article',
  sourceReferences: string[] = [],
  imageLayout?: 'portrait'
): SocialSource => {
  const image = sourceImage?.startsWith('/images/') ? sourceImage : null;
  const safeFacts = compact([summary, ...facts], 9);
  const source: SocialSource = {
    id: `${kind}:${slug}`,
    kind,
    title,
    url: full(path),
    summary,
    facts: safeFacts,
    sourceReferences,
    originalImageUrl: image ? full(image) : null,
    imageUrl: image ? full(`/social-assets/${kind}-${slug}.jpg`) : null,
    imageRole: image ? imageRole : 'none',
    ...(image && imageLayout ? { imageLayout } : {}),
    fingerprint: ''
  };
  source.fingerprint = fingerprint({ title, summary, facts: safeFacts, image, sourceReferences, ...(imageLayout ? { imageLayout } : {}) });
  return source;
};

/** Build-time, editorially grounded catalog. No model-generated facts enter this feed. */
export function getSocialCatalog(includeNews = false): SocialSource[] {
  const items: SocialSource[] = [
    ...recipes.map(recipe => {
      const cardFingerprint = verifiedRecipeCard(recipe);
      const source = create(
      'recette', recipe.slug, recipe.title, `/recettes/${recipe.slug}/`, recipe.intro,
      [
        // Short, contextual facts for social previews; detailed steps stay in the article.
        recipe.description, recipe.context,
        ...(recipe.keyPoints ?? []).slice(0, 2)
      ],
      recipe.socialImage ?? recipe.image,
      recipe.socialImage ? 'illustration' : 'article', [],
      recipe.socialImage ? recipe.socialImageLayout : undefined
      );
      if (cardFingerprint) {
        source.imageTemplate = RECIPE_CARD_TEMPLATE;
        source.recipeCardFingerprint = cardFingerprint;
        source.fingerprint = fingerprint({ sourceFingerprint: source.fingerprint, cardFingerprint, template: RECIPE_CARD_TEMPLATE });
      }
      return source;
    }),
    // Restored historical recipes remain discoverable but are not publishable
    // to Instagram/Facebook without a verified actual photo.
    ...restoredRecipes.map(recipe => create(
      'recette', recipe.slug, recipe.title, `/recettes/${recipe.slug}/`, recipe.intro,
      [
        `Préparation : ${recipe.prepTime}. Cuisson : ${recipe.cookTime}.`,
        `Ingrédients : ${recipe.ingredients.join(', ')}.`,
        ...recipe.steps.slice(0, 3).map(step => `${step.title} : ${step.text}`),
        ...recipe.tips.slice(0, 2)
      ],
      undefined, 'none', recipe.sources.map(source => source.url)
    )),
    ...ingredientGuides.map(ingredient => create(
      'ingredient', ingredient.slug, ingredient.title, `/ingredients/${ingredient.slug}/`, ingredient.intro,
      [ingredient.role, ...ingredient.tips.slice(0, 3)],
      // Social-only exception: the article's broad plated-dish hero does not
      // clearly show the aromatic paste. Use an existing mortar/kroeung asset.
      // Never alter the image on the original ingredient article.
      ingredient.slug === 'kroeung'
        ? '/images/workshops/mortier-etape-04.webp'
        : ingredient.image,
      ingredient.slug === 'kroeung' ? 'illustration' : 'article'
    )),
    // Keep the existing social family for PostgreSQL and n8n, with a distinct ID.
    ...(includeNews ? actualites.filter(article => article.distribution !== 'site-only') : []).map(article => ({
      ...create('culture', 'actualite-' + article.slug, article.title,
        '/actualites/' + article.slug + '/', article.intro,
        [article.excerpt, article.lede], article.image,
        article.imageIsIllustration ? 'illustration' : 'article'),
      publishedOn: article.date
    })),
    ...cultureArticles.map(article => create(
      'culture', article.slug, article.title, `/culture/${article.slug}/`,
      // A complete opening sentence: sourced prose, never a chopped-off claim.
      article.intro.split(/(?<=[.!?])\s+/)[0],
      [article.sections[0]?.paragraphs[0]?.split(/(?<=[.!?])\s+/)[0]],
      article.slug === 'calendrier-des-fruits-du-cambodge'
        ? '/images/carnets/fruits-saisons/grimpeur-palmier-960.webp'
        : article.socialImage ?? article.image,
      article.slug === 'calendrier-des-fruits-du-cambodge' ? 'illustration'
        : article.socialImage ? (article.socialImageRole ?? 'illustration') : 'article',
      article.sources.map(source => source.url)
    )),
    ...(completeCookingWorkshopCutoverReady
      ? releasedCookingWorkshopGuides.map(guide => create(
          'atelier', guide.slug, guide.title,
          `/apprendre/pratique/${getWorkshopPresentation(guide).publicSlug}/`,
          guide.learningGoal,
          [guide.finalPreparation, ...guide.phases.slice(0, 3).map(phase => phase.learning)],
          guide.media.finishedPreparationImage || undefined,
          'illustration',
          [full('/recettes/'+guide.sourceRecipeSlug+'/')]
        ))
      : workshops.map(workshop => {
          const image = workshop.slug === 'piler-aromates-au-mortier'
            ? '/images/workshops/mortier-etape-03.webp'
            : undefined;
          return create(
            'atelier', workshop.slug, workshop.title, `/apprendre/${workshop.slug}/`, workshop.intro,
            [workshop.objective, ...workshop.outcomes.slice(0, 3)], image
          );
        })),
    ...recipeTechniqueGuides.map(technique => create(
      'technique', technique.slug, technique.title, `/techniques/${technique.slug}/`, technique.description,
      [technique.introduction, ...technique.steps.slice(0, 2).map(step => `${step.title} : ${step.text}`)],
      technique.image
    ))
  ];
  const ids = items.map(item => item.id);
  if (ids.length !== new Set(ids).size) throw new Error('social_catalog_duplicate_ids');
  return items;
}

