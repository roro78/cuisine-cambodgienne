export interface RestoredRecipe {
  slug: string;
  title: string;
  kicker: string;
  description: string;
  intro: string;
  servings: string;
  prepTime: string;
  cookTime: string;
  ingredients: string[];
  steps: { title: string; text: string }[];
  tips: string[];
  sources: { label: string; url: string }[];
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  imageWidth?: number;
  imageHeight?: number;
}

/**
 * Ancien modèle isolé des recettes historiques retrouvées.
 *
 * Depuis le 18 décembre 2026, les trois fiches historiques (curry-poulet-khmer,
 * nom-krob-totim, samla-mchou-yuon) sont intégrées au catalogue principal
 * `src/data/recipes.ts`, vérifiées par les sources et rendues par le gabarit
 * recette partagé. Le modèle reste déclaré, vide, pour que les index
 * éditoriaux et le Studio conservent une projection stable ; aucune fiche
 * ne doit plus être ajoutée ici.
 */
export const restoredRecipes: RestoredRecipe[] = [];

/**
 * Références documentaires des trois fiches historiques intégrées au
 * catalogue principal : conservées en données pour la QA éditoriale,
 * jamais affichées en bibliographie sur les pages publiques.
 */
export const historicalRecipeReferences: { slug: string; sources: { label: string; url: string }[] }[] = [
  {
    slug: 'curry-poulet-khmer',
    sources: [
      { label: 'Pays du Sourire — reproduction de l’ancienne recette « Poulet curry à la khmère »', url: 'https://paysdusourire.wifeo.com/cuisine-cambodgienne.php' },
      { label: 'DishNomad — Somlar Kari, Khmer coconut chicken curry', url: 'https://dishnomad.com/recipe/khmer-red-curry' },
      { label: 'Cambodia Flavours — Samlor Kari Saek Mouan', url: 'https://www.cambodiaflavours.com/homemade-samlor-kari-recipe/' },
      { label: 'Cuisine du Cambodge — préparer un kroeung jaune', url: 'https://www.cuisine-du-cambodge.com/recettes/kroeung-jaune/' }
    ]
  },
  {
    slug: 'nom-krob-totim',
    sources: [
      { label: 'Le Routard — discussion du 30 mai 2017 citant l’ancienne recette', url: 'https://www.routard.com/forums/t/recherche-nom-dun-dessert/177773' },
      { label: 'Provence Town — recette Nom Krob Totim publiée le 26 octobre 2017', url: 'https://provencetown.wordpress.com/category/recettes/' },
      { label: 'Hot Thai Kitchen — Tub Tim Grob, red rubies dessert', url: 'https://hot-thai-kitchen.com/tub-tim-grob/' }
    ]
  },
  {
    slug: 'samla-mchou-yuon',
    sources: [
      { label: 'Phnomenon (2006) — Samla Machou Yuon, recette et précisions sur les tiges aquatiques', url: 'https://www.phnomenon.com/index.php/cambodian-food/recipes/samla-machou-yuon-the-y-word/' },
      { label: 'Provence Town (2017) — soupe Samla M’Chou Yuon', url: 'https://provencetown.wordpress.com/category/recettes/' },
      { label: 'CambodiaRecipe — Cambodian sweet sour fish soup', url: 'https://cambodiarecipe.com/sweet-sour-soup-with-fish/' },
      { label: 'Cuisine du Cambodge — recette plus générale Samlor Machu', url: 'https://www.cuisine-du-cambodge.com/recettes/samlor-machu/' }
    ]
  }
];
