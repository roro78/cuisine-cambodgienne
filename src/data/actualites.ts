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
  },
  {
    slug: 'riz-cambodgien-couronne',
    title: 'Le riz cambodgien laisse sa couronne, mais garde ses sept titres',
    outlineWord: 'Riz',
    date: '2026-10-10',
    dateLabel: '10 octobre 2026',
    intro: 'Sept fois meilleur riz du monde, puis une année sans podium. Le riz parfumé du Cambodge reste une fierté du pays, même quand le trophée part ailleurs.',
    excerpt: 'En octobre 2026, le titre de meilleur riz du monde est parti au Myanmar. Le Cambodge, sept fois vainqueur, n’était pas sur le podium cette année.',
    seoTitle: 'Le riz cambodgien, sept fois meilleur riz du monde | Cuisine du Cambodge',
    seoDescription: 'En octobre 2026, le titre de meilleur riz du monde est parti au Myanmar. Le Cambodge, sept fois vainqueur avec son Phka Rumduol, garde un palmarès unique.',
    readingTime: '2 min',
    keywords: ['riz cambodgien', 'meilleur riz du monde', 'Phka Rumduol', 'Malys Angkor', 'World Rice Conference'],
    image: 'https://upload.wikimedia.org/wikipedia/commons/8/83/Cambodia_rice.jpg',
    imageAlt: 'Épis de riz en croissance photographiés au Cambodge, au premier plan',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [],
    imageCaption: 'Les épis de riz, avant la récolte.',
    imageIsIllustration: false,
    lede: 'Le 9 octobre 2026, à Manille, le concours du meilleur riz du monde a donné son prix au Myanmar. Le Vietnam a pris la deuxième place, les Philippines la troisième. Le Cambodge, qui tenait le titre, n’était pas sur le podium cette année.',
    sections: [
      {
        title: 'Le trophée change de pays',
        paragraphs: [
          'Ce n’est pas une honte. Ce concours se joue chaque année, avec des riz venus de nombreux pays. Une année on gagne, une année on perd. Ce qui compte, c’est la suite.'
        ]
      },
      {
        title: 'Sept titres, ça ne s’efface pas',
        paragraphs: [
          'Le riz parfumé cambodgien, le Phka Rumduol, vendu sous le nom Malys Angkor, a gagné ce concours sept fois : en 2012, 2013, 2014, 2018, 2022, 2024 et 2025. La dernière fois, c’était à Phnom Penh même, en novembre 2025, à égalité avec le riz vietnamien ST25.',
          'Peu de pays peuvent montrer un tel palmarès. Il dit la qualité du grain, son parfum, et le travail des familles qui le cultivent.'
        ]
      },
      {
        title: 'Le riz des plats de tous les jours',
        paragraphs: [
          'Ce riz parfumé, c’est celui qui accompagne les plats du site : l’amok trey, le lok lak, les currys. Cuit nature, il reste discret et laisse les autres saveurs parler. C’est pour cela qu’on l’aime à table.',
          'Le prochain concours aura lieu en 2027. Le Cambodge peut reprendre sa couronne. En attendant, dans l’assiette, rien n’a changé : le riz cambodgien reste l’un des meilleurs du monde.'
        ]
      }
    ],
    actions: [
      { label: 'Voir la recette de l’amok trey', href: '/recettes/amok-trey/' },
      { label: 'Lire le carnet sur le riz', href: '/culture/le-riz-symbole-de-vie-au-cambodge/' }
    ],
    related: [
      {
        type: 'Recette',
        title: 'Amok Trey',
        href: '/recettes/amok-trey/',
        image: '/images/cuisine/v19-amok-trey-1440.webp',
        imageAlt: 'Amok Trey au poisson et lait de coco dans une feuille de bananier, avec du riz',
        imageWidth: 1440,
        imageHeight: 960,
        imageWidths: [480, 800, 1200, 1440]
      },
      {
        type: 'Carnet',
        title: 'Le riz, au cœur de la vie cambodgienne',
        href: '/culture/le-riz-symbole-de-vie-au-cambodge/',
        image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Cambodia%27s_rice_fields.jpg/1280px-Cambodia%27s_rice_fields.jpg',
        imageAlt: 'Rizières verdoyantes près de Siem Reap, au Cambodge, avec des palmiers à l’horizon',
        imageWidth: 1280,
        imageHeight: 720,
        imageWidths: []
      }
    ]
  }
];

/** Actualités triées de la plus récente à la plus ancienne, pour l'index et le sitemap. */
export const actualitesSorted: Actualite[] = [...actualites].sort((a, b) => b.date.localeCompare(a.date));
