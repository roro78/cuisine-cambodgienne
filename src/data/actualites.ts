/**
 * Rubrique « Actualités » : formats courts et datés, calés sur les saisons,
 * les fêtes et les produits du Cambodge. Un sujet = un moment.
 * Chaque actualité renvoie à au moins une page existante du site
 * (recette, carnet, ingrédient) : la rubrique nourrit le fond.
 * Modèle aligné sur celui des Carnets (src/data/culture.ts).
 */
export interface ActualiteFigure {
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  imageWidths: number[];
  caption: string;
  /** Mention d'auteur/licence affichée sous la légende quand l'image n'est pas une illustration maison. */
  credit?: string;
  creditSource?: string;
}

export interface ActualiteRelated {
  type: 'Recette' | 'Carnet' | 'Ingrédient';
  title: string;
  href: string;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  imageWidths: number[];
}

export interface Actualite {
  slug: string;
  title: string;
  /** Mot décoratif en filigrane dans le hero d'article (ex. « Sucre »). */
  outlineWord: string;
  /** Date ISO (AAAA-MM-JJ) utilisée par <time> et le JSON-LD. */
  date: string;
  /** Date affichée, en français. */
  dateLabel: string;
  /** Accroche du hero d'article (Cormorant italique). */
  intro: string;
  /** Résumé court affiché sur la carte de l'index. */
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  readingTime: string;
  keywords: string[];
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  imageWidths: number[];
  imageCaption: string;
  /** L'illustration principale est une création IA déjà déclarée sur /credits-photos/. */
  imageIsIllustration: boolean;
  lede: string;
  sections: { title: string; paragraphs: string[] }[];
  /** Figure secondaire insérée après la section d'index `afterSection`. */
  secondFigure?: ActualiteFigure & { afterSection: number };
  /** Boutons rouges de fin d'article, vers des pages existantes. */
  actions: { label: string; href: string }[];
  /** Bloc « À lire aussi » : une recette et un carnet liés. */
  related: ActualiteRelated[];
}

export const actualites: Actualite[] = [
  {
    slug: 'saison-du-sucre-de-palme',
    title: 'La saison du sucre de palme bat son plein',
    outlineWord: 'Sucre',
    date: '2026-12-19',
    dateLabel: '19 décembre 2026',
    intro: 'De novembre à avril, les grimpeurs montent aux palmiers matin et soir. La sève coule, et le sucre de palme est à son meilleur.',
    excerpt: 'Les grimpeurs sont aux palmiers depuis novembre. La sève coule, les marmites fument : c’est le meilleur moment pour le sucre roux de Kampong Speu.',
    seoTitle: 'Saison du sucre de palme à Kampong Speu | Cuisine du Cambodge',
    seoDescription: 'De novembre à avril, les grimpeurs récoltent la sève des palmiers à sucre de Kampong Speu : goût, cuisson et conseils pour reconnaître le vrai sucre de palme.',
    readingTime: '2 min',
    keywords: ['sucre de palme', 'Kampong Speu', 'saison du sucre de palme', 'cuisine cambodgienne'],
    image: '/images/carnets/kampong-speu/recolte-illustree-960.webp',
    imageAlt: 'Un grimpeur sur une échelle de bambou récolte la sève d’un palmier à sucre, au-dessus des rizières',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'La récolte de la sève, à Kampong Speu.',
    imageIsIllustration: true,
    lede: 'Le palmier à sucre pousse partout au Cambodge, au bord des rizières et des chemins. En saison sèche, il donne sa sève. Les grimpeurs vont la chercher deux fois par jour, tôt le matin et en fin de journée. C’est un travail dur. C’est aussi lui qui remplit les marchés de sucre roux pendant des mois.',
    sections: [
      {
        title: 'De la sève au sucre',
        paragraphs: [
          'La sève se boit fraîche, douce comme une eau parfumée. Mais elle tourne vite. Alors on la fait cuire, lentement, dans de grandes marmites. Elle épaissit. Elle prend une belle couleur dorée. Elle devient le sucre de palme. On le verse en galettes, ou on le garde en pâte, dans des pots.'
        ]
      },
      {
        title: 'Le goût du vrai sucre de palme',
        paragraphs: [
          'Le vrai sucre de palme a un goût rond, proche du caramel, avec un léger parfum fumé. Il parfume les desserts, comme le chek ktis, les bananes au lait de coco. Il sert aussi dans les plats, pour calmer le sel et le piment. À Kampong Speu, ce sucre est protégé par une appellation : seuls les palmiers de la province et le travail des familles du coin donnent ce goût-là.'
        ]
      },
      {
        title: 'Le reconnaître au marché',
        paragraphs: [
          'Au marché, le bon sucre de palme est brun doré, jamais blanc. Il sent le caramel quand on le casse. Il se garde des mois dans un bocal fermé, à l’abri de l’humidité. Si vous hésitez entre deux vendeurs, goûtez : le vrai fond dans la bouche, doux et un peu fumé.'
        ]
      }
    ],
    secondFigure: {
      afterSection: 1,
      image: '/images/carnets/kampong-speu/palmier-angkor-960.webp',
      imageAlt: 'La couronne d’un palmier à sucre vue d’en bas, ses grandes palmes vertes',
      imageWidth: 960,
      imageHeight: 1443,
      imageWidths: [480, 960],
      caption: 'Le palmier à sucre, l’arbre qui nourrit les desserts khmers.',
      credit: 'Photo Michael Hermann · CC BY-SA 3.0',
      creditSource: 'https://commons.wikimedia.org/wiki/File:Cambodian_Sugar_Palm_(Borassus_flabellifer)_at_Angkor_Wat.JPG'
    },
    actions: [
      { label: 'Voir la recette du chek ktis', href: '/recettes/chek-ktis/' },
      { label: 'Découvrir le sucre de palme de Kampong Speu', href: '/culture/sucre-de-palme-kampong-speu/' }
    ],
    related: [
      {
        type: 'Recette',
        title: 'Chek Ktis',
        href: '/recettes/chek-ktis/',
        image: '/images/carnets/kampong-speu/chek-ktis-v23-1440.webp',
        imageAlt: 'Un bol blanc de chek ktis, bananes au lait de coco et tapioca, avec des bananes et une noix de coco verte',
        imageWidth: 1440,
        imageHeight: 1080,
        imageWidths: [720, 1440]
      },
      {
        type: 'Carnet',
        title: 'Le sucre de palme de Kampong Speu',
        href: '/culture/sucre-de-palme-kampong-speu/',
        image: '/images/carnets/kampong-speu/recolte-illustree-960.webp',
        imageAlt: 'Un grimpeur sur une échelle de bambou récolte la sève d’un palmier à sucre, au-dessus des rizières',
        imageWidth: 960,
        imageHeight: 1280,
        imageWidths: [480, 960]
      }
    ]
  }
];

/** Actualités triées de la plus récente à la plus ancienne, pour l'index et le sitemap. */
export const actualitesSorted: Actualite[] = [...actualites].sort((a, b) => b.date.localeCompare(a.date));
