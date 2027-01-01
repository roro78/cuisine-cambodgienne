export interface RecipeIngredient {
  quantity?: number;
  unit?: string;
  name: string;
  note?: string;
  group?: string;
  scalable?: boolean;
}

export interface RecipeStep {
  title: string;
  text: string;
  duration?: string;
  cue?: string;
  mistake?: string;
}

export interface RecipeFaq {
  question: string;
  answer: string;
}

export interface Recipe {
  slug: string;
  title: string;
  khmerName?: string;
  intro: string;
  description: string;
  seoTitle?: string;
  seoDescription?: string;
  context: string;
  beforeYouStart?: string;
  prepHeading?: string;
  servingTip?: string;
  servingHeading?: string;
  baseServings: number;
  servingsLabel?: string;
  prepTime: string;
  cookTime: string;
  difficulty: 'Facile' | 'Intermédiaire' | 'Avancé';
  category: 'Plat principal' | 'Soupe' | 'Street food' | 'Dessert' | 'Base aromatique' | 'Accompagnement';
  moment?: string;
  location?: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  keyPoints?: string[];
  notes?: string[];
  substitutions?: string[];
  equipment?: string[];
  faqs?: RecipeFaq[];
  relatedIngredients?: string[];
  glossarySlugs?: string[];
  tags: string[];
  image?: string;
  /** Optional separately approved social artwork; never changes the recipe hero. */
  socialImage?: string;
  socialImageLayout?: 'portrait';
  /** Recorded only after the Nems-style recipe card is visually approved against current quantities. */
  socialImageTemplate?: 'fiche-recette-v1';
  socialImageRecipeFingerprint?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageWidths?: number[];
  visualTone?: 'river' | 'market' | 'pepper' | 'coconut' | 'herbs' | 'fire' | 'rice' | 'sunset';
}

export const recipes: Recipe[] = [
  {
    slug: 'amok-trey',
    title: 'Amok Trey',
    khmerName: 'អាម៉ុកត្រី',
    intro: 'Un poisson tendre, du lait de coco et un kroeung très parfumé, cuits doucement à la vapeur.',
    description: 'Une recette d’amok de poisson accessible, crémeuse et parfumée, avec des repères simples pour réussir la cuisson vapeur.',
    seoTitle: 'Amok trey : poisson vapeur au lait de coco et kroeung | Cuisine du Cambodge',
    seoDescription: 'L’amok, plat emblématique du Cambodge : poisson tendre cuit à la vapeur dans le lait de coco et le kroeung jaune. 55 min, pour 4 personnes, pas à pas.',
    context: 'L’amok varie selon les familles. Ici, on cherche surtout une texture souple et crémeuse, avec un poisson qui reste tendre et bien parfumé.',
    beforeYouStart: 'Préparez les ramequins et le panier vapeur avant de mélanger la base. Rectifiez l’assaisonnement tant que la préparation ne contient ni œufs ni poisson crus.',
    prepHeading: 'Préparer la vapeur avant le mélange',
    servingTip: 'Servez chaud avec du riz jasmin et les herbes fraîches ajoutées au dernier moment. Vérifiez que le poisson et les œufs sont complètement cuits.',
    servingHeading: 'Du riz chaud et un amok bien parfumé',
    baseServings: 4,
    prepTime: '30 min',
    cookTime: '25 min',
    difficulty: 'Intermédiaire',
    category: 'Plat principal',
    moment: 'Repas à partager',
    ingredients: [
      { quantity: 600, unit: 'g', name: 'poisson blanc ferme', group: 'Base' },
      { quantity: 250, unit: 'ml', name: 'lait de coco', group: 'Base' },
      { quantity: 3, unit: 'c. à soupe', name: 'kroeung jaune', group: 'Base' },
      { quantity: 2, name: 'œufs', group: 'Base' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Assaisonnement' },
      { quantity: 1, unit: 'c. à café', name: 'sucre de palme', group: 'Assaisonnement' },
      { quantity: 2, name: 'feuilles de combava, sans nervure, finement émincées', group: 'Finition', scalable: false },
      { quantity: 8, name: 'feuilles de basilic thaï ou asiatique', group: 'Finition', scalable: false }
    ],
    steps: [
      { title: 'Préparer la base', text: 'Réservez 1 c. à soupe des 250 ml de lait de coco pour la finition. Dans un saladier, mélangez le reste du lait de coco avec les 3 c. à soupe de kroeung jaune jusqu’à obtenir une base homogène.', cue: 'La base doit être lisse, très parfumée et sans gros morceaux fibreux.' },
      { title: 'Assaisonner', text: 'Ajoutez la sauce de poisson et le sucre, mélangez puis goûtez pour rectifier l’assaisonnement. Incorporez ensuite les œufs battus. Ne goûtez plus la préparation après l’ajout des œufs crus ni après celui du poisson cru.', mistake: 'Ne goûtez jamais la préparation après avoir ajouté les œufs ou le poisson crus.' },
      { title: 'Ajouter le poisson', text: 'Coupez le poisson en morceaux réguliers puis incorporez-le délicatement.', cue: 'Les morceaux doivent rester entiers et bien enrobés.' },
      { title: 'Cuire doucement', text: 'Versez le mélange avec les morceaux de poisson dans quatre ramequins. Placez-les dans un panier vapeur au-dessus d’une eau frémissante, couvrez et laissez cuire 18 à 25 minutes. Vérifiez que les œufs sont pris et que le poisson est entièrement cuit.', duration: '18–25 min', cue: 'Le centre doit être pris mais encore souple.', mistake: 'Une vapeur trop forte resserre la texture et dessèche le poisson.' },
      { title: 'Finir et servir', text: 'Hors du feu, répartissez les feuilles de combava sans nervure, très finement ciselées, et les feuilles de basilic thaï ou asiatique. Ajoutez la cuillerée de lait de coco réservée, puis servez avec du riz.' }
    ],
    keyPoints: ['Cuisson douce', 'Rectifier l’assaisonnement avant les œufs et le poisson crus', 'Vérifier une cuisson complète avant de servir'],
    substitutions: ['À défaut de sucre de palme, utilisez un peu de sucre roux.', 'Un basilic doux peut dépanner si le basilic asiatique est introuvable.'],
    equipment: ['Panier vapeur ou grande casserole avec grille', '4 ramequins'],
    faqs: [
      { question: 'Pourquoi mon amok devient-il sec ?', answer: 'La cuisson est probablement trop forte ou trop longue. Privilégiez une vapeur douce, mais vérifiez que le poisson et les œufs sont complètement cuits avant de servir. Si nécessaire, poursuivez la cuisson.' },
      { question: 'Peut-on préparer la base à l’avance ?', answer: 'Oui. La base aromatique peut être préparée quelques heures à l’avance et gardée au frais.' }
    ],
    relatedIngredients: ['kroeung'],
    glossarySlugs: ['amok', 'kroeung', 'combava', 'lait-de-coco', 'sucre-de-palme'],
    tags: ['poisson', 'coco', 'classique', 'vapeur'],
    image: '/images/cuisine/v19-amok-trey-1440.webp',
    imageAlt: "Amok Trey au poisson et lait de coco dans une feuille de bananier, avec du riz",
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'river'
  },
  {
    slug: 'lok-lak',
    title: 'Lok Lak',
    intro: 'Du bœuf saisi à feu vif, du poivre fraîchement moulu et un condiment au citron vert.',
    description: 'Un lok lak rapide et gourmand, avec du bœuf bien doré et un condiment vif au citron vert et au poivre.',
    seoTitle: 'Lok lak : bœuf sauté cambodgien au poivre de Kampot | Cuisine du Cambodge',
    seoDescription: 'La vraie recette du lok lak : bœuf saisi au wok, tuk meric au poivre de Kampot et citron vert, riz et crudités. 30 min, facile, pour 4 personnes.',
    context: 'C’est une bonne recette pour débuter : peu d’ingrédients, une poêle très chaude et quelques repères faciles à observer.',
    beforeYouStart: 'Lavez les crudités et préparez le condiment citron-poivre avant de chauffer la poêle : la viande devra être servie dès qu’elle est cuite.',
    prepHeading: 'Tout préparer avant la première saisie',
    servingTip: 'Apportez le bœuf bien chaud, avec les crudités fraîches et le condiment à part pour que chacun dose l’acidité.',
    servingHeading: 'Le citron et le poivre à côté du bœuf',
    baseServings: 4,
    prepTime: '20 min',
    cookTime: '10 min',
    difficulty: 'Facile',
    category: 'Plat principal',
    moment: 'Dîner rapide',
    ingredients: [
      { quantity: 600, unit: 'g', name: 'bœuf tendre', group: 'Bœuf' },
      { quantity: 2, unit: 'c. à soupe', name: 'sauce soja', group: 'Marinade' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce d’huître', group: 'Marinade' },
      { quantity: 1, unit: 'c. à café', name: 'sucre', group: 'Marinade' },
      { quantity: 1, name: 'gousse d’ail', group: 'Marinade' },
      { quantity: 2, name: 'citrons verts', group: 'Condiment' },
      { quantity: 2, unit: 'c. à café', name: 'poivre noir de Kampot fraîchement moulu', group: 'Condiment' },
      { name: '1 tomate, ½ concombre et 4 feuilles de salade', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Tout préparer avant la poêle', text: 'Coupez le bœuf en cubes réguliers. Hachez la gousse d’ail, puis mélangez dans un bol les 2 c. à soupe de sauce soja, la sauce d’huître, le sucre et l’ail : gardez cette marinade à part pour la fin de cuisson. Coupez la tomate et le demi-concombre, puis lavez et égouttez les feuilles de salade.', cue: 'Quand la poêle chauffe, tout doit déjà être à portée de main.' },
      { title: 'Préparer le condiment', text: 'Pressez les deux citrons verts. Mélangez leur jus avec les 2 c. à café de poivre noir de Kampot fraîchement moulu, dans un petit bol à servir séparément.', cue: 'Il doit être franchement acidulé et poivré.' },
      { title: 'Saisir le bœuf', text: 'Faites chauffer la poêle très fort puis saisissez le bœuf en deux fournées.', duration: '2–3 min par fournée', cue: 'La viande colore rapidement sans baigner dans son jus.', mistake: 'Surcharger la poêle fait chuter la température et la viande bouillit.' },
      { title: 'Glacer rapidement', text: 'Quand tous les morceaux de bœuf sont saisis, réunissez-les dans la poêle. Versez le mélange sauce soja, sauce d’huître, sucre et ail préparé au début ; remuez quelques secondes pour bien enrober la viande.', cue: 'La sauce enrobe le bœuf sans former une grande quantité de jus dans la poêle.' },
      { title: 'Servir immédiatement', text: 'Servez avec crudités et condiment citron-poivre.' }
    ],
    keyPoints: ['Poêle très chaude', 'Deux petites fournées', 'Sauce seulement en fin de cuisson'],
    substitutions: ['Une bonne sauce soja classique convient.', 'Un poivre noir fraîchement moulu fonctionne si vous n’avez pas de poivre de Kampot.'],
    equipment: ['Grande poêle ou wok'],
    faqs: [
      { question: 'Pourquoi le bœuf rend-il de l’eau ?', answer: 'La poêle n’est pas assez chaude ou elle est trop chargée. Cuisez en petites quantités.' },
      { question: 'Puis-je préparer la marinade à l’avance ?', answer: 'Oui, mais évitez de laisser le bœuf mariner trop longtemps pour qu’il garde une texture agréable à la cuisson.' }
    ],
    relatedIngredients: ['poivre-de-kampot'],
    glossarySlugs: ['poivre-de-kampot', 'lok-lak'],
    tags: ['bœuf', 'rapide', 'poivre', 'citron vert'],
    image: '/images/cuisine/v19-lok-lak-1440.webp',
    imageAlt: "Lok Lak au bœuf poivré, crudités, condiment citron vert et riz",
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'fire'
  },
  {
    slug: 'kroeung-jaune',
    socialImage: '/images/social/recettes/kroeung-jaune-fiche-v2.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: 'e8c72e9e6efd982efad96711993c1250c99efeb986d5849b940443b60a2b6407',
    title: 'Kroeung jaune',
    intro: 'Une pâte aromatique de citronnelle, galanga, curcuma et combava.',
    description: 'Une pâte fraîche de citronnelle, galanga, curcuma et combava, préparée au mortier pour libérer tout le parfum des aromates.',
    context: 'Il existe plusieurs sortes de kroeung. Cette version, bien jaune grâce au curcuma, est idéale pour apprendre le geste du mortier.',
    beforeYouStart: 'Préparez tous les aromates en petits morceaux et gardez une spatule à portée de main pour ramener la pâte au centre du mortier.',
    prepHeading: 'Au mortier, tout commence par la coupe',
    servingTip: 'Cette pâte sert à parfumer d’autres préparations, notamment l’amok. Ce n’est pas un plat à servir seul.',
    servingHeading: 'Une pâte pour parfumer la suite',
    baseServings: 1,
    servingsLabel: 'petit pot',
    prepTime: '25 min',
    cookTime: '0 min',
    difficulty: 'Intermédiaire',
    category: 'Base aromatique',
    moment: 'Préparation de base',
    ingredients: [
      { quantity: 4, name: 'tiges de citronnelle' },
      { quantity: 30, unit: 'g', name: 'galanga' },
      { quantity: 20, unit: 'g', name: 'curcuma frais' },
      { quantity: 1, unit: 'c. à café', name: 'zeste de combava' },
      { quantity: 3, name: 'gousses d’ail' },
      { quantity: 2, name: 'échalotes' }
    ],
    steps: [
      { title: 'Émincer très finement', text: 'Ôtez les couches externes dures de la citronnelle et gardez la partie tendre. Pelez galanga, curcuma, ail et échalotes, puis coupez-les très finement. Prélevez 1 c. à café de zeste vert du combava sans la partie blanche amère.', cue: 'Plus la coupe est fine, moins le mortier devra lutter contre les fibres.' },
      { title: 'Commencer par les fibres', text: 'Pilez d’abord citronnelle et galanga.', duration: '5–8 min' },
      { title: 'Ajouter le reste', text: 'Ajoutez le curcuma émincé, le zeste de combava, l’ail et les échalotes, petit à petit, en pilant entre chaque ajout jusqu’à former une pâte souple et très parfumée.', cue: 'La pâte devient humide, compacte et très parfumée.' },
      { title: 'Finir la texture', text: 'Continuez jusqu’à ne presque plus sentir de gros morceaux sous le pilon.', cue: 'La pâte se tient et les longues fibres deviennent difficiles à distinguer.' }
    ],
    keyPoints: ['Couper fin avant de piler', 'Commencer par les ingrédients les plus fibreux'],
    notes: [
      'Version prête à l’emploi, revenue à l’huile — pour 4 à 6 personnes, préparation 20 minutes, cuisson 2 minutes. Même base d’aromates que la pâte fraîche ci-dessus, mais finie à la poêle dans l’huile : c’est sous cette forme toute prête qu’on l’utilise, par exemple dans les galettes de poisson à la citronnelle.',
      'Pour cette version : 150 g de tiges de citronnelle, 5 feuilles de citron kaffir dont on enlève la tige centrale, 50 g de galanga, 50 g de curcuma, 50 g d’échalotes, 2 gousses d’ail et 3 cuillères à soupe d’huile.',
      'Taillez finement la citronnelle, épluchez et coupez très finement le galanga, le curcuma, l’ail et les échalotes, puis pilez le tout au mortier ou mixez-le. Faites chauffer l’huile dans une poêle et faites-y revenir la pâte 2 minutes, sans arrêter de remuer.'
    ],
    substitutions: ['Un petit mixeur peut dépanner : mixez par impulsions sans ajouter beaucoup d’eau.'],
    equipment: ['Mortier et pilon ou petit mixeur'],
    faqs: [
      { question: 'Pourquoi mon kroeung reste-t-il fibreux ?', answer: 'Les morceaux de citronnelle et galanga sont probablement trop gros. Émincez-les plus finement avant de piler.' }
    ],
    relatedIngredients: ['kroeung'],
    glossarySlugs: ['kroeung', 'citronnelle', 'combava', 'galanga', 'curcuma'],
    tags: ['base', 'aromates', 'citronnelle', 'curcuma'],
    image: '/images/cuisine/kroeung-1600.webp',
    imageAlt: 'Kroeung cambodgien et aromates',
    imageWidth: 5184,
    imageHeight: 3456,
    imageWidths: [480, 800, 1200, 1600],
    visualTone: 'herbs'
  },
  {
    slug: 'bai-sach-chrouk',
    title: 'Bai Sach Chrouk',
    intro: 'Du porc bien caramélisé, du riz chaud et des pickles croquants : un petit-déjeuner cambodgien simple et généreux.',
    description: 'Une version facile à faire à la maison, avec une marinade douce-salée et du porc bien doré sur les bords.',
    seoTitle: 'Bai sach chrouk : porc grillé et riz, le petit-déjeuner khmer | Cuisine du Cambodge',
    seoDescription: 'Porc mariné douce-salé, bien doré sur les bords, servi sur riz chaud avec pickles de carotte et concombre. 45 min, facile, pour 4 personnes.',
    context: 'Le plaisir vient du contraste entre le porc chaud et caramélisé, le riz moelleux et les légumes frais et acidulés.',
    beforeYouStart: 'Profitez du temps de marinade pour lancer le riz et préparer les légumes croquants : tout pourra arriver chaud à table.',
    prepHeading: 'Le riz cuit pendant la marinade',
    servingTip: 'Disposez les fines tranches de porc sur le riz fumant, avec les pickles bien frais à côté pour apporter du contraste.',
    servingHeading: 'Du porc caramélisé et des pickles frais',
    baseServings: 4,
    prepTime: '25 min',
    cookTime: '20 min',
    difficulty: 'Facile',
    category: 'Plat principal',
    moment: 'Petit-déjeuner ou déjeuner',
    ingredients: [
      { quantity: 600, unit: 'g', name: 'échine ou filet de porc en tranches fines', group: 'Porc' },
      { quantity: 2, unit: 'c. à soupe', name: 'sauce soja', group: 'Marinade' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Marinade' },
      { quantity: 1, unit: 'c. à soupe', name: 'sucre roux', group: 'Marinade' },
      { quantity: 2, name: 'gousses d’ail', group: 'Marinade' },
      { quantity: 320, unit: 'g', name: 'riz jasmin cru', group: 'Service' },
      { quantity: 200, unit: 'g', name: 'pickles égouttés de concombre et de carotte, préparés à l’avance', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Mariner le porc', text: 'Hachez les 2 gousses d’ail. Dans un saladier, mélangez la sauce soja, la sauce de poisson, le sucre roux et l’ail, puis enrobez les 600 g de tranches fines de porc. Couvrez, placez au réfrigérateur et laissez mariner au moins 15 minutes.', duration: '15 min minimum', cue: 'Les tranches sont enrobées d’une fine couche de marinade.' },
      { title: 'Cuire le riz', text: 'Rincez les 320 g de riz jasmin cru à l’eau froide, puis faites-le cuire avec la quantité d’eau indiquée sur l’emballage. Égouttez les pickles de carotte et de concombre pendant la cuisson.' },
      { title: 'Caraméliser', text: 'Grillez ou poêlez le porc à feu vif jusqu’à obtenir des bords bien colorés.', cue: 'Les bords doivent légèrement caraméliser.', mistake: 'Une poêle tiède donne un porc pâle et humide.' },
      { title: 'Assembler', text: 'Répartissez le riz jasmin chaud dans quatre assiettes. Déposez le porc entièrement cuit et caramélisé dessus, puis ajoutez les 200 g de pickles égouttés sur le côté.' }
    ],
    keyPoints: ['Tranches fines', 'Cuisson vive', 'Toujours ajouter une note fraîche et acidulée'],
    substitutions: ['Le filet de porc fonctionne, mais surveillez davantage la cuisson pour éviter qu’il sèche.'],
    equipment: ['Poêle, plancha ou gril'],
    faqs: [{ question: 'Peut-on préparer le porc la veille ?', answer: 'Oui, vous pouvez le mariner la veille et le cuire au dernier moment.' }],
    tags: ['porc', 'riz', 'facile', 'petit-déjeuner'],
    image: '/images/cuisine/v19-bai-sach-chrouk-1440.webp',
    imageAlt: "Bai Sach Chrouk, porc grillé sur riz et pickles, dans une cantine en plein air",
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'rice'
  },
  {
    slug: 'kuy-teav',
    socialImage: '/images/social/recettes/kuy-teav-fiche-v2.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: '25daf4804b2d21e760991d09258a9f3708dd9c2f3e0de0b5e587c6684322977e',
    title: 'Kuy Teav',
    intro: 'Un grand bol de bouillon chaud, de nouilles de riz, de porc et d’herbes fraîches à ajouter au dernier moment.',
    description: 'Une version accessible du kuy teav, avec un bouillon léger, des nouilles de riz et beaucoup de garnitures fraîches.',
    seoTitle: 'Kuy teav : soupe cambodgienne de nouilles de riz au bouillon léger | Cuisine du Cambodge',
    seoDescription: 'La soupe de Phnom Penh : bouillon clair, nouilles de riz et garnitures fraîches à ajouter à table. 1 h 15, pour 4 personnes, expliquée pas à pas.',
    context: 'Le bol se termine à table : chacun ajoute les herbes, le citron vert et les condiments selon ses envies.',
    beforeYouStart: 'Préparez les herbes, le citron vert et les bols pendant que le bouillon frémit. Gardez les nouilles à part jusqu’au dernier moment.',
    prepHeading: 'Garder les herbes à part',
    servingTip: 'Versez le bouillon très chaud sur les nouilles et le porc entièrement cuit, puis laissez chacun ajouter herbes et citron vert.',
    servingHeading: 'Un bol que chacun termine à son goût',
    baseServings: 4,
    prepTime: '30 min',
    cookTime: '45 min',
    difficulty: 'Intermédiaire',
    category: 'Soupe',
    moment: 'Petit-déjeuner ou déjeuner',
    ingredients: [
      { quantity: 1.4, unit: 'l', name: 'bouillon de volaille ou de porc, peu salé (maison ou prêt à l’emploi)', group: 'Bouillon' },
      { quantity: 300, unit: 'g', name: 'nouilles de riz', group: 'Bol' },
      { quantity: 300, unit: 'g', name: 'porc haché ou émincé', group: 'Garniture' },
      { quantity: 2, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Bouillon' },
      { quantity: 1, unit: 'c. à café', name: 'sucre', group: 'Bouillon' },
      { name: '1 petite botte de coriandre, 2 ciboules et 100 g de pousses de soja', group: 'Finition', scalable: false },
      { quantity: 2, name: 'citrons verts', group: 'Finition' }
    ],
    steps: [
      { title: 'Assaisonner le bouillon', text: 'Versez 1,4 l de bouillon de volaille ou de porc peu salé dans une casserole (maison ou prêt à l’emploi). Ajoutez les 2 c. à soupe de sauce de poisson et la cuillerée à café de sucre. Portez à petit frémissement sans laisser réduire fortement.', cue: 'Le bouillon doit être savoureux mais rester clair et léger.' },
      { title: 'Cuire la garniture', text: 'Ajoutez les 300 g de porc haché ou émincé au bouillon frémissant, en séparant bien les morceaux, et faites-les cuire complètement. Retirez le porc avec une écumoire et réservez-le au chaud.', cue: 'Le porc doit être entièrement cuit avant d’être réparti dans les bols.' },
      { title: 'Cuire les nouilles', text: 'Faites cuire les 300 g de nouilles de riz dans une autre casserole en suivant la durée indiquée sur le paquet. Égouttez immédiatement et répartissez-les dans quatre bols.', mistake: 'Les laisser attendre dans l’eau chaude les rend molles.' },
      { title: 'Dresser les bols', text: 'Répartissez nouilles et porc, puis versez le bouillon brûlant.' },
      { title: 'Finir à table', text: 'Rincez les pousses de soja et la coriandre, puis émincez la coriandre et les deux ciboules. Coupez les deux citrons verts en quartiers. Répartissez les pousses, la coriandre, la ciboule et les quartiers de citron autour des bols pour que chacun les ajoute à son goût.' }
    ],
    keyPoints: ['Bouillon frémissant, pas bouillant à gros bouillons', 'Nouilles cuites à part', 'Herbes ajoutées au dernier moment'],
    substitutions: ['Un bon bouillon maison ou peu salé du commerce convient pour commencer.'],
    equipment: ['Grande casserole', 'Passoire'],
    faqs: [{ question: 'Pourquoi mes nouilles deviennent-elles molles ?', answer: 'Elles ont trop attendu dans l’eau chaude. Cuisez-les juste avant de dresser les bols.' }],
    tags: ['soupe', 'nouilles', 'bouillon', 'street food'],
    image: '/images/cuisine/v18-kuy-teav.webp',
    imageAlt: 'Kuy Teav, soupe de nouilles khmère servie avec des tranches de viande et de la coriandre',
    imageWidth: 717,
    imageHeight: 724,
    visualTone: 'river'
  },
  {
    slug: 'num-banh-chok',
    title: 'Num Banh Chok',
    intro: 'Des nouilles de riz souples, une sauce chaude au poisson et au kroeung, et une belle poignée d’herbes fraîches.',
    description: 'Une version accessible du num banh chok, avec une sauce parfumée au kroeung et beaucoup d’herbes et de crudités au moment de servir.',
    seoTitle: 'Num banh chok : nouilles de riz au kroeung et herbes fraîches | Cuisine du Cambodge',
    seoDescription: 'Le plat du matin au Cambodge : nouilles de riz, sauce au kroeung jaune et au poisson, herbes et crudités à volonté. 1 h 10, pour 4 personnes.',
    context: 'Le plaisir vient du contraste entre nouilles souples, sauce chaude et garnitures très fraîches.',
    beforeYouStart: 'Lavez et égouttez les herbes et les légumes avant de préparer la sauce ; ces garnitures resteront fraîches jusqu’au service.',
    prepHeading: 'La fraîcheur se prépare d’abord',
    servingTip: 'Versez la sauce chaude au poisson bien cuit sur les nouilles, puis terminez avec les herbes et les crudités pour garder leur croquant.',
    servingHeading: 'La sauce chaude, les herbes à la fin',
    baseServings: 4,
    prepTime: '35 min',
    cookTime: '35 min',
    difficulty: 'Intermédiaire',
    category: 'Plat principal',
    moment: 'Déjeuner',
    ingredients: [
      { quantity: 350, unit: 'g', name: 'nouilles de riz', group: 'Nouilles' },
      { quantity: 400, unit: 'g', name: 'poisson blanc', group: 'Sauce' },
      { quantity: 400, unit: 'ml', name: 'lait de coco', group: 'Sauce' },
      { quantity: 2, unit: 'c. à soupe', name: 'kroeung jaune', group: 'Sauce' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Sauce' },
      { name: '½ concombre, 100 g de haricots verts fins et 1 poignée de menthe ou basilic asiatique', group: 'Garniture', scalable: false }
    ],
    steps: [
      { title: 'Cuire le poisson', text: 'Plongez les 400 g de poisson blanc dans une casserole d’eau à petit frémissement, sans forte ébullition, jusqu’à ce qu’il soit entièrement cuit. Égouttez-le, retirez les éventuelles arêtes et émiettez-le à la fourchette.', cue: 'Le poisson est complètement cuit et se défait facilement en morceaux.' },
      { title: 'Préparer la sauce', text: 'Dans une casserole, faites chauffer doucement les 2 c. à soupe de kroeung jaune en remuant pendant une minute. Versez ensuite les 400 ml de lait de coco et ajoutez le poisson cuit émietté ; laissez chauffer à petit feu.' },
      { title: 'Ajuster', text: 'Ajoutez la cuillerée à soupe de sauce de poisson. Si la sauce au coco est trop épaisse, détendez-la avec 1 ou 2 c. à soupe d’eau chaude, sans la transformer en soupe.', cue: 'La sauce doit napper sans être trop épaisse.' },
      { title: 'Préparer les nouilles', text: 'Cuisez les 350 g de nouilles de riz selon les indications du paquet, puis égouttez-les et rincez-les brièvement à l’eau fraîche pour stopper la cuisson.' },
      { title: 'Servir avec beaucoup de fraîcheur', text: 'Blanchissez les 100 g de haricots verts fins dans l’eau bouillante jusqu’à ce qu’ils soient tendres, puis rafraîchissez-les et égouttez-les. Émincez le demi-concombre et lavez les feuilles de menthe ou de basilic. Répartissez les nouilles dans les bols, versez la sauce chaude au poisson et ajoutez les légumes et les herbes.' }
    ],
    keyPoints: ['Sauce parfumée mais fluide', 'Garnitures très fraîches'],
    substitutions: ['Vous pouvez utiliser des herbes faciles à trouver : coriandre, menthe, basilic.'],
    equipment: ['Casserole', 'Grande passoire'],
    faqs: [{ question: 'La sauce peut-elle être préparée à l’avance ?', answer: 'Oui. Réchauffez-la doucement et préparez les nouilles au dernier moment.' }],
    tags: ['nouilles', 'poisson', 'herbes', 'classique'],
    image: '/images/cuisine/v19-num-banh-chok-1440.webp',
    imageAlt: "Num Banh Chok aux nouilles de riz, sauce au poisson et herbes fraîches au marché",
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'herbs'
  },
  {
    slug: 'num-pang',
    title: 'Num Pang',
    intro: 'Une petite baguette croustillante, une garniture généreuse, des pickles et beaucoup d’herbes fraîches.',
    description: 'Un sandwich cambodgien frais et croustillant, garni de viande, de pickles et de coriandre.',
    context: 'Pour qu’il soit vraiment bon, il faut garder le pain croustillant, les pickles bien égouttés et les herbes fraîches jusqu’au dernier moment.',
    beforeYouStart: 'Égouttez soigneusement les pickles, préparez la coriandre et la sauce, puis réchauffez les baguettes juste avant de garnir.',
    prepHeading: 'Des pickles bien égouttés',
    servingTip: 'Servez aussitôt après le dressage : la croûte reste croustillante et les légumes conservent leur fraîcheur.',
    servingHeading: 'Un sandwich à croquer sans attendre',
    baseServings: 4,
    prepTime: '20 min',
    cookTime: '10 min',
    difficulty: 'Facile',
    category: 'Street food',
    moment: 'Déjeuner rapide',
    ingredients: [
      { quantity: 4, name: 'petites baguettes', group: 'Pain' },
      { quantity: 400, unit: 'g', name: 'porc rôti ou poulet grillé', group: 'Garniture' },
      { quantity: 2, unit: 'c. à soupe', name: 'mayonnaise', group: 'Sauce' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce soja', group: 'Sauce' },
      { quantity: 200, unit: 'g', name: 'pickles égouttés de carotte et concombre, préparés à l’avance', group: 'Fraîcheur', scalable: false },
      { name: '6 brins de coriandre fraîche', group: 'Fraîcheur', scalable: false },
      { quantity: 1, name: 'piment frais', group: 'Option', scalable: false }
    ],
    steps: [
      { title: 'Réchauffer le pain', text: 'Passez les baguettes quelques minutes au four pour retrouver une croûte nette.' },
      { title: 'Préparer la garniture', text: 'Émincez le porc rôti ou le poulet grillé déjà cuit et réchauffez-le jusqu’à ce qu’il soit bien chaud. Dans un petit bol, mélangez les 2 c. à soupe de mayonnaise et la cuillerée à soupe de sauce soja.' },
      { title: 'Monter sans détremper', text: 'Ouvrez les quatre petites baguettes dans la longueur. Tartinez la mie de sauce mayonnaise-soja, ajoutez la viande chaude, puis les 200 g de pickles de carotte et de concombre soigneusement égouttés.', cue: 'La mie reste légère et la croûte craquante.', mistake: 'Des pickles trop humides ramollissent le pain.' },
      { title: 'Finir aux herbes', text: 'Lavez et effeuillez les six brins de coriandre. Ajoutez-les aux sandwiches et, si vous aimez les plats relevés, quelques fines rondelles du piment frais.' }
    ],
    keyPoints: ['Pain chaud', 'Pickles bien égouttés', 'Herbes au dernier moment'],
    substitutions: ['Poulet grillé, porc rôti ou tofu ferme fonctionnent très bien.'],
    equipment: ['Four ou grille-pain'],
    faqs: [{ question: 'Peut-on préparer les sandwichs à l’avance ?', answer: 'Mieux vaut préparer les éléments à l’avance et assembler juste avant de manger.' }],
    tags: ['street food', 'rapide', 'sandwich', 'porc'],
    image: '/images/cuisine/v18-num-pang.webp',
    imageAlt: 'Num Pang, sandwich cambodgien garni de viande, crudités et coriandre',
    imageWidth: 710,
    imageHeight: 724,
    visualTone: 'market'
  },
  {
    slug: 'samlor-machu',
    title: 'Samlor Machu',
    intro: 'Une soupe légère, acidulée et parfumée, agréable à servir avec du riz et des herbes fraîches.',
    description: 'Une soupe cambodgienne acidulée, facile à ajuster en goûtant le bouillon au fur et à mesure.',
    seoTitle: 'Samlor machu : la soupe acidulée cambodgienne, pas à pas | Cuisine du Cambodge',
    seoDescription: 'Une soupe cambodgienne acidulée qui s’équilibre en goûtant le bouillon au fur et à mesure, avec légumes et herbes fraîches. 50 min, pour 4 personnes.',
    context: 'Ajoutez le tamarin petit à petit et goûtez entre chaque ajout : la soupe doit rester fraîche et agréable, jamais agressive.',
    beforeYouStart: 'Diluez le tamarin dans un petit bol et gardez un peu de bouillon nature pour corriger l’acidité si nécessaire.',
    prepHeading: 'Le tamarin à portée de main',
    servingTip: 'Servez la soupe bien chaude avec du riz. Attendez que le poisson ou le poulet soit entièrement cuit avant de goûter pour ajuster le bouillon.',
    servingHeading: 'Une soupe acidulée avec du riz',
    baseServings: 4,
    prepTime: '20 min',
    cookTime: '30 min',
    difficulty: 'Facile',
    category: 'Soupe',
    moment: 'Repas familial',
    ingredients: [
      { quantity: 1.2, unit: 'l', name: 'bouillon de volaille ou de légumes peu salé (maison ou prêt à l’emploi)', group: 'Bouillon' },
      { quantity: 400, unit: 'g', name: 'poisson ou poulet', group: 'Garniture' },
      { quantity: 2, unit: 'c. à soupe', name: 'jus de tamarin filtré', note: 'pulpe détendue dans de l’eau tiède puis passée au tamis, ou concentré dilué', group: 'Acidité' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Assaisonnement' },
      { quantity: 1, unit: 'c. à café', name: 'sucre', group: 'Assaisonnement' },
      { name: '2 tomates en quartiers et 150 g d’ananas frais en dés (ou 250 g de courgette)', group: 'Garniture', scalable: false },
      { name: '1 petite poignée de coriandre fraîche ou de basilic asiatique', group: 'Finition', scalable: false }
    ],
    steps: [
      { title: 'Faire frémir le bouillon', text: 'Versez 1,2 l de bouillon de volaille ou de légumes peu salé dans une casserole. Un bouillon maison filtré convient, tout comme un bouillon prêt à l’emploi dilué s’il est très concentré. Chauffez jusqu’à un petit frémissement.' },
      { title: 'Cuire la garniture', text: 'Découpez les 400 g de poisson ou de poulet en morceaux réguliers et mettez-les dans le bouillon frémissant. Ajoutez les quartiers de tomate et les dés d’ananas, ou la courgette coupée en petits dés. Faites cuire à petit feu jusqu’à cuisson complète du poisson ou du poulet et des légumes.', cue: 'Le poisson ou le poulet doit être complètement cuit avant de goûter et de corriger le bouillon.' },
      { title: 'Ajouter le tamarin petit à petit', text: 'Quand le poisson ou le poulet et les légumes sont cuits, ajoutez le tamarin en plusieurs fois et goûtez le bouillon entre chaque ajout.', cue: 'La soupe doit être acidulée et fraîche, sans devenir trop forte.' },
      { title: 'Équilibrer', text: 'Après avoir vérifié que le poisson ou le poulet est complètement cuit, ajoutez la cuillerée à soupe de sauce de poisson et la cuillerée à café de sucre. Mélangez et ajustez seulement après dégustation du bouillon cuit.' },
      { title: 'Finir aux herbes', text: 'Coupez le feu, lavez puis ciselez la coriandre ou le basilic asiatique, et ajoutez cette poignée d’herbes juste avant de servir.' }
    ],
    keyPoints: ['Ajouter le tamarin progressivement', 'Goûter à chaque correction'],
    substitutions: ['Le citron vert peut compléter l’acidité, mais le tamarin donne une rondeur différente.'],
    equipment: ['Grande casserole'],
    faqs: [{ question: 'Ma soupe est trop acide, que faire ?', answer: 'Ajoutez un peu de bouillon puis corrigez avec une petite quantité de sucre et de sauce de poisson.' }],
    relatedIngredients: ['tamarin'],
    tags: ['soupe', 'tamarin', 'poisson', 'familial'],
    image: '/images/cuisine/v18-samlor-machu.webp',
    imageAlt: 'Samlor Machu, soupe cambodgienne acidulée au poisson, ananas, tomate et herbes',
    imageWidth: 717,
    imageHeight: 724,
    visualTone: 'sunset'
  },
  {
    slug: 'prahok-ktis',
    socialImage: '/images/social/recettes/prahok-ktis-fiche-v2.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: '31ccaa42c926e07d61288267149cf635edc0230f397b7e7604a876dd4637e5d7',
    title: 'Prahok Ktis',
    intro: 'Porc, lait de coco, kroeung et prahok : une préparation onctueuse et très parfumée à partager avec des légumes frais.',
    description: 'Une version accessible du prahok ktis, adoucie par le lait de coco et servie tiède avec beaucoup de crudités.',
    seoTitle: 'Prahok ktis : prahok crémeux au lait de coco et crudités | Cuisine du Cambodge',
    seoDescription: 'Le prahok adouci par le lait de coco, servi tiède avec un grand plat de crudités à tremper. Un plat de caractère, expliqué simplement. 50 min, pour 4.',
    context: 'Le prahok a beaucoup de caractère. Commencez par une petite quantité et ajustez l’assaisonnement seulement après cuisson complète de la préparation.',
    beforeYouStart: 'Lavez et découpez les crudités avant de démarrer la cuisson ; elles apporteront le croquant qui équilibre cette préparation riche.',
    prepHeading: 'Préparer les crudités en premier',
    servingTip: 'Servez tiède dans un bol entouré de crudités. Ne goûtez et ne rectifiez l’assaisonnement qu’après cuisson complète du porc.',
    servingHeading: 'Un peu de crémeux, beaucoup de croquant',
    baseServings: 4,
    prepTime: '25 min',
    cookTime: '25 min',
    difficulty: 'Intermédiaire',
    category: 'Accompagnement',
    moment: 'Table à partager',
    ingredients: [
      { quantity: 400, unit: 'g', name: 'porc haché', group: 'Base' },
      { quantity: 250, unit: 'ml', name: 'lait de coco', group: 'Base' },
      { quantity: 1, unit: 'c. à soupe', name: 'prahok', group: 'Assaisonnement' },
      { quantity: 1, unit: 'c. à soupe', name: 'kroeung jaune', group: 'Aromates' },
      { quantity: 1, unit: 'c. à café', name: 'sucre de palme ou sucre roux', group: 'Assaisonnement' },
      { quantity: 300, unit: 'g', name: 'crudités au choix : concombre, chou et haricots longs', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Faire revenir les aromates', text: 'Prélevez 2 c. à soupe des 250 ml de lait de coco. Versez-les dans une petite casserole avec la cuillerée à soupe de kroeung jaune et faites chauffer doucement en remuant pour libérer les parfums.' },
      { title: 'Cuire le porc', text: 'Ajoutez le porc haché, émiettez-le finement et poursuivez la cuisson jusqu’à ce qu’il soit complètement cuit.' },
      { title: 'Ajouter le prahok progressivement', text: 'Ajoutez d’abord une partie du prahok et poursuivez la cuisson. Goûtez uniquement lorsque le porc et toute la préparation sont complètement cuits, puis ajustez.', mistake: 'Ne goûtez jamais une préparation contenant du porc cru ou insuffisamment cuit.' },
      { title: 'Ajouter le lait de coco', text: 'Ajoutez la cuillerée à café de sucre de palme (ou sucre roux), puis versez le reste du lait de coco. Remuez et laissez réduire doucement jusqu’à obtenir une sauce épaisse et crémeuse, avec le porc déjà complètement cuit.', cue: 'La préparation reste crémeuse et assez épaisse pour être prise avec un morceau de légume.' },
      { title: 'Servir avec du croquant', text: 'Lavez et coupez environ 300 g de concombre, chou et haricots longs en morceaux à tremper. Servez ces crudités avec la préparation tiède au porc et au prahok.' }
    ],
    keyPoints: ['Prahok ajouté progressivement', 'Toujours servir avec une grande part de légumes frais'],
    substitutions: ['Si vous découvrez le prahok, commencez avec une quantité plus faible et augmentez au prochain essai.'],
    equipment: ['Poêle ou casserole large'],
    faqs: [{ question: 'Le goût est trop fort, comment corriger ?', answer: 'Ajoutez un peu de coco et servez avec davantage de crudités. Évitez de compenser avec beaucoup de sucre.' }],
    relatedIngredients: ['prahok', 'kroeung'],
    tags: ['prahok', 'porc', 'coco', 'partage'],
    image: '/images/cuisine/prahok-1600.webp',
    imageAlt: 'Préparation cambodgienne à base de prahok',
    imageWidth: 1600,
    imageHeight: 2133,
    imageWidths: [480, 800, 1200, 1600],
    visualTone: 'coconut'
  },
  {
    slug: 'chek-ktis',
    socialImage: '/images/social/recettes/chek-ktis-fiche-v2.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: '1287c32b94c87c452249b74d31d282f946a16cfa784d6b49fb753df2fb464892',
    title: 'Chek Ktis',
    intro: 'Bananes, lait de coco et une pointe de sel : un dessert très simple à servir tiède.',
    description: 'Un dessert cambodgien accessible à base de bananes et de lait de coco.',
    context: 'Avec peu d’ingrédients, tout se joue sur la cuisson : un coco crémeux, des bananes encore entières et juste assez de sucre.',
    beforeYouStart: 'Choisissez des bananes encore fermes et préparez le lait de coco, le sucre et la casserole avant de couper les fruits.',
    prepHeading: 'Choisir des bananes encore fermes',
    servingTip: 'Servez tiède en petits bols, avec un peu de sésame grillé si vous aimez : les bananes doivent encore tenir en morceaux.',
    servingHeading: 'Le lait de coco, à savourer tiède',
    baseServings: 4,
    prepTime: '10 min',
    cookTime: '15 min',
    difficulty: 'Facile',
    category: 'Dessert',
    moment: 'Dessert ou goûter',
    ingredients: [
      { quantity: 4, name: 'bananes pas trop mûres', group: 'Fruit' },
      { quantity: 400, unit: 'ml', name: 'lait de coco', group: 'Crème' },
      { quantity: 2, unit: 'c. à soupe', name: 'sucre de palme ou sucre roux', group: 'Crème' },
      { quantity: 1, unit: 'pincée', name: 'sel', group: 'Crème', scalable: false },
      { quantity: 1, unit: 'c. à soupe', name: 'graines de sésame grillées, facultatif', group: 'Finition', scalable: false }
    ],
    steps: [
      { title: 'Chauffer le coco', text: 'Versez les 400 ml de lait de coco dans une casserole avec les 2 c. à soupe de sucre de palme ou sucre roux et la pincée de sel. Faites chauffer doucement jusqu’à dissoudre le sucre, sans forte ébullition.', cue: 'De petites bulles apparaissent au bord de la casserole sans gros bouillons.' },
      { title: 'Ajouter les bananes', text: 'Coupez les bananes en gros morceaux puis ajoutez-les.' },
      { title: 'Cuire doucement', text: 'Laissez frémir quelques minutes.', duration: '8–10 min', cue: 'Les bananes doivent être tendres mais garder leur forme.', mistake: 'Une cuisson trop longue transforme les bananes en purée.' },
      { title: 'Servir tiède', text: 'Répartissez les bananes et la crème de lait de coco dans quatre coupes. Saupoudrez facultativement d’une cuillerée à soupe de graines de sésame grillées.' }
    ],
    keyPoints: ['Bananes pas trop mûres', 'Frémissement doux'],
    substitutions: ['Du sucre roux fonctionne très bien si vous n’avez pas de sucre de palme.'],
    equipment: ['Petite casserole'],
    faqs: [{ question: 'Peut-on le servir froid ?', answer: 'Oui, mais la texture du coco est souvent plus agréable tiède.' }],
    tags: ['dessert', 'banane', 'coco', 'facile'],
    image: '/images/cuisine/v17-chek-ktis-960.jpg',
    imageAlt: 'Chek Ktis, bananes tendres servies dans un lait de coco parfumé',
    imageWidth: 960,
    imageHeight: 640,
    visualTone: 'coconut'
  },

  {
    slug: 'samlor-kako',
    socialImage: '/images/social/recettes/samlor-kako-fiche-v2.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: '1d459ffbe14be8396c3eb7c819c642315cd521e1e5037ce3acbbd9997cf0aafa',
    title: 'Samlor Kako',
    khmerName: 'សម្លកកូរ',
    intro: 'Une soupe khmère généreuse où les légumes, le poisson, le riz grillé et les aromates mijotent ensemble.',
    description: 'Samlor Kako : une soupe cambodgienne traditionnelle au poisson, légumes variés, kroeung et riz grillé, expliquée étape par étape.',
    context: 'La composition du samlor kako varie d’une famille à l’autre. Cette version accessible met à l’honneur le poisson, des légumes de saison, la pâte kroeung et le riz grillé qui donne de la tenue au bouillon.',
    beforeYouStart: 'Lavez et découpez tous les légumes avant d’allumer le feu. Gardez le poisson au froid jusqu’au moment de l’incorporer.',
    prepHeading: 'Préparer les légumes avant le bouillon',
    servingTip: 'Servez bien chaud dans de grands bols, avec du riz jasmin. Le poisson doit être entièrement cuit et se détacher facilement.',
    servingHeading: 'Une soupe généreuse à partager',
    baseServings: 4,
    prepTime: '30 min',
    cookTime: '35 min',
    difficulty: 'Intermédiaire',
    category: 'Soupe',
    moment: 'Repas familial',
    ingredients: [
      { quantity: 500, unit: 'g', name: 'poisson blanc ferme sans arêtes, en gros morceaux', group: 'Protéine' },
      { quantity: 250, unit: 'g', name: 'potiron ou courge, en cubes', group: 'Légumes' },
      { quantity: 150, unit: 'g', name: 'haricots longs ou haricots verts', group: 'Légumes' },
      { quantity: 150, unit: 'g', name: 'aubergine asiatique ou aubergine classique', group: 'Légumes' },
      { quantity: 100, unit: 'g', name: 'épinards ou feuilles vertes tendres', group: 'Légumes' },
      { quantity: 3, unit: 'c. à soupe', name: 'kroeung jaune', group: 'Bouillon' },
      { quantity: 2, unit: 'c. à soupe', name: 'riz cru', group: 'Bouillon' },
      { quantity: 1.2, unit: 'l', name: 'eau ou bouillon de volaille ou de légumes non salé', group: 'Bouillon' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson, à ajuster', group: 'Assaisonnement' },
      { name: 'Feuilles de basilic asiatique ou coriandre', group: 'Finition', scalable: false }
    ],
    steps: [
      { title: 'Griller le riz', text: 'Dans une poêle sèche, faites blondir le riz en remuant puis laissez refroidir et réduisez en poudre assez fine.', duration: '5–7 min', cue: 'Le riz sent légèrement la noisette et ne doit pas brûler.', mistake: 'Un riz noirci apporte de l’amertume.' },
      { title: 'Réveiller les aromates', text: 'Faites chauffer le kroeung dans une grande casserole avec quelques cuillerées d’eau pendant une minute.', cue: 'Les aromates parfument la vapeur sans attacher au fond.' },
      { title: 'Préparer le bouillon', text: 'Versez les 1,2 l d’eau ou de bouillon non salé sur le kroeung, puis ajoutez les cubes de potiron ou de courge, les morceaux d’aubergine et les haricots longs coupés en tronçons. Laissez frémir environ 15 minutes.', duration: '15 min', cue: 'Les légumes commencent à s’attendrir mais gardent leur forme.' },
      { title: 'Cuire le poisson', text: 'Ajoutez le poisson, laissez frémir doucement jusqu’à cuisson complète, puis incorporez le riz grillé moulu.', duration: '8–12 min', cue: 'Le poisson est opaque et se détache facilement.', mistake: 'Une forte ébullition casse les morceaux de poisson.' },
      { title: 'Finir les légumes et assaisonner', text: 'Ajoutez les 100 g d’épinards ou de feuilles vertes tendres et laissez cuire encore deux minutes. Versez la cuillerée à soupe de sauce de poisson, remuez puis servez avec les feuilles de basilic asiatique ou la coriandre.', cue: 'Le bouillon est légèrement lié et les légumes restent distincts.' }
    ],
    keyPoints: ['Riz grillé pour lier le bouillon', 'Légumes ajoutés selon leur temps de cuisson', 'Poisson entièrement cuit'],
    substitutions: ['Le potiron peut être remplacé par de la courgette, ajoutée plus tard pour ne pas fondre.', 'Un bouillon de légumes léger convient si vous n’avez pas de bouillon de poisson.'],
    equipment: ['Grande casserole', 'Poêle sèche', 'Mortier ou petit moulin'],
    faqs: [
      { question: 'Peut-on préparer le samlor kako à l’avance ?', answer: 'Oui, préparez le bouillon et les légumes à l’avance, puis cuisez le poisson au dernier moment pour préserver sa texture.' },
      { question: 'Pourquoi ajouter du riz grillé ?', answer: 'Le riz grillé moulu parfume légèrement la soupe et donne de la consistance au bouillon.' }
    ],
    relatedIngredients: ['kroeung', 'citronnelle'],
    tags: ['soupe', 'poisson', 'légumes', 'kroeung', 'repas familial'],
    image: '/images/cuisine/v18-samlor-kako-premium.webp',
    imageAlt: 'Samlor Kako, soupe khmère au poisson, courge, aubergines et légumes verts',
    imageWidth: 1448,
    imageHeight: 1086,
    visualTone: 'herbs'
  },
  {
    slug: 'cha-kroeung',
    socialImage: '/images/social/recettes/cha-kroeung-fiche-v2.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: '9c6ff62d96dcbe81b232ae6fd60610463f9274d0cae5c8d8ee6f5735fd6e1330',
    title: 'Cha Kroeung',
    khmerName: 'ឆាគ្រឿង',
    intro: 'Un sauté khmer vif et parfumé où le kroeung dore autour de fines tranches de poulet et de haricots croquants.',
    description: 'Cha Kroeung : poulet sauté aux aromates khmers, citronnelle, galanga, curcuma et haricots, avec les bons gestes de cuisson.',
    context: 'Cha signifie sauté et kroeung désigne un mélange d’aromates pilés. Cette version au poulet privilégie une poêle bien chaude et une pâte aromatique préparée avant la cuisson.',
    beforeYouStart: 'Émincez le poulet et préparez les haricots. Assaisonnez et mesurez tous les ingrédients avant de chauffer le wok.',
    prepHeading: 'Tout préparer avant de saisir',
    servingTip: 'Servez aussitôt avec du riz jasmin. Le poulet doit être entièrement cuit, sans centre rosé.',
    servingHeading: 'Un sauté chaud et parfumé',
    baseServings: 4,
    prepTime: '25 min',
    cookTime: '15 min',
    difficulty: 'Facile',
    category: 'Plat principal',
    moment: 'Repas rapide',
    ingredients: [
      { quantity: 600, unit: 'g', name: 'blanc ou haut de cuisse de poulet désossé, émincé', group: 'Poulet' },
      { quantity: 4, unit: 'c. à soupe', name: 'kroeung jaune', group: 'Aromates' },
      { quantity: 200, unit: 'g', name: 'haricots longs ou haricots verts', group: 'Légumes' },
      { quantity: 1, name: 'oignon émincé', group: 'Légumes' },
      { quantity: 2, unit: 'c. à soupe', name: 'huile neutre', group: 'Cuisson' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Assaisonnement' },
      { quantity: 1, unit: 'c. à café', name: 'sucre de palme ou sucre roux', group: 'Assaisonnement' },
      { quantity: 2, unit: 'c. à soupe', name: 'eau', group: 'Assaisonnement' },
      { name: 'Feuilles de combava finement ciselées, facultatif', group: 'Finition', scalable: false },
      { quantity: 600, unit: 'g', name: 'riz jasmin déjà cuit, pour accompagner', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Préparer la mise en place', text: 'Coupez les 600 g de poulet désossé en lanières régulières. Équeutez les 200 g de haricots verts et coupez-les en tronçons ; émincez l’oignon. Dans un bol, mélangez sauce de poisson, sucre de palme ou sucre roux et les 2 c. à soupe d’eau.', cue: 'Tous les ingrédients sont prêts : la cuisson sera rapide.' },
      { title: 'Faire parfumer le kroeung', text: 'Chauffez une grande poêle ou un wok avec l’huile, ajoutez le kroeung et remuez brièvement.', duration: '1–2 min', cue: 'La pâte dégage son parfum sans brunir fortement.', mistake: 'Une pâte brûlée devient amère : réduisez le feu si elle accroche.' },
      { title: 'Saisir le poulet', text: 'Ajoutez le poulet en deux fournées si nécessaire et faites sauter jusqu’à ce que la surface soit colorée.', duration: '5–7 min', cue: 'Les morceaux sont saisis sans rendre trop de jus.' },
      { title: 'Ajouter les légumes', text: 'Ajoutez l’oignon et les haricots puis versez le mélange d’assaisonnement. Continuez jusqu’à ce que le poulet soit entièrement cuit.', duration: '5–6 min', cue: 'Les haricots restent légèrement croquants ; aucune chair rosée ne subsiste.' },
      { title: 'Servir', text: 'Parsemez, si vous le souhaitez, de feuilles de combava sans nervure, très finement ciselées. Répartissez le sauté de poulet dans quatre assiettes et servez-le tout de suite avec les 600 g de riz jasmin cuit, réchauffé.', cue: 'La sauce nappe légèrement le poulet sans noyer le sauté.' }
    ],
    keyPoints: ['Kroeung parfumé sans brûler', 'Cuisson vive en petites fournées', 'Poulet entièrement cuit'],
    substitutions: ['Du tofu ferme peut remplacer le poulet : faites-le bien dorer avant de l’enrober de kroeung.', 'Utilisez des haricots verts classiques si les haricots longs sont introuvables.'],
    equipment: ['Wok ou grande poêle', 'Spatule'],
    faqs: [
      { question: 'Faut-il ajouter du lait de coco ?', answer: 'Pas dans cette version sautée : le kroeung, la sauce de poisson et le jus de cuisson suffisent à enrober les ingrédients.' },
      { question: 'Peut-on préparer le kroeung à l’avance ?', answer: 'Oui, la pâte aromatique peut être préparée à l’avance et conservée au frais selon les règles habituelles d’hygiène.' }
    ],
    relatedIngredients: ['kroeung', 'citronnelle', 'galanga'],
    tags: ['poulet', 'sauté', 'kroeung', 'citronnelle', 'facile'],
    image: '/images/cuisine/v18-cha-kroeung-premium.webp',
    imageAlt: 'Cha Kroeung, poulet sauté aux épices khmères, haricots verts et citronnelle',
    imageWidth: 1448,
    imageHeight: 1086,
    visualTone: 'fire'
  },
  {
    slug: 'num-plae-ai',
    title: 'Num Plae Ai',
    khmerName: 'នំផ្លែអាយ',
    intro: 'De petites boulettes de riz gluant au cœur de sucre de palme fondu, roulées dans la noix de coco.',
    description: 'Num Plae Ai : douceur traditionnelle khmère à base de farine de riz gluant, sucre de palme et noix de coco, avec méthode pas à pas.',
    context: 'Ces bouchées très appréciées se préparent avec une pâte souple de riz gluant qui enveloppe un petit morceau de sucre de palme. Cette recette privilégie une petite taille pour une cuisson homogène.',
    beforeYouStart: 'Coupez le sucre de palme en tout petits morceaux, préparez le coco râpé et une grande assiette propre avant de façonner les boulettes.',
    prepHeading: 'Former de petites bouchées régulières',
    servingTip: 'Laissez tiédir quelques minutes : le cœur de sucre peut être très chaud à la sortie de l’eau. Servez le jour même.',
    servingHeading: 'Un cœur fondant sous la noix de coco',
    baseServings: 4,
    servingsLabel: '16 à 20 bouchées',
    prepTime: '25 min',
    cookTime: '10 min',
    difficulty: 'Intermédiaire',
    category: 'Dessert',
    moment: 'Douceurs à partager',
    ingredients: [
      { quantity: 220, unit: 'g', name: 'farine de riz gluant', group: 'Pâte' },
      { quantity: 160, unit: 'ml', name: 'eau tiède environ, à ajuster', group: 'Pâte' },
      { quantity: 1, unit: 'pincée', name: 'sel fin', group: 'Pâte' },
      { quantity: 90, unit: 'g', name: 'sucre de palme en petits morceaux', group: 'Cœur' },
      { quantity: 120, unit: 'g', name: 'noix de coco fraîche râpée ou coco râpé réhydraté', group: 'Enrobage' },
      { name: 'Quelques gouttes d’extrait de pandan, facultatif', group: 'Pâte', scalable: false }
    ],
    steps: [
      { title: 'Pétrir une pâte souple', text: 'Mélangez les 220 g de farine de riz gluant et la pincée de sel. Ajoutez progressivement environ 160 ml d’eau tiède, avec quelques gouttes d’extrait de pandan si vous en utilisez. Pétrissez jusqu’à obtenir une pâte souple qui se roule sans se fissurer.', cue: 'Elle se roule facilement sans coller excessivement.' },
      { title: 'Former les boulettes', text: 'Divisez la pâte en 16 à 20 portions. Aplatissez chaque portion, glissez au centre un petit cube de sucre de palme et refermez parfaitement.', cue: 'Le sucre est totalement enveloppé, sans fissure.', mistake: 'Une fermeture imparfaite laisse fuir le sucre dans l’eau de cuisson.' },
      { title: 'Pocher', text: 'Plongez les boulettes par petites quantités dans une grande casserole d’eau frémissante. Lorsqu’elles remontent à la surface, poursuivez la cuisson 1 à 2 minutes, puis vérifiez sur une boulette que la pâte est cuite à cœur.', duration: '5–7 min par fournée', cue: 'Les boulettes flottent et la pâte paraît cuite et souple.' },
      { title: 'Enrober de coco', text: 'Égouttez les boulettes à l’écumoire. Roulez-les, encore légèrement humides, dans les 120 g de noix de coco fraîche râpée ou de coco râpé préalablement réhydraté.', cue: 'Le coco adhère à une surface encore légèrement humide.' },
      { title: 'Laisser tiédir', text: 'Laissez reposer quelques minutes avant de déguster pour éviter de vous brûler avec le cœur sucré.', cue: 'Les bouchées sont tièdes et se tiennent bien.' }
    ],
    keyPoints: ['Farine de riz gluant, et non farine de riz ordinaire', 'Bien fermer chaque boulette', 'Laisser refroidir le sucre fondu avant de croquer'],
    substitutions: ['Du sucre de canne brun compact peut dépanner, même si le goût sera différent.', 'La noix de coco sèche peut être légèrement humidifiée si elle est trop friable.'],
    equipment: ['Casserole', 'Écumoire', 'Grand saladier'],
    faqs: [
      { question: 'Peut-on utiliser de la farine de riz classique ?', answer: 'Non : seule la farine de riz gluant apporte la texture souple et élastique nécessaire.' },
      { question: 'Pourquoi les boulettes se percent-elles ?', answer: 'La pâte est parfois trop sèche ou le sucre est trop gros. Assouplissez la pâte et formez des boulettes bien fermées.' }
    ],
    tags: ['dessert', 'riz gluant', 'sucre de palme', 'coco', 'bouchées'],
    image: '/images/cuisine/v17-num-plae-ai-641.jpg',
    imageAlt: 'Num Plae Ai, boulettes de riz gluant cambodgiennes roulées dans la noix de coco',
    imageWidth: 641,
    imageHeight: 427,
    visualTone: 'coconut'
  },
  {
    slug: 'nataing',
    title: 'Nataing (Natin), sauce cambodgienne au porc et au coco',
    intro: 'Au Cambodge, le Nataing se partage à l’apéritif. Trempez du pain ou des galettes de riz dans cette sauce crémeuse au porc et au coco, parsemée d’arachides grillées. Cette fiche reprend les proportions et la méthode de notre ancienne recette.',
    description: 'Le Nataing, aussi appelé Natin, est une sauce cambodgienne au porc haché, au lait de coco et aux arachides, à servir avec du pain ou des galettes de riz.',
    context: 'Le Nataing se partage à l’apéritif avec du pain ou des galettes de riz à tremper. Cette fiche reprend les proportions et les sept étapes de notre ancienne recette.',
    beforeYouStart: 'Préparez les aromates et concassez les arachides avant d’allumer le feu.',
    prepHeading: 'Aromates et arachides à portée de main',
    servingTip: 'Répartissez la sauce dans de petits bols et proposez du pain ou des galettes de riz à tremper.',
    servingHeading: 'À tremper et à partager',
    baseServings: 2,
    prepTime: '25 min',
    cookTime: '25 min',
    difficulty: 'Facile',
    category: 'Accompagnement',
    moment: 'Apéritif à partager',
    ingredients: [
      { quantity: 150, unit: 'g', name: 'porc haché' },
      { quantity: 125, unit: 'ml', name: 'crème de coco' },
      { quantity: 250, unit: 'ml', name: 'lait de coco' },
      { quantity: 30, unit: 'g', name: 'arachides concassées' },
      { quantity: 5, name: 'gousses d’ail hachées' },
      { quantity: 4, name: 'échalotes émincées' },
      { name: 'pâte de piment rouge', note: '1 cuillère dans la fiche d’origine, sans taille précisée ; dosez selon sa force.', scalable: false },
      { quantity: 2, unit: 'c. à soupe', name: 'sauce de poisson' },
      { quantity: 1, unit: 'c. à café', name: 'sucre' },
      { quantity: 0.5, unit: 'c. à café', name: 'sel', note: 'repère de la fiche d’origine ; à ajuster après avoir goûté', scalable: false },
      { name: 'un filet d’huile de cuisson', scalable: false }
    ],
    steps: [
      { title: 'Préparer le porc et les arachides', text: 'Préparez le porc haché et concassez les arachides.' },
      { title: 'Griller les arachides', text: 'Faites revenir les arachides 2 minutes dans une poêle à feu moyen, puis réservez-les.' },
      { title: 'Faire revenir le porc', text: 'Versez un peu d’huile dans la poêle et faites revenir le porc 3 minutes à feu moyen en l’émiettant.' },
      { title: 'Ajouter les aromates et la crème', text: 'Ajoutez l’ail, les échalotes, la pâte de piment et la crème de coco. Faites revenir environ 3 minutes.' },
      { title: 'Verser le lait de coco', text: 'Ajoutez le lait de coco, la sauce de poisson et le sucre. Laissez frémir à découvert, en remuant de temps en temps, jusqu’à ce que le porc soit cuit à cœur et que la sauce nappe la cuillère. Goûtez, puis ajoutez du sel seulement si nécessaire.' },
      { title: 'Parsemer d’arachides', text: 'Ajoutez les arachides grillées, retirez du feu et répartissez la sauce dans de petits bols.' },
      { title: 'Servir à l’apéritif', text: 'Servez avec des galettes de riz soufflé, des galettes de riz simples ou du pain, à tremper directement dans la sauce.' }
    ],
    keyPoints: ['Arachides grillées séparément', 'Laissez frémir à découvert jusqu’à ce que la sauce nappe la cuillère.', 'À partager dans de petits bols'],
    notes: ['Contient des arachides et du poisson (sauce de poisson).'],
    glossarySlugs: ['lait-de-coco'],
    tags: ['porc', 'coco', 'arachides', 'apéritif'],
    image: '/images/cuisine/nataing-original.jpg',
    imageAlt: 'Nataing, sauce cambodgienne au porc et au coco, photographiée pour Cuisine du Cambodge',
    imageWidth: 720,
    imageHeight: 444,
    visualTone: 'coconut'
  },
  {
    slug: 'nems-cambodgiens',
    title: 'Nems cambodgiens',
    khmerName: 'ចៃយ៉',
    intro: 'Des rouleaux bien dorés et croustillants, une farce au porc parfumée au poivre de Kampot, servis avec beaucoup d’herbes fraîches.',
    description: 'Les cha yaw, les nems du Cambodge : une farce crue de porc, crevettes séchées, taro et vermicelles de soja, roulée dans des galettes de riz et frite en une seule fois, comme sur les marchés.',
    seoTitle: 'Nems cambodgiens (cha yaw) : la recette des marchés | Cuisine du Cambodge',
    seoDescription: 'Les cha yaw, nems du Cambodge : farce crue de porc, taro et vermicelles, roulés dans des galettes de riz et frits une seule fois. Environ 20 nems, 1 h.',
    context: 'Nés dans la communauté sino-cambodgienne, les cha yaw sont devenus un classique des marchés et des plats à partager. La farce se roule crue, ce qui les rend plus légers que beaucoup d’autres nems frits, et l’assaisonnement se fait à la sauce de poisson, pas à la sauce soja.',
    beforeYouStart: 'Préparez la sauce et lavez les herbes pendant que les vermicelles trempent : une fois les nems roulés, on passe directement à la friture.',
    prepHeading: 'La sauce et les herbes d’abord',
    servingTip: 'Servez les nems dès leur sortie de l’huile, avec la sauce. La façon la plus fraîche de les manger, très courante aujourd’hui : enrouler chaque nem dans une feuille de salade avec des herbes, puis le tremper dans la sauce.',
    servingHeading: 'Enroulés dans la salade, trempés dans la sauce',
    baseServings: 4,
    servingsLabel: 'environ 20 nems',
    prepTime: '40 min',
    cookTime: '20 min',
    difficulty: 'Intermédiaire',
    category: 'Street food',
    moment: 'Apéritif ou repas à partager',
    ingredients: [
      { quantity: 300, unit: 'g', name: 'porc haché', group: 'Farce' },
      { quantity: 50, unit: 'g', name: 'vermicelles de soja', group: 'Farce' },
      { quantity: 100, unit: 'g', name: 'taro râpé', group: 'Farce' },
      { quantity: 1, name: 'carotte râpée', group: 'Farce' },
      { quantity: 2, name: 'gousses d’ail hachées', group: 'Farce' },
      { quantity: 3, name: 'petites échalotes finement hachées', group: 'Farce' },
      { quantity: 10, unit: 'g', name: 'crevettes séchées', note: 'trempées 15 minutes, égouttées et hachées', group: 'Farce' },
      { quantity: 1, unit: 'c. à café', name: 'poivre de Kampot moulu', group: 'Farce' },
      { quantity: 2, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Farce' },
      { quantity: 1, unit: 'c. à café', name: 'sucre de palme', group: 'Farce' },
      { quantity: 1, unit: 'c. à café', name: 'sel', group: 'Farce' },
      { quantity: 20, name: 'galettes de riz', group: 'Roulage' },
      { name: 'Huile de friture, en quantité suffisante pour un bain', group: 'Cuisson', scalable: false },
      { quantity: 3, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Sauce' },
      { quantity: 3, unit: 'c. à soupe', name: 'eau', group: 'Sauce' },
      { quantity: 1, unit: 'c. à soupe', name: 'sucre', group: 'Sauce' },
      { quantity: 1, name: 'citron vert, pour son jus', group: 'Sauce' },
      { quantity: 1, name: 'gousse d’ail hachée', group: 'Sauce' },
      { name: '1 petit piment frais émincé et 1 c. à soupe de cacahuètes grillées pilées', group: 'Sauce', scalable: false },
      { name: 'Feuilles de salade, menthe et basilic thaï, lavés et égouttés', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Préparer les vermicelles', text: 'Faites tremper les vermicelles de soja 10 minutes dans l’eau tiède, égouttez-les bien puis coupez-les en petits tronçons aux ciseaux. Faites tremper les crevettes séchées 15 minutes dans l’eau, égouttez-les et hachez-les.', duration: '10 min', cue: 'Les vermicelles sont souples et faciles à mélanger à la farce.' },
      { title: 'Mélanger la farce', text: 'Dans un grand saladier, mettez le porc haché, les vermicelles, le taro râpé, la carotte râpée, l’ail haché, les échalotes et les crevettes séchées. Ajoutez le poivre de Kampot moulu, la sauce de poisson, le sucre de palme et le sel, puis mélangez bien, jusqu’à obtenir une farce homogène et parfumée.', mistake: 'Ne goûtez jamais la farce crue : faites frire une petite cuillerée de farce dans un peu d’huile, goûtez-la une fois cuite, puis rectifiez l’assaisonnement.' },
      { title: 'Préparer la sauce', text: 'Mélangez la sauce de poisson, l’eau et le sucre jusqu’à ce que le sucre soit dissous. Ajoutez le jus du citron vert, l’ail haché, le piment émincé et les cacahuètes pilées. Réservez la sauce dans un bol.', cue: 'La sauce doit être claire, bien équilibrée entre le salé, le sucré et l’acidité.' },
      { title: 'Rouler les nems', text: 'Trempez une galette de riz quelques secondes dans l’eau tiède, juste pour la ramollir, puis posez-la sur un linge propre. Déposez une cuillère de farce près du bord, rabattez les côtés et roulez bien serré. Recommencez avec les 20 galettes de riz.', mistake: 'Une galette trop trempée se déchire au roulage et éclate dans l’huile.' },
      { title: 'Frire les nems', text: 'Faites chauffer l’huile de friture à 170–180 °C. Plongez les nems par petites fournées et faites-les frire 5 à 7 minutes, jusqu’à ce qu’ils soient bien dorés et que la farce soit cuite à cœur. Égouttez-les sur du papier absorbant.', duration: '5–7 min par fournée', cue: 'La galette est bien dorée, ferme et croustillante.' },
      { title: 'Servir avec les herbes', text: 'Disposez les nems chauds sur les feuilles de salade, avec la menthe et le basilic thaï. À table, chacun enroule un nem dans une feuille de salade avec des herbes, puis le trempe dans la sauce.' }
    ],
    keyPoints: ['La farce se roule crue, comme au Cambodge', 'Une seule friture, en petites fournées', 'Vérifier l’assaisonnement sur un morceau de farce cuit, jamais cru'],
    substitutions: ['Le daikon râpé peut remplacer le taro, bien essoré avant le mélange.', 'Des feuilles de brick ou des galettes de blé peuvent dépanner, mais la galette de riz donne le croustillant d’origine.'],
    equipment: ['Grande poêle profonde, wok ou friteuse', 'Linge propre', 'Papier absorbant'],
    faqs: [
      { question: 'Pourquoi mes nems éclatent-ils dans l’huile ?', answer: 'La galette était trop ramollie, le rouleau pas assez serré, ou l’huile trop chaude. Trempez brièvement, roulez ferme et gardez l’huile entre 170 et 180 °C.' },
      { question: 'Peut-on préparer les nems à l’avance ?', answer: 'Oui, roulez-les puis gardez-les au réfrigérateur, bien séparés, et friez-les au dernier moment. On peut aussi les congeler crus et les frire sans les décongeler, en prolongeant un peu la cuisson.' }
    ],
    relatedIngredients: ['poivre-de-kampot'],
    glossarySlugs: ['poivre-de-kampot', 'sauce-poisson', 'basilic-asiatique'],
    tags: ['porc', 'friture', 'street food', 'partage', 'poivre'],
    image: '/images/cuisine/v20-nems-cambodgiens-1440.webp',
    imageAlt: 'Nems cambodgiens dorés sur une feuille de bananier, avec salade, herbes fraîches et sauce aux cacahuètes',
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'market'
  },
  {
    slug: 'num-krok',
    title: 'Num Krok',
    khmerName: 'នំគ្រក',
    intro: 'De petites galettes de riz au lait de coco, dorées et croustillantes à l’extérieur, fondantes à l’intérieur, parsemées de ciboule.',
    description: 'Le num krok, en-cas des rues cambodgiennes : une pâte de farine de riz et de lait de coco, cuite dans une poêle en fonte à alvéoles.',
    seoTitle: 'Num krok : galettes de riz au lait de coco croustillantes | Cuisine du Cambodge',
    seoDescription: 'L’en-cas des rues cambodgiennes : petites galettes de riz au lait de coco, dorées et croustillantes dehors, fondantes dedans. Environ 20 galettes, 35 min.',
    context: 'On les achète tout chauds sur les marchés, dès leur sortie de la poêle. Traditionnellement, on assemble deux demi-galettes l’une contre l’autre pour former une petite boule, à tremper dans une sauce douce.',
    beforeYouStart: 'Préparez la pâte en premier et laissez-la reposer : pendant ce temps, ciselez la ciboule et faites chauffer la poêle.',
    prepHeading: 'La pâte repose, la poêle chauffe',
    servingTip: 'Servez les num krok tout de suite, bien chauds : en refroidissant, ils perdent le contraste entre le bord croustillant et le cœur fondant.',
    servingHeading: 'Tout chauds, dès la sortie de la poêle',
    baseServings: 4,
    servingsLabel: 'environ 20 galettes',
    prepTime: '15 min',
    cookTime: '20 min',
    difficulty: 'Intermédiaire',
    category: 'Street food',
    moment: 'En-cas ou goûter',
    ingredients: [
      { quantity: 250, unit: 'g', name: 'farine de riz', group: 'Pâte' },
      { quantity: 400, unit: 'ml', name: 'lait de coco', group: 'Pâte' },
      { quantity: 200, unit: 'ml', name: 'eau', group: 'Pâte' },
      { quantity: 2, unit: 'c. à soupe', name: 'sucre de palme', group: 'Pâte' },
      { quantity: 0.5, unit: 'c. à café', name: 'sel', group: 'Pâte' },
      { quantity: 1, name: 'botte de ciboule finement ciselée', group: 'Pâte' },
      { name: 'Huile neutre, pour graisser les alvéoles', group: 'Cuisson', scalable: false }
    ],
    steps: [
      { title: 'Préparer la pâte', text: 'Dans un saladier, versez la farine de riz, le sucre de palme et le sel. Ajoutez le lait de coco et l’eau petit à petit en fouettant, jusqu’à obtenir une pâte fluide, un peu plus liquide qu’une pâte à crêpes. Laissez reposer 20 minutes.', duration: '20 min de repos', cue: 'La pâte est fluide et sans grumeaux.' },
      { title: 'Chauffer la poêle', text: 'Faites chauffer la poêle à alvéoles à feu moyen. Graissez chaque alvéole avec un peu d’huile neutre, à l’aide d’un papier absorbant ou d’un pinceau.', cue: 'Une goutte de pâte grésille doucement au contact de la fonte.' },
      { title: 'Verser et parsemer', text: 'Versez la pâte dans les alvéoles bien chaudes, jusqu’au bord. Parsemez aussitôt chaque galette de ciboule ciselée.', cue: 'La ciboule reste verte et bien répartie à la surface.' },
      { title: 'Cuire à couvert', text: 'Couvrez et laissez cuire 3 à 4 minutes : les bords deviennent dorés et croustillants, fins comme une dentelle, et le centre reste tendre et fondant.', duration: '3–4 min', mistake: 'Un feu trop fort colore les bords avant que le centre ait pris.' },
      { title: 'Assembler deux par deux', text: 'Démoulez délicatement les demi-galettes à la cuillère. Assemblez-en deux l’une contre l’autre pour former une petite boule, comme le veut la tradition.', cue: 'Les deux moitiés tiennent ensemble grâce à leur cœur encore tendre.' },
      { title: 'Servir tout chaud', text: 'Servez immédiatement, bien chauds. Au Cambodge, on les accompagne souvent d’une sauce douce à la sauce de poisson : sauce de poisson, eau, sucre et ail, le tout mélangé jusqu’à ce que le sucre soit dissous.' }
    ],
    keyPoints: ['Pâte reposée 20 minutes', 'Poêle bien chaude avant de verser', 'Servir dès la sortie de la poêle'],
    notes: ['Dans la version de la cheffe cambodgienne Rotanak Ros (Chef Nak), chaque galette reçoit, avant la cuisson à couvert, une cuillerée de crème de coco sucrée : 415 ml de crème de coco, 50 g de sucre et 2 c. à soupe de fécule de tapioca, bien mélangés.'],
    substitutions: ['À défaut de poêle à alvéoles, une poêle à blinis ou à takoyaki donne un résultat proche.', 'La partie verte des cébettes remplace très bien la ciboule.'],
    equipment: ['Poêle en fonte à alvéoles (ou poêle à blinis)', 'Fouet', 'Couvercle'],
    faqs: [
      { question: 'Pourquoi mes galettes attachent-elles ?', answer: 'La poêle n’était pas assez chaude ou pas assez graissée. Laissez-la bien chauffer et huilez chaque alvéole entre les fournées.' },
      { question: 'Peut-on les réchauffer ?', answer: 'Oui, quelques minutes dans la poêle chaude ou au four, mais elles sont bien meilleures juste après la cuisson.' }
    ],
    glossarySlugs: ['lait-de-coco'],
    tags: ['coco', 'street food', 'galettes', 'ciboule'],
    image: '/images/cuisine/v20-num-krok-1440.webp',
    imageAlt: 'Num Krok dorés dans leur poêle en fonte à alvéoles, parsemés de ciboule, avec des galettes sur une feuille de bananier',
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'coconut'
  },
  {
    slug: 'curry-poulet-khmer',
    title: 'Curry de poulet khmer au lait de coco et au tamarin',
    intro: 'Un curry familial parfumé au lait de coco, dont le poulet marine d’abord au tamarin : une recette historique du site, réécrite et clarifiée pour être cuisinée chez soi aujourd’hui.',
    description: 'Curry cambodgien au poulet, lait de coco, citronnelle, galanga et tamarin : ingrédients précis et préparation étape par étape.',
    seoTitle: 'Curry de poulet khmer au lait de coco et tamarin | Cuisine du Cambodge',
    seoDescription: 'Curry cambodgien au poulet, lait de coco, citronnelle, galanga et tamarin : ingrédients précis, étapes détaillées. 1 h 20, pour 4 à 5 personnes.',
    context: 'Cette recette figurait sur l’ancienne version de Cuisine du Cambodge. Elle se distingue du samlor kari des fêtes, souvent garni de pommes de terre ou de patate douce : ici, le poulet marine dans le jus de tamarin, qui parfume la chair avant la cuisson douce au lait de coco.',
    beforeYouStart: 'Lancez la marinade au tamarin en premier : pendant les 30 minutes de repos du poulet, vous aurez le temps de préparer la pâte aromatique.',
    prepHeading: 'La marinade d’abord, la pâte ensuite',
    servingTip: 'Servez le curry bien chaud avec du riz jasmin, en veillant à ce que chaque part reçoive de la sauce et des morceaux de poulet cuits à cœur.',
    servingHeading: 'Du riz jasmin et une sauce nappante',
    baseServings: 4,
    servingsLabel: '4 à 5 personnes',
    prepTime: '35 min',
    cookTime: '45 min',
    difficulty: 'Intermédiaire',
    category: 'Plat principal',
    moment: 'Repas familial',
    ingredients: [
      { quantity: 1, name: 'poulet d’environ 1,2 à 1,5 kg, découpé en morceaux', group: 'Poulet' },
      { quantity: 4, unit: 'c. à soupe', name: 'jus de tamarin filtré', note: 'sans noyaux ni fibres', group: 'Poulet' },
      { quantity: 8, name: 'petites échalotes pelées', group: 'Pâte aromatique' },
      { quantity: 4, name: 'gousses d’ail pelées', group: 'Pâte aromatique' },
      { quantity: 1, name: 'tige de citronnelle, partie tendre émincée', group: 'Pâte aromatique' },
      { quantity: 4, unit: 'cm', name: 'galanga pelé, en fines lamelles', group: 'Pâte aromatique' },
      { quantity: 4, unit: 'cm', name: 'gingembre frais pelé, en fines lamelles', group: 'Pâte aromatique' },
      { quantity: 2, unit: 'cm', name: 'curcuma frais pelé', note: 'ou 1 c. à café de curcuma en poudre', group: 'Pâte aromatique' },
      { quantity: 2, unit: 'c. à café', name: 'graines de coriandre légèrement torréfiées', group: 'Pâte aromatique' },
      { quantity: 1, name: 'petit piment rouge épépiné', note: 'facultatif, à doser selon le goût', group: 'Pâte aromatique' },
      { quantity: 400, unit: 'ml', name: 'lait de coco non sucré', group: 'Cuisson' },
      { quantity: 2, name: 'feuilles de combava, sans leur nervure centrale', group: 'Cuisson' },
      { quantity: 1, unit: 'c. à café', name: 'sel fin', note: 'à rectifier en fin de cuisson', group: 'Cuisson' },
      { quantity: 1, name: 'feuille de curcuma', note: 'facultative, si disponible', group: 'Cuisson', scalable: false },
      { name: 'Riz jasmin cuit, pour servir', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Faire mariner le poulet', text: 'Déposez les morceaux de poulet dans un plat. Versez les quatre cuillères à soupe de jus de tamarin filtré, mélangez, couvrez puis laissez reposer 30 minutes au réfrigérateur.', duration: '30 min de marinade', mistake: 'Ne réutilisez pas la marinade crue comme sauce de service : elle a été en contact avec le poulet cru.' },
      { title: 'Préparer la pâte aromatique', text: 'Émincez la partie tendre de la citronnelle, les échalotes, le galanga, le gingembre et le curcuma. Pilez ou mixez-les avec l’ail, les graines de coriandre torréfiées et le piment facultatif. Ajoutez deux cuillères à soupe du lait de coco prélevées sur les 400 ml si la pâte est trop sèche.', cue: 'La pâte doit être épaisse, régulière et très parfumée.' },
      { title: 'Développer les parfums', text: 'Dans une cocotte, faites chauffer la pâte aromatique à feu moyen-doux pendant deux à trois minutes, en remuant et en ajoutant une cuillerée d’eau si elle attache. Incorporez les feuilles de combava, la feuille de curcuma facultative et le reste du lait de coco, puis laissez mijoter dix minutes à découvert.', duration: '10 min' },
      { title: 'Cuire doucement le curry', text: 'Ajoutez les morceaux de poulet avec leur marinade et le sel. Couvrez partiellement, puis laissez cuire doucement 30 à 35 minutes en remuant de temps en temps.', duration: '30–35 min', cue: 'La chair doit être cuite à cœur : 74 °C dans la partie la plus épaisse, sans toucher l’os, et plus aucune trace rosée.' },
      { title: 'Ajuster et servir', text: 'Goûtez la sauce uniquement lorsque le poulet est entièrement cuit. Rectifiez le sel et, au besoin, détendez avec un peu d’eau chaude. Servez avec le riz jasmin : la sauce doit rester parfumée et nappante, sans bouillir fortement.' }
    ],
    keyPoints: ['Marinade au tamarin de 30 minutes', 'Pâte aromatique pilée ou mixée finement', 'Cuisson douce, sans faire bouillir le lait de coco'],
    notes: [
      'La recette d’époque ne précisait pas le volume de lait de coco : 400 ml constitue une adaptation culinaire et non une transcription littérale.',
      'Une version ancienne utilisait six à huit piments rouges : celle-ci commence plus doucement, avec la possibilité d’en rajouter.',
      'Les versions familiales actuelles du samlor kari ajoutent souvent pommes de terre, patate douce et oignon, et assaisonnent aussi de sauce de poisson et de sucre de palme. Cette fiche conserve le profil de la recette historique, sans ces légumes.',
      'L’ail, présent dans tous les kroeung documentés, ne figurait pas dans la liste ancienne : il est rétabli ici dans la pâte aromatique.'
    ],
    substitutions: ['À défaut de curcuma frais, une cuillère à café de curcuma en poudre suffit.', 'La feuille de curcuma est facultative : les feuilles de combava portent l’essentiel du parfum d’agrumes.'],
    equipment: ['Cocotte ou grand wok', 'Mortier ou mixeur'],
    faqs: [
      { question: 'Pourquoi mariner le poulet au tamarin ?', answer: 'C’est la signature de cette recette historique : le tamarin parfume la chair et apporte une légère acidité qui équilibre le lait de coco. La marinade ne se réutilise pas en sauce, car elle a été en contact avec le poulet cru.' },
      { question: 'Puis-je ajouter des légumes ?', answer: 'Oui : beaucoup de familles ajoutent pommes de terre, patate douce et oignon au samlor kari. Ajoutez-les après le poulet et prolongez la cuisson jusqu’à ce qu’ils soient tendres, avec un peu d’eau si la sauce épaissit trop.' }
    ],
    relatedIngredients: ['tamarin', 'kroeung'],
    glossarySlugs: ['kroeung', 'tamarin', 'combava', 'galanga', 'curcuma', 'lait-de-coco'],
    tags: ['poulet', 'coco', 'curry', 'kroeung', 'classique'],
    image: '/images/cuisine/v21-curry-poulet-khmer-1440.webp',
    imageAlt: 'Curry de poulet khmer au lait de coco doré et feuilles de combava, servi dans un bol rustique avec du riz jasmin',
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'coconut'
  },
  {
    slug: 'nom-krob-totim',
    title: 'Nom Krob Totim : châtaignes d’eau et perles de tapioca au coco',
    intro: 'Des cubes croquants de châtaigne d’eau, enveloppés d’une fine couche translucide de tapioca, servis dans un lait de coco sucré et très frais.',
    description: 'Dessert Nom Krob Totim : châtaignes d’eau enrobées de fécule de tapioca, lait de coco et glace pilée. Recette expliquée pas à pas.',
    context: 'Cette recette est une adaptation explicite de la préparation citée en 2017 sur le Routard, à propos de l’ancien site. Elle joue sur le contraste entre le croquant de la châtaigne d’eau, le moelleux de l’enrobage de tapioca et la fraîcheur du lait de coco glacé.',
    beforeYouStart: 'Préparez un grand bol d’eau froide et la glace pilée avant de pocher les cubes : une fois enrobés de tapioca, ils cuisent en quelques minutes et le dressage enchaîne aussitôt.',
    prepHeading: 'Tout préparer avant le pochage',
    servingTip: 'Servez dès le dressage, dans des coupes bien froides : la glace fond vite et le contraste entre le croquant et le frais disparaît si l’on attend.',
    servingHeading: 'Des coupes bien froides, servies aussitôt',
    baseServings: 4,
    servingsLabel: '4 petites coupes',
    prepTime: '25 min',
    cookTime: '10 min',
    difficulty: 'Facile',
    category: 'Dessert',
    moment: 'Dessert frais',
    ingredients: [
      { quantity: 120, unit: 'g', name: 'châtaignes d’eau fraîches ou en conserve, rincées et égouttées', group: 'Les cubes' },
      { quantity: 70, unit: 'g', name: 'fécule de tapioca', note: 'farine de tapioca, et non perles déjà formées', group: 'Les cubes' },
      { name: 'Quelques gouttes de colorant alimentaire rouge', note: 'facultatif', group: 'Les cubes', scalable: false },
      { name: 'Eau, en quantité suffisante pour pocher les cubes', group: 'Les cubes', scalable: false },
      { quantity: 200, unit: 'ml', name: 'lait de coco non sucré', group: 'Lait de coco sucré' },
      { quantity: 200, unit: 'ml', name: 'eau, pour le sirop', group: 'Lait de coco sucré' },
      { quantity: 70, unit: 'g', name: 'sucre', note: 'à adapter au goût', group: 'Lait de coco sucré' },
      { quantity: 1, unit: 'pincée', name: 'sel', group: 'Lait de coco sucré' },
      { name: 'Glace pilée, à ajouter au moment du service', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Découper les châtaignes d’eau', text: 'Égouttez et rincez les châtaignes d’eau si elles sont en conserve. Coupez-les en petits cubes réguliers d’environ un centimètre. Elles doivent rester croquantes.' },
      { title: 'Colorer si souhaité', text: 'Mettez les cubes dans un bol avec un peu d’eau froide et quelques gouttes de colorant rouge alimentaire. Mélangez et laissez reposer dix minutes, puis égouttez soigneusement. Sans colorant, la recette fonctionne aussi.', duration: '10 min' },
      { title: 'Enrober de tapioca', text: 'Versez la fécule de tapioca dans une assiette creuse. Roulez les cubes égouttés dedans pour les recouvrir de tous côtés. Secouez délicatement l’excédent : il faut une pellicule régulière, pas de gros paquets de farine.', cue: 'Chaque cube est blanc et sec en surface, sans paquet de fécule.' },
      { title: 'Pocher les perles', text: 'Faites bouillir une casserole d’eau. Plongez les cubes en plusieurs petites fournées pour éviter qu’ils ne collent. Lorsqu’ils remontent et que leur enrobage est devenu translucide, poursuivez une à deux minutes, puis transférez-les à l’écumoire dans un bol d’eau froide et égouttez.', duration: '1–2 min par fournée', mistake: 'Des cubes pochés tous ensemble collent entre eux et cuisent de façon inégale.' },
      { title: 'Préparer le lait de coco sucré', text: 'Portez les 200 ml d’eau du sirop avec les 70 g de sucre à un léger frémissement jusqu’à dissolution complète. Hors du feu, incorporez les 200 ml de lait de coco et la pincée de sel. Laissez refroidir et réfrigérez avant le service.' },
      { title: 'Dresser juste avant dégustation', text: 'Répartissez les cubes de châtaignes d’eau enrobés de tapioca dans quatre coupes. Versez le lait de coco sucré bien froid et ajoutez un peu de glace pilée. Servez immédiatement pour garder le contraste entre le croquant et le frais.' }
    ],
    keyPoints: ['Cubes réguliers d’environ un centimètre', 'Enrobage fin et régulier, sans paquets de fécule', 'Service immédiat, sur glace pilée'],
    notes: [
      'Ne confondez pas ce dessert avec les boulettes de riz gluant Num Plae Ai : les ingrédients et la texture sont différents.',
      'La préparation de 2017 prévoyait deux châtaignes d’eau et davantage de sucre ; les quantités sont rééquilibrées ici pour quatre coupes réellement servables.',
      'Le dessert possède des variantes dans plusieurs cuisines d’Asie du Sud-Est ; il ne faut pas lui attribuer une origine cambodgienne exclusive sans preuve.'
    ],
    substitutions: ['Une feuille de pandan nouée, infusée dans le sirop chaud puis retirée, parfume délicatement le lait de coco : c’est la variante la plus courante de ce dessert.', 'Le jus de betterave ou de grenade colore les cubes en rouge sans colorant alimentaire.'],
    equipment: ['Écumoire', 'Passoire fine', '4 petites coupes'],
    faqs: [
      { question: 'Pourquoi mes cubes deviennent-ils pâteux ?', answer: 'L’enrobage était trop épais ou le pochage trop long. Secouez bien l’excédent de fécule et sortez les cubes une à deux minutes après leur remontée, dès que l’enrobage est translucide.' },
      { question: 'Peut-on préparer le dessert à l’avance ?', answer: 'Préparez le lait de coco sucré à l’avance et gardez-le au réfrigérateur. En revanche, pochez les cubes au dernier moment et dressez aussitôt : le tapioca durcit en refroidissant.' }
    ],
    glossarySlugs: ['lait-de-coco'],
    tags: ['dessert', 'coco', 'tapioca', 'frais'],
    image: '/images/cuisine/v21-nom-krob-totim-1440.webp',
    imageAlt: 'Nom Krob Totim : coupes de lait de coco glacé et glace pilée, garnies de cubes de châtaigne d’eau enrobés de tapioca teintés en rouge rubis',
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'coconut'
  },
  {
    slug: 'samla-mchou-yuon',
    socialImage: '/images/social/recettes/samla-mchou-yuon-fiche-v1.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: 'e5e76f54eb599090fb818a6e80ed5b8905c357ce74e10883c62b8d3f64dc724b',
    title: 'Samla M’Chou Yuon : soupe acidulée au poisson, à la tomate et à l’ananas',
    intro: 'Une soupe acidulée qui associe poisson, tamarin, tomate, ananas et herbes fraîches. Son ancien nom apparaît encore dans des publications qui renvoyaient vers Cuisine du Cambodge.',
    description: 'Préparer Samla M’Chou Yuon, une soupe cambodgienne acidulée au poisson, tamarin, tomate et ananas, avec des repères clairs de cuisson.',
    context: 'Cette variante se distingue de notre recette de base Samlor Machu par ses gestes et sa garniture : le poisson est d’abord saisi à la poêle avec l’ail et déglacé à la sauce de poisson, puis seulement transféré dans le bouillon acidulé, avec les tiges de nénuphar quand on peut les identifier à coup sûr.',
    beforeYouStart: 'Préparez tous les éléments avant d’allumer le feu : la saisie du poisson et la cuisson de la soupe s’enchaînent vite, en une vingtaine de minutes.',
    prepHeading: 'Tout découper avant la saisie',
    servingTip: 'Servez la soupe immédiatement, avec du riz : les herbes fraîches se répartissent dans les bols au dernier moment pour garder tout leur parfum.',
    servingHeading: 'Les herbes dans les bols, au dernier moment',
    baseServings: 4,
    servingsLabel: '4 petits bols',
    prepTime: '20 min',
    cookTime: '20 min',
    difficulty: 'Facile',
    category: 'Soupe',
    moment: 'Déjeuner léger',
    ingredients: [
      { quantity: 400, unit: 'g', name: 'poisson blanc ferme sans arêtes, coupé en morceaux épais', group: 'Poisson et garniture' },
      { quantity: 100, unit: 'g', name: 'ananas frais, en petits morceaux', group: 'Poisson et garniture' },
      { quantity: 1, name: 'tomate mûre, découpée en quartiers', group: 'Poisson et garniture' },
      { quantity: 100, unit: 'g', name: 'tiges de nénuphar comestibles (prolit) préparées', note: 'facultatif ; à défaut, ne pas remplacer par une plante aquatique non identifiée', group: 'Poisson et garniture' },
      { quantity: 1, name: 'gousse d’ail finement hachée', group: 'Saisie' },
      { quantity: 1, unit: 'c. à soupe', name: 'huile végétale neutre', group: 'Saisie' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Saisie' },
      { quantity: 1000, unit: 'ml', name: 'eau', group: 'Bouillon' },
      { quantity: 2, unit: 'c. à soupe', name: 'jus de tamarin filtré', note: 'puis davantage si nécessaire', group: 'Bouillon' },
      { quantity: 2, unit: 'c. à café', name: 'sucre', group: 'Bouillon' },
      { quantity: 1, unit: 'c. à café', name: 'sel', note: 'à rectifier en fin de cuisson', group: 'Bouillon' },
      { name: 'Une poignée d’herbes fraîches : coriandre longue et ma-om si disponibles, ou coriandre fraîche', group: 'Service', scalable: false }
    ],
    steps: [
      { title: 'Préparer fruits, poisson et herbes', text: 'Vérifiez que le poisson est sans arêtes, puis détaillez-le en morceaux réguliers. Coupez la tomate en quartiers et l’ananas en dés. Lavez les herbes. Si vous disposez de tiges de nénuphar comestibles de provenance alimentaire sûre, coupez-les en tronçons de cinq centimètres.' },
      { title: 'Saisir l’ail et le poisson', text: 'Dans une poêle, faites chauffer l’huile. Ajoutez l’ail et remuez brièvement sans le brûler. Déposez ensuite le poisson et faites-le colorer légèrement sur une face. Déglacez la poêle avec la sauce de poisson : il finira de cuire dans la soupe.', cue: 'Le poisson est doré sur une face et la sauce de poisson a dissous les sucs de cuisson.', mistake: 'Ne goûtez pas le bouillon tant que le poisson n’est pas entièrement cuit.' },
      { title: 'Préparer le bouillon acidulé', text: 'Dans une casserole, portez l’eau au frémissement avec la moitié du jus de tamarin filtré, le sucre et le sel. Transférez délicatement le poisson et l’ail dans le bouillon, puis ajoutez les tiges comestibles facultatives et laissez frémir cinq minutes.', duration: '5 min' },
      { title: 'Cuire la garniture', text: 'Ajoutez la tomate et l’ananas, puis cuisez encore quelques minutes à petit frémissement jusqu’à ce que le poisson soit entièrement cuit et que la peau de la tomate commence à se décoller.' },
      { title: 'Équilibrer et parfumer', text: 'Une fois le poisson cuit, goûtez le bouillon. Corrigez l’acidité par petites touches de tamarin ou adoucissez avec un peu d’eau. Répartissez les herbes fraîches ciselées dans les bols, versez la soupe et servez immédiatement avec du riz.' }
    ],
    keyPoints: ['Poisson saisi puis déglacé à la sauce de poisson', 'Tamarin ajouté en deux fois, pour équilibrer à la fin', 'Herbes fraîches hors du feu, réparties dans les bols'],
    notes: [
      'Le Samlor Machu est une famille de soupes acidulées ; cette variante se distingue par le poisson, la tomate, l’ananas et les herbes spécifiques.',
      'Le terme « Yuon » est présent dans des appellations culinaires historiques, mais peut être perçu comme offensant selon le contexte. Nous le conservons ici pour identifier précisément la recette ancienne, sans l’employer pour désigner des personnes.',
      'Certains textes anciens parlent de « tiges de lotus » ; la source culinaire consultée précise qu’il s’agit dans cette préparation de tiges de nénuphar (prolit), et non d’un lotus. On peut les omettre si leur identification n’est pas certaine.',
      'D’autres versions du samlor machu parfument le bouillon avec des tiges de citronnelle écrasées ; la version retrouvée de 2006 n’en contient pas.',
      'La source de 2006 sale davantage, avec deux cuillères à café de sel : partez d’une cuillère à café et rectifiez en fin de cuisson, une fois le poisson cuit.'
    ],
    substitutions: ['Pour une version très accessible sans saisie préalable du poisson, consultez aussi notre recette Samlor Machu.', 'À défaut de ma-om et de coriandre longue, la coriandre fraîche donne une finition proche.'],
    equipment: ['Poêle', 'Casserole'],
    faqs: [
      { question: 'Quelle est la différence avec le Samlor Machu ?', answer: 'Le Samlor Machu est une famille de soupes acidulées. Cette variante se distingue par la saisie du poisson à la poêle, le déglaçage à la sauce de poisson, la tomate, l’ananas et ses herbes spécifiques.' },
      { question: 'Peut-on omettre les tiges de nénuphar ?', answer: 'Oui. Elles sont facultatives et ne doivent être utilisées que si leur identification et leur provenance alimentaire sont certaines. La soupe reste équilibrée sans elles.' }
    ],
    relatedIngredients: ['tamarin'],
    glossarySlugs: ['tamarin', 'sauce-poisson'],
    tags: ['poisson', 'soupe', 'tamarin', 'ananas'],
    image: '/images/cuisine/v21-samla-mchou-yuon-1440.webp',
    imageAlt: 'Samla M’Chou Yuon : soupe acidulée au poisson, tomate, ananas et herbes fraîches, servie avec un bol de riz',
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'river'
  },
  {
    slug: 'crevettes-ciboulette-poivre-vert',
    socialImage: '/images/social/recettes/crevettes-ciboulette-poivre-vert-fiche-v2.jpg',
    socialImageLayout: 'portrait',
    socialImageTemplate: 'fiche-recette-v1',
    socialImageRecipeFingerprint: '10ffb5807571ad9036b89af7710c4d45753124b199449828ffc50fb43b630f68',
    title: 'Crevettes à la ciboulette et au poivre vert',
    intro: 'Des crevettes roses sautées à feu vif, marinées à la sauce d’huître et à la sauce de poisson, avec de la ciboulette khmère et du poivre vert frais.',
    description: 'Un sauté de crevettes très rapide : une marinade courte, 2 minutes de cuisson à feu vif, puis les légumes et le poivre vert pour 3 minutes de plus.',
    context: 'C’est un plat de tous les jours, préparé en quelques minutes et servi dès la sortie de la sauteuse. Le poivre vert s’y met frais, en grappes : il parfume le plat sans le rendre trop piquant.',
    beforeYouStart: 'Tout cuit très vite : décortiquez les crevettes, préparez la marinade et coupez les légumes avant d’allumer le feu.',
    prepHeading: 'Tout préparer avant le feu',
    servingTip: 'Servez dès la sortie de la sauteuse, bien chaud.',
    servingHeading: 'Bien chaud, dès la sortie de la sauteuse',
    baseServings: 4,
    prepTime: '5 min',
    cookTime: '5 min',
    difficulty: 'Facile',
    category: 'Plat principal',
    moment: 'Dîner rapide',
    ingredients: [
      { quantity: 400, unit: 'g', name: 'crevettes roses', group: 'Base' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce d’huître', group: 'Marinade' },
      { quantity: 1, unit: 'c. à soupe', name: 'sauce de poisson', group: 'Marinade' },
      { quantity: 1, unit: 'c. à café', name: 'sucre', group: 'Marinade' },
      { quantity: 100, unit: 'g', name: 'ciboulette khmère', note: 'ou tiges d’oignon', group: 'Légumes' },
      { quantity: 50, unit: 'g', name: 'poivre vert', group: 'Légumes' },
      { quantity: 0.5, name: 'poivron vert', group: 'Légumes' },
      { quantity: 5, unit: 'c. à soupe', name: 'huile', group: 'Cuisson' }
    ],
    steps: [
      { title: 'Mariner les crevettes', text: 'Décortiquez les crevettes et faites-les mariner dans la sauce d’huître, la sauce de poisson et le sucre. Réservez.', cue: 'Les crevettes sont bien enrobées de marinade.' },
      { title: 'Préparer les légumes', text: 'Découpez les tiges de ciboulette en morceaux de 5 cm, épépinez le poivron vert et coupez-le en lanières.', cue: 'Des tronçons de ciboulette de 5 cm et des lanières fines de poivron.' },
      { title: 'Saisir les crevettes', text: 'Dans une sauteuse huilée, faites revenir à feu vif les crevettes et la marinade pendant 2 minutes.', duration: '2 min', cue: 'Les crevettes rosissent et commencent à se recourber.' },
      { title: 'Ajouter les légumes et le poivre vert', text: 'Ajoutez les tiges de ciboulette, le poivron et le poivre vert et poursuivez la cuisson 3 minutes.', duration: '3 min', cue: 'La ciboulette reste verte et le poivre vert garde ses grappes entières.' }
    ],
    keyPoints: ['Une marinade courte : sauce d’huître, sauce de poisson et sucre', 'Cuisson à feu vif, 2 minutes puis 3 minutes', 'Les légumes et le poivre vert se mettent à la fin'],
    substitutions: ['À défaut de ciboulette khmère, prenez des tiges d’oignon : la recette le prévoit.'],
    equipment: ['Sauteuse'],
    faqs: [
      { question: 'Combien de temps cuisent les crevettes ?', answer: 'Cinq minutes en tout : 2 minutes à feu vif avec la marinade, puis 3 minutes avec la ciboulette, le poivron et le poivre vert.' },
      { question: 'Peut-on remplacer la ciboulette khmère ?', answer: 'Oui, par des tiges d’oignon. La recette le prévoit dès sa liste d’ingrédients.' }
    ],
    glossarySlugs: ['sauce-poisson'],
    tags: ['crevettes', 'poivre vert', 'rapide'],
    image: '/images/cuisine/v25-crevettes-ciboulette-poivre-vert-1440.webp',
    imageAlt: 'Assiette de crevettes roses sautées, grappes de poivre vert frais, ciboulette et lanières de poivron vert',
    imageWidth: 1440,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1440],
    visualTone: 'pepper'
  }
];

export function getRecipe(slug: string) {
  return recipes.find((recipe) => recipe.slug === slug);
}

export function getServingsLabel(recipe: Recipe, servings = recipe.baseServings) {
  if (recipe.servingsLabel) return recipe.servingsLabel;
  return `${servings} personne${servings > 1 ? 's' : ''}`;
}

export function ingredientText(ingredient: RecipeIngredient) {
  const prefix = [ingredient.quantity, ingredient.unit].filter(Boolean).join(' ');
  return [prefix, ingredient.name, ingredient.note].filter(Boolean).join(' ');
}

