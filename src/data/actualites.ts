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
  imageCredit?: { label: string; url: string; license: string; licenseUrl: string; changes: string };
  /** Teaser promotionnel hébergé sur le site, indépendant du lecteur YouTube. */
  teaser?: { src: string; title: string; subscriptionUrl: string; channelUrl: string; description: string };
  /** Un lancement réservé au site ne doit pas entrer dans le stock n8n sans accord dédié. */
  distribution?: 'site-only';
  lede: string;
  sections: { title: string; paragraphs: string[] }[];
  /** Figure secondaire insérée après la section d'index `afterSection`. */
  secondFigure?: ActualiteFigure & { afterSection: number };
  /** Source presse de l'information, affichée en fin d'article avec son lien. */
  source?: { label: string; url: string };
  additionalSources?: { label: string; url: string }[];
  gallery?: (ActualiteFigure & { afterSection: number; license: string; licenseUrl: string; changes: string })[];
  /** Boutons rouges de fin d'article, vers des pages existantes. */
  actions: { label: string; href: string }[];
  /** Bloc « À lire aussi » : une recette et un carnet liés. */
  related: ActualiteRelated[];
}

export const actualites: Actualite[] = [
  {
    "slug": "lancement-chaine-youtube",
    "title": "Les Minutes Gourmandes du Cambodge arrivent sur YouTube",
    "outlineWord": "À table !",
    "date": "2027-01-01",
    "dateLabel": "1er janvier 2027",
    "intro": "Le Cambodge s’invite dans votre cuisine : découvrez notre nouvelle émission vidéo et rejoignez-nous sur YouTube.",
    "excerpt": "Cuisine du Cambodge lance Les Minutes Gourmandes : des recettes khmères en vidéo, des gestes à reproduire chez soi et un nouveau rendez-vous gourmand. Découvrez la bande-annonce.",
    "seoTitle": "Les Minutes Gourmandes du Cambodge : notre chaîne YouTube",
    "seoDescription": "Découvrez Les Minutes Gourmandes du Cambodge, notre nouvelle émission de cuisine khmère en vidéo. Regardez le teaser et abonnez-vous sur YouTube.",
    "readingTime": "1 min",
    "keywords": [
      "Cuisine du Cambodge",
      "Les Minutes Gourmandes du Cambodge",
      "recettes cambodgiennes en vidéo",
      "YouTube",
      "cuisine khmère"
    ],
    "image": "/images/actualites/teaser-minutes-gourmandes-960.webp",
    "imageAlt": "Brochettes de bœuf grillées et titre animé Le Cambodge à table !, extrait de la bande-annonce",
    "imageWidth": 960,
    "imageHeight": 540,
    "imageWidths": [
      480,
      960
    ],
    "imageCaption": "Les Minutes Gourmandes du Cambodge — la bande-annonce (20 secondes).",
    "imageIsIllustration": true,
    "teaser": {
      "src": "/videos/les-minutes-gourmandes-teaser-v5.mp4",
      "title": "Bande-annonce des Minutes Gourmandes du Cambodge",
      "subscriptionUrl": "https://www.youtube.com/@cuisineducambodge?sub_confirmation=1",
      "channelUrl": "https://www.youtube.com/@cuisineducambodge",
      "description": "Un aperçu gourmand de notre émission : crevettes sautées, brochettes grillées et autres spécialités cambodgiennes. Retrouvez-nous régulièrement sur YouTube et suivez Cuisine du Cambodge sur Facebook et Instagram."
    },
    "distribution": "site-only",
    "lede": "Une pincée de poivre de Kampot, le parfum d’une marinade, des crevettes qui grésillent dans la poêle… Avec Les Minutes Gourmandes du Cambodge, nous vous invitons à découvrir les saveurs khmères en vidéo, aux côtés de Dara.",
    "sections": [
      {
        "title": "Des recettes à regarder et à refaire",
        "paragraphs": [
          "Au fil des épisodes, retrouvez les ingrédients, les gestes essentiels et les étapes qui donnent leur caractère aux plats cambodgiens. Pour vous mettre en appétit : des crevettes au poivre vert de Kampot et des brochettes de bœuf grillées, deux recettes de nos premiers épisodes."
        ]
      },
      {
        "title": "Votre nouveau rendez-vous gourmand",
        "paragraphs": [
          "De nouveaux épisodes vous attendront régulièrement. Abonnez-vous à notre chaîne YouTube et activez les notifications pour ne pas manquer les prochaines recettes. Retrouvez aussi les recettes écrites, les ingrédients et les ateliers sur notre site."
        ]
      }
    ],
    "actions": [
      {
        "label": "Découvrir nos recettes",
        "href": "/recettes/"
      }
    ],
    "related": [
      {
        "type": "Recette",
        "title": "Crevettes à la ciboulette et au poivre vert",
        "href": "/recettes/crevettes-ciboulette-poivre-vert/",
        "image": "/images/cuisine/v25-crevettes-ciboulette-poivre-vert-1440.webp",
        "imageAlt": "Crevettes sautées avec poivre vert frais et ciboulette",
        "imageWidth": 1440,
        "imageHeight": 960,
        "imageWidths": [
          480,
          800,
          1200,
          1440
        ]
      },
      {
        "type": "Recette",
        "title": "Lok Lak",
        "href": "/recettes/lok-lak/",
        "image": "/images/cuisine/v19-lok-lak-1440.webp",
        "imageAlt": "Lok lak au bœuf et poivre de Kampot",
        "imageWidth": 1440,
        "imageHeight": 960,
        "imageWidths": [
          480,
          800,
          1200,
          1440
        ]
      }
    ]
  },
  {
    slug: 'origines-du-lok-lak',
    title: 'Les origines du lok lak',
    outlineWord: 'Lok lak',
    date: '2026-12-31',
    dateLabel: '31 décembre 2026',
    intro: 'Un bœuf sauté, un riz rouge à la tomate, un petit bol de poivre au citron vert. Le lok lak est né entre Saïgon et Phnom Penh, au temps de l’Indochine. Le Cambodge l’a fait sien — et il l’a signé.',
    excerpt: 'Né entre Saïgon et Phnom Penh au temps de l’Indochine, le lok lak est devenu cambodgien par son riz rouge à la tomate et son tuk meric au poivre de Kampot.',
    seoTitle: 'Les origines du lok lak | Cuisine du Cambodge',
    seoDescription: 'D’où vient le lok lak ? Un nom venu du vietnamien, une naissance en Indochine, et une signature cambodgienne : le riz rouge à la tomate et le tuk meric au poivre de Kampot.',
    readingTime: '2 min',
    keywords: ['lok lak', 'origines du lok lak', 'bò lúc lắc', 'tuk meric', 'poivre de Kampot', 'cuisine khmère'],
    image: '/images/actualites/lok-lak-riz-rouge-960.webp',
    imageAlt: 'Assiette complète de lok lak cambodgien : riz sauté rouge à la tomate, bœuf sauté au poivre, œuf au plat, crudités et petit bol de tuk meric',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'Le lok lak à la cambodgienne, en entier : le riz sauté rouge à la tomate bien au centre, le bœuf, l’œuf au plat, les crudités — et le petit bol de poivre, posé à côté.',
    imageIsIllustration: true,
    lede: 'C’est le plat de bœuf le plus connu du Cambodge. On le sert partout, des gargotes de Phnom Penh aux tables de famille. Du bœuf saisi très vite, des crudités fraîches, un œuf, du riz. Et une petite sauce à part, où l’on trempe chaque morceau. En khmer, on l’écrit ឡុកឡាក់ : lok lak.',
    sections: [
      {
        title: 'Né entre Saïgon et Phnom Penh',
        paragraphs: [
          'Son nom vient du vietnamien : bò lúc lắc, le « bœuf secoué », celui qu’on remue sans cesse dans le wok. Le plat naît en Indochine, fin XIXe – début XXe siècle. Le bœuf et le beurre arrivent avec les Français. Le wok, la sauce soja et la sauce d’huître viennent des cuisiniers chinois. L’assaisonnement — sauce de poisson, sucre, ail, poivre — est d’ici. Aucun inventeur, aucune date : les recherches n’ont retrouvé ni l’un ni l’autre. Mais le plat était déjà cuisiné au Cambodge avant 1975 : les familles parties à la fin des années 1960 l’emportaient déjà avec elles.'
        ]
      },
      {
        title: 'Le riz rouge et le tuk meric, la signature',
        paragraphs: [
          'Ce qui rend le lok lak cambodgien, ce n’est pas seulement la viande. C’est d’abord le riz : souvent sauté rouge, au concentré de tomate, comme sur la photo. C’est lui qui donne sa couleur à l’assiette. C’est ensuite le tuk meric, servi à part : jus de citron vert, sel et poivre noir de Kampot fraîchement moulu. On y trempe la viande, morceau après morceau. Autour : laitue, tomate, concombre, oignon cru — et très souvent un œuf au plat.'
        ]
      },
      {
        title: 'Deux assiettes, une histoire partagée',
        paragraphs: [
          'Les deux plats ont la même racine. Ils se sont séparés en chemin. Au Vietnam, les cubes et les poivrons cuits dans le wok. Au Cambodge, le riz rouge, l’œuf et le bol de poivre au citron vert. Pas besoin de se disputer la paternité : l’histoire est commune, le goût, lui, a pris deux chemins.'
        ]
      }
    ],
    secondFigure: {
      afterSection: 1,
      image: '/images/actualites/bo-luc-lac-vietnam-960.webp',
      imageAlt: 'Bò lúc lắc vietnamien : bœuf sauté aux oignons servi sur un lit de laitue',
      imageWidth: 960,
      imageHeight: 1280,
      imageWidths: [480, 960],
      caption: 'Le cousin vietnamien, le bò lúc lắc : le bœuf sauté aux oignons, servi sur laitue. Pas d’œuf, pas de tuk meric, pas de riz rouge.',
    },
    source: { label: '« Bœuf lôc lac », Wikipédia', url: 'https://fr.wikipedia.org/wiki/B%C5%93uf_l%C3%B4c_lac' },
    additionalSources: [
      { label: '« Shaking beef », Wikipédia (anglophone)', url: 'https://en.wikipedia.org/wiki/Shaking_beef' },
      { label: 'Sabrina Gérard, « Lok Lak – Recette Traditionnelle Cambodgienne », 196 flavors, 2018', url: 'https://www.196flavors.com/fr/cambodge-lok-lak/' },
      { label: 'Terence Carter et Lara Dunston, « Beef Lok Lak Recipe », Grantourismo, 2017', url: 'https://grantourismotravels.com/beef-lok-lak-recipe/' }
    ],
    actions: [
      { label: 'Voir la recette du lok lak', href: '/recettes/lok-lak/' },
      { label: 'Lire le carnet sur le riz', href: '/culture/le-riz-symbole-de-vie-au-cambodge/' }
    ],
    related: [
      {
        type: 'Recette',
        title: 'Lok Lak',
        href: '/recettes/lok-lak/',
        image: '/images/cuisine/v19-lok-lak-1440.webp',
        imageAlt: 'Lok Lak au bœuf poivré, crudités, condiment citron vert et riz',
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
  },
  {
    "title": "Saison du prahok 2026-2027 : le Tonlé Sap au rythme des pêches",
    "slug": "saison-prahok-2026-2027",
    "date": "2026-12-30",
    "dateLabel": "30 décembre 2026",
    "intro": "En décembre 2026, les marchés de poissons de Phnom Penh et de Kandal ont retrouvé leur effervescence saisonnière. C’est le temps de préparer les réserves de prahok, le poisson fermenté au cœur de la cuisine khmère.",
    "excerpt": "La période de pêche favorable du 16 au 22 décembre marque un rendez-vous important pour les familles qui préparent leur prahok.",
    "seoTitle": "Saison du prahok 2026-2027 au Cambodge | Cuisine du Cambodge",
    "seoDescription": "Au Cambodge, la saison du prahok 2026-2027 s’ouvre avec les grandes pêches du Tonlé Sap. Découvrez les dates, les marchés et les savoir-faire locaux.",
    "lede": "Le 16 décembre, le ministère cambodgien de l’Agriculture, des Forêts et des Pêches a invité les habitants à profiter d’une fenêtre de pêche favorable, du 16 au 22 décembre 2026, si la météo le permettait. Une annonce attendue à l’approche de la période où les prises de poissons d’eau douce permettent de constituer les réserves de l’année.",
    "sections": [
      {
        "title": "La décrue donne le signal",
        "paragraphs": [
          "Lorsque les eaux baissent, les poissons quittent progressivement le lac Tonlé Sap et les zones inondées pour gagner les rivières. Cette année, l’administration des pêches avait particulièrement signalé les secteurs de la rivière Tonlé Sap situés dans la province de Kandal et à Phnom Penh. Ces sept jours correspondent à une période favorable, et non à toute la durée de la saison."
        ]
      },
      {
        "title": "Sur les marchés, les familles préparent leurs réserves",
        "paragraphs": [
          "Le 24 décembre, le Phnom Penh Post rapportait une forte affluence au marché du kilomètre 9, dans la capitale. D’après les autorités citées, le poisson frais s’y vendait autour de 1 300 riels le kilo. Les achats servent notamment à fabriquer du prahok (ប្រហុក), du pha-ak, une autre préparation fermentée, ou à préparer des poissons séchés et fumés."
        ]
      },
      {
        "title": "Un savoir-faire lié à la santé du lac",
        "paragraphs": [
          "Pour les pêcheurs, les commerçants et les transformateurs, cette période représente aussi une source de revenus. Les autorités et les défenseurs du lac rappellent l’importance de préserver les forêts inondées et les ressources halieutiques. De leur santé dépend, entre autres, la transmission de cette tradition culinaire."
        ]
      }
    ],
    "outlineWord": "Prahok",
    "readingTime": "2 min",
    "keywords": [
      "prahok",
      "saison du prahok",
      "Tonlé Sap",
      "pêche au Cambodge",
      "Kandal",
      "cuisine khmère"
    ],
    "image": "/images/actualites/prahok-tonle-sap-peche-960.webp",
    "imageAlt": "Une famille pêche au filet sur une embarcation du Tonlé Sap",
    "imageWidth": 960,
    "imageHeight": 640,
    "imageWidths": [
      480,
      960
    ],
    "imageCaption": "Pêche sur le Tonlé Sap, 4 janvier 2015. Photographie d’archives, hors saison 2026-2027.",
    "imageIsIllustration": false,
    "imageCredit": {
      "label": "Dmitry A. Mottl / Wikimedia Commons",
      "url": "https://commons.wikimedia.org/wiki/File:Fishing_at_Tonle_Sap.jpg",
      "license": "CC BY-SA 4.0",
      "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
      "changes": "Redimensionnement."
    },
    "source": {
      "label": "Ministère cambodgien de l’Agriculture, des Forêts et des Pêches, 16 décembre 2026",
      "url": "https://maff.gov.kh/newsdetail/bUJwxCSTnr?lang=en"
    },
    "additionalSources": [
      {
        "label": "The Phnom Penh Post, 24 décembre 2026",
        "url": "https://phnompenhpost.com/national/conservationists-urge-protection-of-tonle-sap-during-peak-fishing-season/"
      }
    ],
    "actions": [
      {
        "label": "Découvrir le carnet sur le prahok",
        "href": "/culture/prahok-fermentation-umami/"
      },
      {
        "label": "En savoir plus sur le prahok",
        "href": "/ingredients/prahok/"
      }
    ],
    "related": [
      {
        "type": "Recette",
        "title": "Prahok Ktis",
        "href": "/recettes/prahok-ktis/",
        "image": "/images/cuisine/prahok-1600.webp",
        "imageAlt": "Préparation cambodgienne à base de prahok",
        "imageWidth": 1600,
        "imageHeight": 2133,
        "imageWidths": [
          480,
          800,
          1200,
          1600
        ]
      },
      {
        "type": "Carnet",
        "title": "Prahok, quand la pêche devient patrimoine",
        "href": "/culture/prahok-fermentation-umami/",
        "image": "/images/cuisine/carnet-prahok-tonle-sap-1536.webp",
        "imageAlt": "Illustration éditoriale de pêcheurs et vendeuses dans un village inspiré du Tonlé Sap",
        "imageWidth": 1536,
        "imageHeight": 1024,
        "imageWidths": [
          480,
          800,
          1200,
          1536
        ]
      }
    ],
    "gallery": [
      {
        "image": "/images/actualites/prahok-poissons-marche-960.webp",
        "imageAlt": "Étal de poissons et vendeurs sur un marché cambodgien",
        "imageWidth": 960,
        "imageHeight": 720,
        "imageWidths": [
          480,
          960
        ],
        "caption": "Un marché de poissons au Cambodge, 12 janvier 2015. Photo d’archives ; il ne s’agit pas du marché du kilomètre 9 en 2026.",
        "credit": "Anilakeo / Wikimedia Commons",
        "creditSource": "https://commons.wikimedia.org/wiki/File:Fish_Market,_Cambodia.jpg",
        "license": "CC BY-SA 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
        "changes": "Redimensionnement.",
        "afterSection": 1
      },
      {
        "image": "/images/actualites/prahok-cuves-battambang-960.webp",
        "imageAlt": "Cuves contenant des préparations de poisson fermenté au marché de Battambang",
        "imageWidth": 960,
        "imageHeight": 720,
        "imageWidths": [
          480,
          960
        ],
        "caption": "Cuves de prahok à Battambang, 21 septembre 2012. Photographie d’archives.",
        "credit": "Cristina Bejarano / Wikimedia Commons",
        "creditSource": "https://commons.wikimedia.org/wiki/File:Prahoc_market_(8198458075).jpg",
        "license": "CC BY 2.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
        "changes": "Redimensionnement.",
        "afterSection": 1
      }
    ]
  },
  {
    slug: 'saison-du-sucre-de-palme',
    title: 'La saison du sucre de palme bat son plein',
    outlineWord: 'Sucre',
    date: '2026-12-19',
    dateLabel: '19 décembre 2026',
    intro: 'De décembre à mai, les grimpeurs montent aux palmiers matin et soir. La sève coule, et le sucre de palme est à son meilleur.',
    excerpt: 'Les grimpeurs sont aux palmiers depuis décembre. La sève coule, les marmites fument : c’est le meilleur moment pour le sucre roux de Kampong Speu.',
    seoTitle: 'Saison du sucre de palme à Kampong Speu | Cuisine du Cambodge',
    seoDescription: 'De décembre à mai, les grimpeurs récoltent la sève des palmiers à sucre de Kampong Speu : goût, cuisson et conseils pour reconnaître le vrai sucre de palme.',
    readingTime: '2 min',
    keywords: ['sucre de palme', 'Kampong Speu', 'saison du sucre de palme', 'cuisine cambodgienne'],
    image: '/images/carnets/kampong-speu/sucre-palme-morceaux-960.webp',
    imageAlt: 'Des morceaux de sucre de palme dorés et brillants, en gros plan',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'Le sucre de palme, en morceaux dorés.',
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
    slug: 'cuisine-khmere-dossier-unesco',
    title: 'La cuisine khmère prépare son dossier pour l’UNESCO',
    outlineWord: 'UNESCO',
    date: '2026-12-03',
    dateLabel: '3 décembre 2026',
    intro: 'Le Cambodge veut faire reconnaître sa cuisine par l’UNESCO. Le ministère de la Culture prépare le dossier. Le Nouvel An khmer est aussi sur la liste.',
    excerpt: 'Le 3 décembre 2026, la ministre de la Culture a annoncé la préparation de deux dossiers pour l’UNESCO : la cuisine khmère et le Nouvel An khmer.',
    seoTitle: 'La cuisine khmère prépare son dossier UNESCO | Cuisine du Cambodge',
    seoDescription: 'Le 3 décembre 2026, le Cambodge a annoncé la préparation d’un dossier UNESCO pour sa cuisine et pour le Nouvel An khmer, au lendemain de l’inscription du mariage traditionnel khmer.',
    readingTime: '2 min',
    keywords: ['cuisine khmère', 'UNESCO', 'patrimoine culturel immatériel', 'Phoeurng Sackona', 'mariage traditionnel khmer'],
    image: '/images/actualites/amok-unesco-960.webp',
    imageAlt: 'Un amok servi dans une feuille de bananier, avec du riz blanc',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'L’amok, le plat de fête servi dans une feuille de bananier.',
    imageIsIllustration: false,
    lede: 'Le 3 décembre 2026, à l’aéroport international Techo de Phnom Penh, la ministre de la Culture Phoeurng Sackona a annoncé la préparation de dossiers de candidature pour l’UNESCO. Deux sujets sont visés : la cuisine khmère et le Nouvel An khmer. L’annonce tombe au lendemain d’une autre bonne nouvelle pour le pays.',
    sections: [
      {
        title: 'Une annonce au retour de Chine',
        paragraphs: [
          'La ministre parlait au retour d’un voyage à Xiamen, en Chine. La délégation cambodgienne, menée par la Première dame Pich Chanmony, y a obtenu l’inscription du mariage traditionnel khmer au patrimoine culturel immatériel de l’humanité, le 2 décembre 2026. C’est le huitième élément cambodgien reconnu par l’UNESCO.',
          'Devant ce succès, le ministère veut continuer. Les savoir-faire de la cuisine et la fête du Nouvel An sont les prochains dossiers.'
        ]
      },
      {
        title: 'Des dossiers à préparer',
        paragraphs: [
          'Rien n’est encore gagné. Un dossier UNESCO demande du temps : il faut décrire la tradition, montrer qu’elle vit encore, et expliquer comment le pays la protège. Le ministère étudie aussi des candidatures communes avec des pays voisins qui partagent les mêmes traditions. L’UNESCO encourage ce type de dossier.',
          'Les candidatures seront déposées quand la fenêtre de dépôt de l’UNESCO ouvrira, selon son calendrier.'
        ]
      },
      {
        title: 'Ce que cela changerait pour nos plats',
        paragraphs: [
          'Une inscription ne change pas les recettes. L’amok, le num banh chok et les soupes samlor resteront ce qu’ils sont : des plats de famille, cuisinés depuis des générations.',
          'Mais la reconnaissance dit au monde entier que cette cuisine compte. Elle aide à transmettre les gestes, à protéger les produits, et à faire connaître les marchés et les cuisinières du pays.'
        ]
      }
    ],
    secondFigure: {
      afterSection: 0,
      image: '/images/actualites/mariage-khmer-960.webp',
      imageAlt: 'Les tenues du mariage traditionnel khmer, dorées et brodées, présentées sur des mannequins',
      imageWidth: 960,
      imageHeight: 1280,
      imageWidths: [480, 960],
      caption: 'Les tenues du mariage traditionnel khmer, inscrit au patrimoine de l’UNESCO le 2 décembre 2026.',
      credit: 'Photo Ttee9898 · CC0',
      creditSource: 'https://commons.wikimedia.org/wiki/File:Traditional_Khmer_wedding_dress.jpg'
    },
    source: { label: 'KPS99TV, 4 décembre 2026', url: 'https://www.kps-tv.com/en/news/detail/11978' },
    actions: [
      { label: 'Voir la recette de l’amok trey', href: '/recettes/amok-trey/' },
      { label: 'Lire le carnet sur le repas cambodgien', href: '/culture/construire-repas-cambodgien/' }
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
        title: 'Le repas cambodgien : riz, plats et partage',
        href: '/culture/construire-repas-cambodgien/',
        image: '/images/cuisine/v19-table-partage-desktop-1440.webp',
        imageAlt: 'Illustration éditoriale de convives partageant des plats et du riz autour d’une table',
        imageWidth: 1440,
        imageHeight: 810,
        imageWidths: [800, 1200, 1440]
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
  },
  {
    slug: 'riz-cambodgien-exposition-fao-rome',
    title: 'Le riz cambodgien en vedette à Rome',
    outlineWord: 'Rome',
    date: '2026-10-08',
    dateLabel: '8 octobre 2026',
    intro: 'Du 8 au 12 octobre 2026, le riz parfumé du Cambodge était présenté à Rome, à la grande exposition mondiale de la FAO.',
    excerpt: 'À Rome, du 8 au 12 octobre 2026, le Cambodge a présenté son Phka Rumduol à l’exposition mondiale de la FAO, « From Seeds to Foods ».',
    seoTitle: 'Le riz cambodgien à l’exposition de la FAO à Rome | Cuisine du Cambodge',
    seoDescription: 'Du 8 au 12 octobre 2026, le riz Phka Rumduol du Cambodge, sept fois meilleur riz du monde, était présenté au Circo Massimo de Rome, à l’exposition mondiale de la FAO.',
    readingTime: '2 min',
    keywords: ['riz cambodgien', 'Phka Rumduol', 'FAO', 'From Seeds to Foods', 'Rome'],
    image: '/images/actualites/riz-recolte-960.webp',
    imageAlt: 'Une cultivatrice récolte le riz à la faucille, un chapeau tressé sur la tête',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'La récolte du riz à la faucille, dans les plaines du Cambodge.',
    imageIsIllustration: false,
    lede: 'Du 8 au 12 octobre 2026, au Circo Massimo de Rome, la FAO a tenu son exposition mondiale « From Seeds to Foods ». Le Cambodge y présentait ses produits. Parmi eux, son riz parfumé, le Phka Rumduol.',
    sections: [
      {
        title: 'Une exposition mondiale sur ce que l’on mange',
        paragraphs: [
          'La FAO est l’organisation des Nations unies pour l’alimentation et l’agriculture. Pour cette exposition, elle a réuni des produits, des plantes et des savoir-faire venus du monde entier.',
          'Le pavillon Asie-Pacifique comptait à lui seul plus de 200 produits, présentés par une vingtaine de pays.'
        ]
      },
      {
        title: 'Le Phka Rumduol dans les bols',
        paragraphs: [
          'Au pavillon, le Cambodge a servi ses riz de qualité dans des bols décorés, pour les faire goûter aux visiteurs. Le Phka Rumduol, vendu sous le nom Malys Angkor, est le riz parfumé des fêtes et des plats du quotidien.',
          'Il a été élu meilleur riz du monde sept fois. Le dernier titre date de 2025.'
        ]
      },
      {
        title: 'Le riz, ambassadeur du pays',
        paragraphs: [
          'Le même mois, le titre de meilleur riz du monde 2026 partait au Myanmar. À Rome, le riz cambodgien montrait un autre visage : celui des champs, des familles qui le cultivent et des plats qu’il accompagne.',
          'C’est ce riz-là qui arrive dans les assiettes du site, avec l’amok, le lok lak et les currys.'
        ]
      }
    ],
    secondFigure: {
      afterSection: 1,
      image: '/images/actualites/riz-epis-960.webp',
      imageAlt: 'Des épis de riz long mûrs, dorés, prêts pour la récolte',
      imageWidth: 960,
      imageHeight: 1280,
      imageWidths: [480, 960],
      caption: 'Les épis mûrs du riz long, avant la récolte.',
      credit: 'Photo Paxse · CC BY-SA 3.0',
      creditSource: 'https://commons.wikimedia.org/wiki/File:Long_grain_rice_Bakan.JPG'
    },
    source: { label: 'Khmer Times, repris par SSRiceNews, octobre 2026', url: 'https://ssricenews.com/rice-news/featured-news/cambodias-award-winning-phka-rumduol-rice-showcased-at-fao-exhibition-in-rome.html' },
    actions: [
      { label: 'Lire l’actualité sur les sept titres du riz cambodgien', href: '/actualites/riz-cambodgien-couronne/' },
      { label: 'Lire le carnet sur le riz', href: '/culture/le-riz-symbole-de-vie-au-cambodge/' }
    ],
    related: [
      {
        type: 'Recette',
        title: 'Kuy Teav',
        href: '/recettes/kuy-teav/',
        image: '/images/cuisine/v18-kuy-teav.webp',
        imageAlt: 'Kuy Teav, soupe de nouilles khmère servie avec des tranches de viande et de la coriandre',
        imageWidth: 717,
        imageHeight: 724,
        imageWidths: []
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
  },
  {
    slug: 'kampot-ville-creative-gastronomie-unesco',
    title: 'Kampot veut devenir Ville créative de gastronomie',
    outlineWord: 'Kampot',
    date: '2026-06-24',
    dateLabel: '24 juin 2026',
    intro: 'Kampot prépare sa candidature au Réseau des villes créatives de l’UNESCO, dans la catégorie gastronomie. Le dossier a été relu une dernière fois en juin 2026.',
    excerpt: 'Le 24 juin 2026, à Kampot, un atelier a relu et peaufiné le dossier de candidature de la ville au Réseau des villes créatives de l’UNESCO, catégorie gastronomie.',
    seoTitle: 'Kampot candidate Ville créative de gastronomie UNESCO | Cuisine du Cambodge',
    seoDescription: 'Kampot prépare sa candidature au Réseau des villes créatives de l’UNESCO pour la gastronomie. Le dossier, relu le 24 juin 2026, s’appuie sur le poivre, le sel et les produits de la mer.',
    readingTime: '2 min',
    keywords: ['Kampot', 'UNESCO', 'ville créative', 'gastronomie', 'poivre de Kampot', 'Battambang'],
    image: '/images/actualites/kampot-tri-poivre-960.webp',
    imageAlt: 'Une employée trie à la main des grains de poivre vert sur un plateau, dans une ferme de Kampot',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'Le tri des grains de poivre vert, à la main, dans une ferme de Kampot.',
    imageIsIllustration: false,
    lede: 'Le 24 juin 2026, à Kampot, un atelier de travail a relu le dossier de candidature de la ville au Réseau des villes créatives de l’UNESCO. La catégorie visée : la gastronomie. Le dossier partira bientôt vers l’UNESCO.',
    sections: [
      {
        title: 'Un atelier pour relire le dossier',
        paragraphs: [
          'Autour de la table : les ministères, les représentants de l’UNESCO, les autorités de la province, les producteurs et des membres de la société civile. L’atelier était présidé par Huot Hak, ministre du Tourisme, avec Flavio Bonetti, représentant de l’UNESCO au Cambodge.',
          'Le but était simple : vérifier chaque page, corriger ce qui manque et rendre le dossier clair, selon les critères du réseau.'
        ]
      },
      {
        title: 'Les trésors de Kampot',
        paragraphs: [
          'Le dossier s’appuie sur les produits du coin. Le poivre de Kampot d’abord, connu dans le monde entier. Le sel et la fleur de sel des marais salants. La sauce de poisson. Le durian. Et les produits de la mer, pêchés le long de la côte.',
          'Plusieurs de ces produits sont déjà protégés par une indication géographique. C’est un point fort du dossier.'
        ]
      },
      {
        title: 'Battambang a ouvert la voie',
        paragraphs: [
          'Battambang est membre du réseau depuis octobre 2023, déjà pour la gastronomie. Kampot serait la deuxième ville cambodgienne à y entrer.',
          'Le label ne récompense pas un seul plat. Il reconnaît une ville qui fait vivre sa cuisine, ses marchés et ses producteurs, toute l’année.'
        ]
      }
    ],
    secondFigure: {
      afterSection: 1,
      image: '/images/actualites/kampot-grappe-poivre-960.webp',
      imageAlt: 'Une grappe de poivre vert encore sur la liane, dans une plantation de Kampot',
      imageWidth: 960,
      imageHeight: 1280,
      imageWidths: [480, 960],
      caption: 'Les grappes de poivre vert, avant la récolte.',
      credit: 'Photo Thalias · CC BY-SA 4.0',
      creditSource: 'https://commons.wikimedia.org/wiki/File:Kampot_Pepper.jpg'
    },
    source: { label: 'Agence Kampuchea Presse, 25 juin 2026', url: 'https://www.akp.gov.kh/post/detail/374030' },
    actions: [
      { label: 'Découvrir le poivre de Kampot', href: '/culture/poivre-de-kampot/' },
      { label: 'Voir la fiche du poivre de Kampot', href: '/ingredients/poivre-de-kampot/' }
    ],
    related: [
      {
        type: 'Carnet',
        title: 'Le poivre de Kampot, de la plantation à la table',
        href: '/culture/poivre-de-kampot/',
        image: '/images/cuisine/kampot-1600.webp',
        imageAlt: 'Grappes de poivre vert de Kampot sur le plant',
        imageWidth: 1600,
        imageHeight: 1067,
        imageWidths: [480, 800, 1200, 1600]
      },
      {
        type: 'Recette',
        title: 'Lok Lak',
        href: '/recettes/lok-lak/',
        image: '/images/cuisine/v19-lok-lak-1440.webp',
        imageAlt: 'Lok Lak au bœuf poivré, crudités, condiment citron vert et riz',
        imageWidth: 1440,
        imageHeight: 960,
        imageWidths: [480, 800, 1200, 1440]
      }
    ]
  },
  {
    slug: 'nouveaux-produits-cambodgiens-proteges',
    title: 'Quatre nouveaux produits cambodgiens protégés par leur origine',
    outlineWord: 'Origine',
    date: '2026-04-03',
    dateLabel: '3 avril 2026',
    intro: 'Le crabe de boue de Koh Kong, la noix de cajou de Kampong Thom, la mangue d’Oddar Meanchey et la soie dorée de Phnom Srok rejoignent la liste des produits protégés du Cambodge.',
    excerpt: 'Le 3 avril 2026, le ministère du Commerce a enregistré quatre nouveaux produits en indication géographique. Le pays en compte désormais douze.',
    seoTitle: 'Quatre nouveaux produits cambodgiens protégés (IG) | Cuisine du Cambodge',
    seoDescription: 'Le 3 avril 2026, le Cambodge a enregistré quatre indications géographiques : crabe de boue de Koh Kong, noix de cajou de Kampong Thom, mangue d’Oddar Meanchey et soie dorée de Phnom Srok.',
    readingTime: '2 min',
    keywords: ['indication géographique', 'Koh Kong', 'crabe de boue', 'noix de cajou', 'Kampong Thom', 'produits cambodgiens'],
    image: '/images/actualites/crabe-boue-960.webp',
    imageAlt: 'Des crabes de boue vivants, les pinces attachées, dans un bac au marché',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'Des crabes de boue vivants, les pinces attachées, prêts pour le marché.',
    imageIsIllustration: false,
    lede: 'Le 3 avril 2026, le ministère du Commerce a enregistré quatre nouveaux produits cambodgiens en indication géographique. Trois viennent de la cuisine. Le quatrième est une soie. Le pays compte désormais douze produits protégés.',
    sections: [
      {
        title: 'Quatre noms rejoignent la liste',
        paragraphs: [
          'Le crabe de boue de Koh Kong vit dans les mangroves de la côte. Sa chair est ferme et douce. La noix de cajou de Kampong Thom est connue pour ses grosses amandes, croquantes, au goût de beurre. La mangue d’Oddar Meanchey a une chair ferme et juteuse, douce avec un peu d’acidité.',
          'La soie dorée de Phnom Srok, dans la province de Banteay Meanchey, ne se mange pas. Elle est tissée à la main, avec des teintures naturelles. Elle rejoint la liste elle aussi.'
        ]
      },
      {
        title: 'Ce que le label protège',
        paragraphs: [
          'Une indication géographique lie un produit à son lieu. Seuls les produits du lieu, faits selon les règles du cahier des charges, peuvent porter le nom.',
          'Pour les producteurs, le label défend le nom et le prix. Un crabe vendu comme « de Koh Kong » doit vraiment venir de Koh Kong. Les copies ne peuvent plus prendre le nom.'
        ]
      },
      {
        title: 'Dans la famille des protégés',
        paragraphs: [
          'Les quatre nouveaux rejoignent des produits déjà connus : le poivre de Kampot, le sucre de palme de Kampong Speu, le sel de Kampot-Kep, le miel sauvage de Mondulkiri ou le prahok de Siem Reap. Certains sont aussi protégés en Europe.',
          'C’est une bonne nouvelle pour les marchés du pays : chaque produit protégé raconte son coin de Cambodge.'
        ]
      }
    ],
    source: { label: 'Agence Kampuchea Presse, 27 avril 2026', url: 'https://www.akp.gov.kh/post/detail/368742' },
    actions: [
      { label: 'Lire le carnet sur le poivre de Kampot', href: '/culture/poivre-de-kampot/' },
      { label: 'Découvrir le sucre de palme de Kampong Speu', href: '/culture/sucre-de-palme-kampong-speu/' }
    ],
    related: [
      {
        type: 'Carnet',
        title: 'Kep, au marché des crabes, entre mer et poivre',
        href: '/culture/kep-marche-crabe-poivre/',
        image: '/images/cuisine/kep-crab-market-1280.webp',
        imageAlt: 'Le marché de Kep et ses visiteurs sous les auvents colorés, au Cambodge',
        imageWidth: 1280,
        imageHeight: 960,
        imageWidths: [480, 800, 1200, 1280]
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
    slug: 'la-plantation-trophee-humanitaire',
    title: 'Une ferme de poivre de Kampot primée à Paris',
    outlineWord: 'Poivre',
    date: '2026-03-03',
    dateLabel: '3 mars 2026',
    intro: 'Le 3 mars 2026, à Paris, La Plantation a reçu le Trophée humanitaire des Français de l’étranger. Une récompense pour une ferme de poivre et pour les familles qui travaillent avec elle.',
    excerpt: 'Le 3 mars 2026, au Quai d’Orsay, Nathalie Chaboche a reçu le Trophée humanitaire pour La Plantation, la ferme de poivre de Kampot fondée en 2013 avec Guy Porré.',
    seoTitle: 'La Plantation (poivre de Kampot) primée à Paris | Cuisine du Cambodge',
    seoDescription: 'Le 3 mars 2026, Nathalie Chaboche a reçu le Trophée humanitaire des Français de l’étranger pour La Plantation, ferme de poivre de Kampot qui travaille avec plus de 200 familles de fermiers.',
    readingTime: '2 min',
    keywords: ['La Plantation', 'poivre de Kampot', 'Trophées des Français de l’étranger', 'Nathalie Chaboche', 'Quai d’Orsay'],
    image: '/images/actualites/la-plantation-rangs-960.webp',
    imageAlt: 'Les rangs de poivriers de La Plantation, couverts de feuilles de palmier pour les protéger du soleil',
    imageWidth: 960,
    imageHeight: 1280,
    imageWidths: [480, 960],
    imageCaption: 'Les poivriers de La Plantation, protégés du soleil par des feuilles de palmier.',
    imageIsIllustration: false,
    lede: 'Le 3 mars 2026, à Paris, dans les salons du Quai d’Orsay, Nathalie Chaboche a reçu le Trophée humanitaire des Français de l’étranger. La récompense distingue La Plantation, la ferme de poivre qu’elle a fondée à Kampot avec Guy Porré.',
    sections: [
      {
        title: 'Une cérémonie au Quai d’Orsay',
        paragraphs: [
          'Les Trophées des Français de l’étranger sont organisés par Lepetitjournal.com. Chaque année, ils distinguent des Français installés hors de France. Pour cette 14e édition, six lauréats ont été choisis parmi quelque 800 candidatures.',
          'Le trophée humanitaire revient à Nathalie Chaboche, distinguée pour son engagement au Cambodge.'
        ]
      },
      {
        title: 'Une ferme créée en 2013',
        paragraphs: [
          'Nathalie Chaboche et Guy Porré forment un couple franco-belge. En 2013, ils ont quitté leurs carrières à Paris et à Londres pour cultiver le poivre de Kampot, près du lac Secret, entre Kampot et Kep.',
          'La ferme produit du poivre protégé par l’indication géographique, et d’autres épices. Elle ouvre aussi ses portes aux visiteurs.'
        ]
      },
      {
        title: 'Le poivre, et les gens autour',
        paragraphs: [
          'La Plantation travaille avec plus de 200 familles de fermiers partenaires de la région. Pour elles, ce sont des revenus réguliers. La ferme soutient aussi l’école des enfants du village, par son association.',
          'Le trophée récompense ce travail-là : un poivre d’exception, et les gens qui le font vivre.'
        ]
      }
    ],
    source: { label: 'Français dans le monde, mars 2026', url: 'https://francaisdanslemonde.fr/episode/des-francais-de-letranger-recompenses-au-quai-dorsay/' },
    actions: [
      { label: 'Lire le carnet sur le poivre de Kampot', href: '/culture/poivre-de-kampot/' },
      { label: 'Voir la recette du lok lak', href: '/recettes/lok-lak/' }
    ],
    related: [
      {
        type: 'Recette',
        title: 'Lok Lak',
        href: '/recettes/lok-lak/',
        image: '/images/cuisine/v19-lok-lak-1440.webp',
        imageAlt: 'Lok Lak au bœuf poivré, crudités, condiment citron vert et riz',
        imageWidth: 1440,
        imageHeight: 960,
        imageWidths: [480, 800, 1200, 1440]
      },
      {
        type: 'Carnet',
        title: 'Le poivre de Kampot, de la plantation à la table',
        href: '/culture/poivre-de-kampot/',
        image: '/images/cuisine/kampot-1600.webp',
        imageAlt: 'Grappes de poivre vert de Kampot sur le plant',
        imageWidth: 1600,
        imageHeight: 1067,
        imageWidths: [480, 800, 1200, 1600]
      }
    ]
  }
];


/** Actualités triées de la plus récente à la plus ancienne, pour l'index et le sitemap. */
export const actualitesSorted: Actualite[] = [...actualites].sort((a, b) => b.date.localeCompare(a.date));
