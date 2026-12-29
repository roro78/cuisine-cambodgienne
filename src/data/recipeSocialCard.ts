import { createHash } from 'node:crypto';
import type { Recipe } from './recipes';

export const RECIPE_CARD_TEMPLATE = 'fiche-recette-v1' as const;

/** A card is only valid for the exact ingredient quantities and serving count reviewed. */
export const recipeCardFingerprint = (recipe: Pick<Recipe, 'slug' | 'title' | 'baseServings' | 'servingsLabel' | 'ingredients'>): string =>
  createHash('sha256').update(JSON.stringify({ slug: recipe.slug, title: recipe.title,
    servings: recipe.baseServings, servingsLabel: recipe.servingsLabel ?? '',
    ingredients: recipe.ingredients.map(i => [i.quantity ?? null, i.unit ?? '', i.name, i.note ?? '', i.scalable !== false])
  })).digest('hex');

export function verifiedRecipeCard(recipe: Recipe): string | undefined {
  const fingerprint = recipeCardFingerprint(recipe);
  return recipe.socialImage && recipe.socialImage !== recipe.image &&
    /^\/images\/social\/recettes\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(recipe.socialImage) &&
    recipe.socialImageLayout === 'portrait' && recipe.socialImageTemplate === RECIPE_CARD_TEMPLATE &&
    recipe.socialImageRecipeFingerprint === fingerprint ? fingerprint : undefined;
}
