import { kampongSpeuPalmSugar } from './culture-kampong-speu';
import { fruitsSaisons } from './culture-fruits-saisons';

export interface CultureFeatureLink {
  label: string;
  href: string;
}

interface CultureFeatureImageBase {
  image: string;
  alt: string;
  width: number;
  height: number;
  widths: number[];
  caption: string;
  detail: string;
  credit: string;
  recipe?: CultureFeatureLink;
}

type CultureFeaturePhoto = CultureFeatureImageBase & {
  generated?: false;
  coCredit?: CultureFeatureLink;
  source: string;
  license: CultureFeatureLink;
  assetNote?: string;
};

export type CultureFeatureImage = CultureFeaturePhoto | (CultureFeatureImageBase & {
  generated: true;
});

interface CultureFeature {
  summary: string;
  cover: CultureFeaturePhoto;
  sections: {
    id: string;
    label: string;
    media?: (CultureFeatureImage & { placement: 'harvest' | 'collection' | 'botanical' | 'cooking' | 'dessert'; sizes: string })[];
    process?: { title: string; steps: { name: string; detail: string }[] };
    districts?: {
      title: string;
      provinces: { name: string; places: string[] }[];
      description: string;
      source: CultureFeatureLink;
    };
  }[];
}

export interface CultureArticle {
  feature?: CultureFeature;
  slug: string;
  title: string;
  eyebrow: string;
  intro: string;
  seoDescription: string;
  readingTime: string;
  sections: { title: string; paragraphs: string[] }[];
  sources: { label: string; url: string }[];
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  imageWidths: number[];
  /** Illustration locale approuvée pour le catalogue social; distincte de la photo documentaire du carnet. */
  socialImage?: string;
  /** Rôle du visuel social : une photographie historique n'est pas une illustration. */
  socialImageRole?: 'article' | 'illustration';
  gallery?: { image: string; imageAlt: string; caption: string; credit: string; source: string; width: number; height: number }[];
}

const tourismGuide = 'https://tourismcambodia.org/public/index.php/official-activities/new-beginnings-a-gourmet-guide-to-cambodia';

export const cultureArticles: CultureArticle[] = [
  {
    slug: 'le-riz-symbole-de-vie-au-cambodge',
    title: 'Le riz, au cœur de la vie cambodgienne',
    eyebrow: 'Vie quotidienne',
    intro: 'Dans une maison de village, sur une table de Phnom Penh ou au bord d’une rizière, le riz est bien davantage qu’un accompagnement : il nourrit, rassemble et fait vivre. Découvrons le riz cambodgien, de ses variétés parfumées aux plats du quotidien.',
    seoDescription: 'Le riz au cœur de la vie cambodgienne : rizières, familles, fêtes, variétés et première place partagée du Phka Rumduol au concours mondial 2025.',
    readingTime: '7 min',
    sections: [
      {
        title: 'Le riz, au cœur du quotidien cambodgien',
        paragraphs: [
          'Au Cambodge, le riz se retrouve dans des cuisines très différentes, chez les familles modestes comme dans les grandes maisons, sur les marchés, dans les cantines et au restaurant. La quantité, la variété, les plats servis autour de lui et les habitudes de table peuvent changer selon les moyens et les régions. Mais le riz demeure un point de rencontre.',
          'On le prépare souvent nature, puis on l’accompagne de poisson, d’une soupe, de légumes, d’œufs, de viande, de condiments ou d’un plat mijoté. Son goût discret n’est pas un défaut : il permet aux autres saveurs de s’exprimer. Un petit plat très relevé prend une autre dimension lorsqu’il est partagé avec du riz chaud.',
          'Le riz est une culture vivrière majeure du Cambodge. C’est à la fois une composante essentielle de l’alimentation et un produit agricole qui fait vivre de nombreuses familles. Il serait pourtant faux de réduire tous les repas cambodgiens à une assiette identique : les habitudes et les ressources varient.'
        ]
      },
      {
        title: 'Du petit déjeuner au dîner : mille façons de manger du riz',
        paragraphs: [
          'Le matin, le riz peut prendre la forme d’un bai sach chrouk, avec du porc grillé, ou d’un bobor, une bouillie de riz servie chaude et agrémentée selon les goûts. Au déjeuner ou au dîner, il accompagne volontiers un amok, un curry, un lok lak ou du poisson préparé simplement.',
          'Il existe aussi des plats où le riz change complètement de texture : riz sauté, riz gluant pour certaines douceurs, grains grillés ou aplatis. On le transforme en farine, en galettes ou en nouilles de riz, comme celles du num banh chok. Le riz se mange donc en grains, mais il entre aussi dans une multitude de préparations.',
          'Dans bien des repas, le riz garde sa place dans un bol ou une assiette et les autres mets se partagent à côté. Ailleurs, il est intégré à la préparation elle-même. Cette diversité raconte autant la vie des familles que l’inventivité des cuisines de rue et des marchés.'
        ]
      },
      {
        title: 'Derrière chaque bol, une saison et le travail des rizières',
        paragraphs: [
          'Les paysages rizicoles sont indissociables de nombreuses régions cambodgiennes, notamment les plaines irriguées par les pluies de mousson et les grands bassins fluviaux. Selon les zones, les agriculteurs sèment ou repiquent, surveillent l’eau, entretiennent les parcelles, puis récoltent, sèchent et conservent le paddy : le grain encore entouré de son enveloppe.',
          'Une récolte dépend de la pluie, de l’accès à l’eau, des semences, des coûts et du travail disponible. Le riz est donc également une question de revenus, de sécurité alimentaire et de conditions de vie. Des récoltes abondantes n’impliquent pas automatiquement une bonne rémunération pour chaque producteur.',
          'Sur le marché, on achète du riz blanchi, parfois complet ou gluant ; derrière ces sacs se trouvent des variétés, des territoires et des choix de culture. Parler du riz cambodgien, c’est aussi parler des personnes qui le produisent.'
        ]
      },
      {
        title: 'Qu’appelle-t-on « riz cambodgien » ?',
        paragraphs: [
          'Il n’existe pas un seul riz cambodgien. Le pays cultive différents types de riz : des grains longs parfumés, des riz blancs plus courants, du riz gluant et d’autres variétés adaptées aux terres et aux saisons. Leur parfum, leur texture et leur tenue à la cuisson ne sont pas identiques.',
          'Le Phka Rumduol, souvent cité sous l’orthographe Phka Romdoul, est une variété cambodgienne de riz parfumé. Le nom commercial Malys Angkor est associé à ce riz de qualité destiné notamment aux marchés d’exportation. Il ne faut pas confondre le nom de la variété, le nom utilisé sur le marché et l’ensemble des riz produits au Cambodge.',
          'Sur les marchés, le mot « jasmin » peut désigner des riz parfumés venant de pays différents. La provenance et les appellations commerciales ne se confondent pas avec une variété cultivée sur un territoire particulier. Le développement des filières d’exportation a aussi donné au riz cambodgien une visibilité nouvelle au-delà des frontières.'
        ]
      },
      {
        title: 'Quel riz choisir pour cuisiner cambodgien ?',
        paragraphs: [
          'Dans une épicerie asiatique, les noms des riz ne désignent pas tous la même chose. Le parfum ou la texture collante dépendent notamment de la variété ; la couleur peut venir des pigments naturels du grain ; le riz complet et le riz cassé décrivent aussi la façon dont le grain a été préparé. Un même riz peut donc être à la fois parfumé et rouge, ou parfumé et complet.',
          'Le riz parfumé (riz jasmin). Le Phka Rumduol cambodgien est connu pour ses grains longs, son arôme délicat et sa texture tendre après cuisson. Rincé puis cuit par absorption ou au cuiseur à riz, il accompagne parfaitement un amok, un lok lak ou un curry. Le riz blanc non parfumé se prête lui aussi aux repas quotidiens et convient lorsque l’on recherche un goût plus neutre.',
          'Le riz rouge. Sa couleur provient de pigments naturellement présents dans les couches externes du grain, conservées lorsqu’il est peu poli. Le Cambodge commercialise notamment du riz rouge parfumé. Il offre une texture plus ferme et une saveur qui rappelle la noisette. Essayez-le avec des légumes, du poisson ou des brochettes grillées ; comptez généralement une cuisson plus longue qu’avec du riz blanc.',
          'Le riz brun, ou riz complet. Le grain a été débarrassé de sa balle, mais conserve l’essentiel du son et du germe. Sa texture est plus ferme que celle du riz blanc ; il demande en général davantage d’eau et de temps. Il peut accompagner les mêmes plats en sauce que le riz parfumé blanc. Le riz rouge complet est lui aussi une forme de riz complet : ces catégories ne sont pas exclusives.',
          'Le riz gluant. Son amidon est particulièrement riche en amylopectine, ce qui explique que les grains adhèrent les uns aux autres après cuisson. On le retrouve dans les douceurs cambodgiennes, notamment les gâteaux de riz gluant à la banane enveloppés de feuilles de bananier (num ansom chek). Pour une préparation traditionnelle à la vapeur, on le fait généralement tremper au préalable. Sa farine sert aussi à préparer les num plae ai, petites boulettes au cœur de sucre de palme. Le riz gluant est cultivé au Cambodge, mais sur une superficie bien moindre que les riz aromatiques et non aromatiques, selon le recensement agricole de 2023.',
          'Le riz cassé, simple ou double cassé. Il ne s’agit pas d’une variété de riz : les brisures sont des fragments de grains issus de la transformation et du tri. Les mentions « cassé une fois » et « cassé deux fois », présentes notamment sur des sacs de riz cambodgien vendus en France, servent à différencier des calibres commerciaux ; la taille exacte peut varier selon le fournisseur. Les brisures plus petites permettent d’obtenir facilement une texture fondante et conviennent particulièrement au bobor, la bouillie de riz du quotidien. Les grains cassés peuvent rester parfumés si le riz d’origine l’est.',
          'En pratique, choisissez votre riz selon le plat et la texture souhaitée, plutôt que selon un classement de qualité unique. Pour réussir la cuisson, ajustez l’eau et le temps à la variété, au degré de polissage et à la taille des grains, en suivant les indications du paquet comme point de départ.'
        ]
      },
      {
        title: 'Un riz récompensé sept fois au niveau mondial',
        paragraphs: [
          'En novembre 2025, lors de la World Rice Conference organisée à Phnom Penh par The Rice Trader, le Malys Angkor cambodgien (variété Phka Rumduol) a partagé la première place du concours « World’s Best Rice 2025 » avec le riz vietnamien ST25. Il s’agissait de la septième distinction remportée par un riz cambodgien dans ce concours, après 2012, 2013, 2014, 2018, 2022 et 2024.',
          'Ce prix valorise un riz parfumé, la qualité du grain et le savoir-faire de la filière. Ce n’est pas un classement permanent de tous les riz vendus dans le monde : il s’agit d’une récompense attribuée dans le cadre d’un concours professionnel annuel.',
          'La reconnaissance internationale est réelle, mais le véritable enjeu reste aussi très concret : produire une qualité régulière, préserver les terres et permettre aux agriculteurs de vivre convenablement de leur travail.'
        ]
      },
      {
        title: 'Le riz dans les fêtes, les gestes et la transmission',
        paragraphs: [
          'La culture du riz dépasse la cuisine. La préparation des champs et les récoltes rythment certaines activités rurales, tandis que des savoir-faire se transmettent entre générations. Les usages changent selon les régions, les familles et les époques : il n’y a pas une seule tradition uniforme.',
          'La période de la fête de l’Eau, Bon Om Touk, réunit plusieurs célébrations, dont les salutations à la lune, Sampeah Preah Khe, et l’Ok Ambok. Cette dernière est associée au riz grillé puis aplati, souvent consommé avec de la banane ou de la noix de coco. Ces traditions relient les rythmes agricoles, la gratitude pour les récoltes et les moments de rassemblement, avec des pratiques variables selon les lieux.'
        ]
      },
      {
        title: 'Des rizières aux marchés, une filière qui relie les territoires',
        paragraphs: [
          'Après la récolte, le riz traverse encore plusieurs métiers avant d’arriver dans les maisons. Il faut transporter le paddy, le sécher et le transformer, puis le distribuer vers des marchés ou des commerces. Les riziculteurs, les transporteurs, les rizeries et les vendeurs appartiennent ainsi à une même histoire économique.',
          'La valeur produite dans cette filière ne se répartit pas nécessairement de façon égale. Entre le coût du travail agricole, les risques liés à la météo et les prix de vente, chaque acteur fait face à des contraintes différentes. La notoriété internationale d’une variété ne garantit pas, à elle seule, une amélioration du revenu de chaque famille qui cultive du riz.',
          'Le riz cambodgien est donc à la fois un aliment familier, un paysage agricole, un produit échangé et un patrimoine vivant. De la rizière aux villes et aux marchés d’exportation, son histoire relie des personnes qui ne partagent pas toutes la même table mais dépendent, chacune à leur manière, de cette culture.'
        ]
      }
    ],
    socialImage: '/images/cuisine/v17-khmer-table-1280.webp',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Cambodia%27s_rice_fields.jpg/1280px-Cambodia%27s_rice_fields.jpg',
    imageAlt: 'Rizières verdoyantes près de Siem Reap, au Cambodge, avec des palmiers à l’horizon',
    imageWidth: 1280,
    imageHeight: 720,
    imageWidths: [],
    gallery: [
      {
        image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d1/Cambodian_farmers_planting_rice.jpg/1280px-Cambodian_farmers_planting_rice.jpg',
        imageAlt: 'Agriculteurs cambodgiens repiquant des jeunes plants de riz dans une rizière inondée',
        caption: 'Dans les rizières, le repiquage demande du temps et un travail collectif.',
        credit: 'Brad Collis · CC BY 2.0',
        source: 'https://commons.wikimedia.org/wiki/File:Cambodian_farmers_planting_rice.jpg',
        width: 1280,
        height: 851
      },
      {
        image: 'https://upload.wikimedia.org/wikipedia/commons/8/83/Cambodia_rice.jpg',
        imageAlt: 'Épis de riz en croissance photographiés au Cambodge, au premier plan',
        caption: 'Avant d’être un grain dans le bol, le riz grandit sur une plante que cultivent les familles agricoles.',
        credit: 'Chhoukkosal · CC BY-SA 4.0 · photographie recadrée à l’affichage',
        source: 'https://commons.wikimedia.org/wiki/File:Cambodia_rice.jpg',
        width: 960,
        height: 1280
      },
      {
        image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/Ak_Ambok.jpg/960px-Ak_Ambok.jpg',
        imageAlt: 'Ambok cambodgien dans un plat, accompagné de bananes et de noix de coco',
        caption: 'L’ambok, riz aplati associé aux moments de fête, ici servi avec de la banane et de la noix de coco.',
        credit: 'Willuconquer · CC BY-SA 4.0',
        source: 'https://commons.wikimedia.org/wiki/File:Ak_Ambok.jpg',
        width: 960,
        height: 1280
      }
    ],
    sources: [
      { label: 'FAO — Le riz et les moyens de subsistance au Cambodge', url: 'https://www.fao.org/hand-in-hand/previous-editions/hih-IF-2024/cambodia/en' },
      { label: 'FAO — Agriculture et alimentation au Cambodge', url: 'https://www.fao.org/cambodia/our-office/cambodia-at-a-glance/en' },
      { label: 'Agence Kampuchea Presse (9 novembre 2025) — Malys Angkor primé pour la septième fois', url: 'https://www.akp.gov.kh/fr/post/detail/352733' },
      { label: 'Vietnam News Agency (10 novembre 2025) — Le titre 2025 partagé avec le riz vietnamien ST25', url: 'https://vietnam.vnanet.vn/french/tin-van/le-riz-vietnamien-st25-sacre-trois-fois-meilleur-riz-du-monde-414190.html' },
      { label: 'Agence Kampuchea Presse (5 janvier 2026) — Riz Phka Rumduol et exportations', url: 'https://akp.gov.kh/fr/post/detail/358182' },
      { label: 'Ang Choulean — entretien sur les origines de la fête de l’Eau et l’Ok Ambok (novembre 2025)', url: 'https://cambodianess.com/index.php/article/exploring-the-roots-of-the-water-festival' },
      { label: 'Agence Kampuchea Presse — fête de l’Eau et Ok Ambok (3 novembre 2025)', url: 'https://www.akp.gov.kh/fr/post/detail/352424' },
      { label: 'IRRI (2014) — Phka Rumduol, caractéristiques de la variété parfumée', url: 'https://news.irri.org/2014/01/cambodia-rice-variety-named-worlds-best.html' },
      { label: 'FAO/OMS, Codex Alimentarius CXS 198-1995 — définitions du riz complet, blanc et gluant', url: 'https://www.fao.org/input/download/standards/61/CXS_198e.pdf' },
      { label: 'Institut national de la statistique du Cambodge — recensement agricole 2023, types de riz cultivés', url: 'https://www.nis.gov.kh/nis/Agriculture%20Census/2-CAC2023-Main%20Report_EN.pdf' },
      { label: 'City Rice — exemple commercial de riz rouge jasmin cambodgien', url: 'https://www.cityrice.com/products/red-jasmine/' },
      { label: 'CBI (2019) — étude de la filière riz cambodgienne, utilisation des brisures parfumées dans les bouillies', url: 'https://www.cbi.eu/sites/default/files/2019_vca_cambodia_rice.pdf' },
      { label: 'Tradco France — exemple des mentions commerciales riz cambodgien simple et double cassé', url: 'https://tradcofrance.com/457-riz-brizures-5kg' }
    ]
  },
  {
    slug: 'poivre-de-kampot',
    title: 'Le poivre de Kampot, de la plantation à la table',
    eyebrow: 'Terroirs et marchés',
    intro: 'Un grain de poivre, c\'est petit. Mais celui de Kampot, dans le sud du Cambodge, a une grande réputation. On le met dans le lok lak, sur le crabe, sur les viandes grillées. Quelques grains moulus au dernier moment suffisent à parfumer tout un plat. Pourquoi ce poivre-là plutôt qu\'un autre ? Parce qu\'il vient d\'un endroit précis, et qu\'il est produit selon des règles strictes. Voici ce qu\'il y a derrière le nom.',
    seoDescription: 'Au sud du Cambodge, découvrez le terroir du poivre de Kampot : les plantations, le travail des producteurs, la récolte et une origine géographique protégée.',
    readingTime: '5 min',
    sections: [
      {
        title: 'Un nom qui vient d\'un endroit précis',
        paragraphs: [
          'Kampot et Kep sont deux provinces du sud du Cambodge, près de la mer. Le poivre de Kampot ne peut venir que de là. Il est protégé par une IGP : une protection qui garantit son origine, comme pour certains fromages ou vins en France.',
          'Cela veut dire une chose simple : un poivre cultivé ailleurs au Cambodge, même très bon, n\'a pas le droit de s\'appeler « poivre de Kampot ». Quand vous achetez un sachet, regardez donc bien l\'origine écrite sur l\'étiquette.'
        ]
      },
      {
        title: 'Une plante qui demande beaucoup de soins',
        paragraphs: [
          'Le poivre pousse sur une liane. Elle grimpe le long de poteaux plantés dans les champs. Une liane bien soignée donne du poivre pendant plusieurs années.',
          'Le travail ne s\'arrête jamais vraiment. Il faut arroser pendant la saison sèche. Il faut éviter que l\'eau stagne pendant la saison des pluies. Il faut nourrir la terre, tailler, désherber, surveiller les grappes. Dans beaucoup de familles, tout se fait à la main, et ce savoir se transmet de génération en génération.'
        ]
      },
      {
        title: 'Deux variétés locales',
        paragraphs: [
          'À Kampot, on cultive deux variétés locales de poivrier : Kamchay et Lampong, qu\'on appelle aussi Belantoeung. On les multiplie par boutures, c\'est-à-dire en replantant des morceaux de tige. Le goût peut changer un peu d\'un champ à l\'autre : la terre, l\'eau et le travail du producteur comptent autant que la variété.'
        ]
      },
      {
        title: 'Vert, noir, rouge, blanc : la même plante, quatre couleurs',
        paragraphs: [
          'Les quatre couleurs ne viennent pas de quatre plantes différentes. Tout dépend du moment où l\'on cueille les grappes, et de ce qu\'on en fait ensuite.',
          'Le vert : les grappes sont cueillies jeunes. Le grain est frais, vif, presque juteux.',
          'Le noir : les baies sont encore vertes quand on les cueille, puis on les fait sécher. C\'est le plus chaud et le plus corsé.',
          'Le rouge : les baies sont bien mûres, séchées avec leur peau. Le goût est plus fruité.',
          'Le blanc : les baies mûres sont trempées, puis on retire la peau. Le goût est plus direct, plus net.'
        ]
      },
      {
        title: 'Après la cueillette, le travail continue',
        paragraphs: [
          'Cueillir ne suffit pas. Il faut séparer les grains des grappes, les sécher, les trier un par un, écarter ceux qui ne sont pas bons, puis les mettre en sachets. C\'est ce tri, fait à la main, qui fait une grande part de la qualité.'
        ]
      },
      {
        title: 'À table',
        paragraphs: [
          'À Kep, on le sert avec le crabe : c\'est le plat le plus connu de la région. À la maison, il est parfait dans le lok lak, le bœuf sauté servi avec un jus de citron vert. Le poivre chauffe d\'abord, puis le citron rafraîchit la bouche.',
          'Un dernier conseil : moulez-le au dernier moment, juste avant de servir. C\'est là qu\'il donne tout son parfum.',
          'Pour choisir, conserver et utiliser chaque couleur : voir la fiche « Poivre de Kampot » (/ingredients/poivre-de-kampot/). Pour le goûter tout de suite : la recette du lok lak.'
        ]
      }
    ],
    image: '/images/cuisine/kampot-1600.webp',
    imageAlt: 'Grappes de poivre vert de Kampot sur le plant',
    imageWidth: 1600,
    imageHeight: 1067,
    imageWidths: [480, 800, 1200, 1600],
    sources: [
      { label: 'OMPI — Indication géographique du poivre de Kampot (18 janvier 2021)', url: 'https://www.wipo.int/fr/web/lisbon-system/w/news/2021/news_0001' },
      { label: 'FAO — Filière et terroir du poivre de Kampot (1er septembre 2022)', url: 'https://www.fao.org/one-country-one-priority-product/asia-pacific/good-practices/detail/cambodia-s-kampot-pepper/en' },
      { label: 'Association des producteurs KPPA — Pratiques de production', url: 'https://www.kampotpepper-kppa.com/fr/production/' },
      { label: 'Cambodia IP — Cahier des charges officiel du poivre de Kampot', url: 'https://www.cambodiaip.gov.kh/wp-content/uploads/DocResources/962f66de-749b-40ae-aa6b-632f8b3c06c2_c848dcff-d931-496b-95b4-377ee747b45a-en.pdf' }
    ]
  },
  {
    slug: 'comprendre-le-kroeung',
    title: 'Le kroeung, une mémoire de la cuisine khmère',
    eyebrow: 'Mémoire culinaire',
    intro: 'Qu\'est-ce qui fait qu\'un parfum devient un souvenir de pays ? Dans la cuisine cambodgienne, le mot kroeung désigne une famille de préparations aromatiques. Il revient dans des plats différents, des cuisines de famille aux tables de restaurant. Pourtant, son intérêt culturel ne se résume pas à la manière dont on le prépare. Le kroeung raconte aussi ce qui se transmet d\'une génération à l\'autre, ce qui change quand on quitte son pays et ce que des cuisiniers cherchent aujourd\'hui à préserver. Cette histoire mérite d\'être racontée sans transformer une tradition vivante en recette officielle, ni prétendre connaître un acte de naissance que les documents disponibles ne permettent pas d\'établir.',
    seoDescription: 'Au-delà des recettes, le kroeung raconte une part du patrimoine culinaire cambodgien : mémoire des familles, bouleversements du XXe siècle et transmission dans la diaspora.',
    readingTime: '4 min',
    sections: [
      {
        title: 'Un repère de la cuisine khmère, pas un plat unique',
        paragraphs: [
          'Dans les cuisines cambodgiennes, le kroeung traverse plusieurs familles de plats. Il est présent dans certaines soupes, dans des préparations de poisson et dans des plats mijotés ou sautés. On le décrit souvent comme l\'une des bases de la cuisine khmère, mais le terme ne correspond pas à un plat servi à lui seul.',
          'Cette place particulière aide à comprendre pourquoi le kroeung peut devenir un marqueur de mémoire. Un plat peut changer d\'une maison à l\'autre tout en conservant un parfum que l\'on reconnaît. Ce n\'est pas l\'identité parfaite de chaque préparation qui compte : c\'est la continuité d\'un répertoire culinaire que l\'on partage, réinterprète et parfois retrouve après des années.',
          'Les cultures voisines utilisent elles aussi des préparations aromatiques apparentées. Reconnaître ces parentés n\'efface pas la place du kroeung dans la cuisine cambodgienne. Cela évite simplement de présenter toute ressemblance comme une preuve d\'emprunt direct, ou toute différence comme une origine exclusivement khmère.'
        ]
      },
      {
        title: 'Une origine qu\'il faut raconter avec prudence',
        paragraphs: [
          'Il serait tentant de faire remonter le kroeung aux cuisines du grand empire d\'Angkor, puis de dérouler une tradition ininterrompue jusqu\'à nos jours. Une telle chronologie aurait une belle allure. Elle demanderait pourtant des preuves précises : textes datés, usages identifiables et descriptions suffisamment détaillées pour reconnaître la préparation dont on parle aujourd\'hui.',
          'Aucune date certaine ne peut être avancée ici pour l\'apparition du kroeung sous sa forme actuelle. Le fait que la cuisine khmère possède une histoire ancienne ne démontre pas qu\'une préparation contemporaine existait à l\'identique il y a plusieurs siècles.',
          'C\'est aussi cela, raconter un patrimoine avec sérieux : accepter ses zones d\'ombre. L\'absence d\'une date fondatrice ne rend pas la tradition moins importante. Elle rappelle qu\'une culture culinaire ne se conserve pas seulement dans les livres, mais aussi dans les habitudes, les paroles et les repas.'
        ]
      },
      {
        title: 'Quand l\'histoire récente a bouleversé les cuisines',
        paragraphs: [
          'Entre 1975 et 1979, le régime des Khmers rouges a profondément bouleversé la vie de la population cambodgienne. La violence, les déplacements forcés et les pertes humaines ont touché les familles et de nombreux aspects de la transmission culturelle. Les décennies de conflit et de reconstruction ont prolongé ces ruptures.',
          'La cuisine n\'a pas été épargnée. Les repas quotidiens, la disponibilité des produits et les possibilités d\'apprendre auprès de proches ont été affectés. Réduire cette histoire à l\'idée que toutes les recettes auraient disparu serait néanmoins faux : des pratiques et des mémoires ont continué d\'exister, au Cambodge comme dans les communautés établies à l\'étranger.',
          'Le kroeung n\'est pas, à lui seul, le symbole de ces épreuves. Il appartient plutôt à un ensemble plus large de goûts et de préparations que certaines familles ont maintenus ou retrouvés. Pour raconter cette continuité, il faut regarder aussi bien ce qui a été perdu que ce qui a pu être transmis.'
        ]
      },
      {
        title: 'Dans l\'exil, un parfum peut rappeler le pays',
        paragraphs: [
          'À partir de la fin des années 1970, des Cambodgiens ont trouvé refuge dans d\'autres pays, notamment aux États-Unis et en France. L\'expérience de l\'exil a profondément varié d\'une famille à l\'autre, mais l\'alimentation a parfois constitué un lien concret avec le pays quitté.',
          'Des récits contemporains de descendants de réfugiés cambodgiens décrivent le parfum du kroeung comme un souvenir des repas préparés par leurs parents. Des saveurs autrefois perçues comme différentes de celles de l\'école ou du voisinage peuvent prendre, à l\'âge adulte, une autre valeur : celle d\'une histoire familiale dont on souhaite garder quelque chose.',
          'Il ne s\'agit pas d\'attribuer le même souvenir à toute une diaspora. Certains ont appris en observant leurs proches, d\'autres ont découvert plus tard des plats de leur enfance, et d\'autres encore connaissent peu ces préparations. Ce que ces trajectoires montrent, c\'est qu\'un aliment peut relier l\'intime à une histoire collective sans résumer à lui seul cette histoire.'
        ]
      },
      {
        title: 'Préserver la cuisine sans la figer',
        paragraphs: [
          'Aujourd\'hui, des cuisinières, des cuisiniers et des auteurs cambodgiens s\'attachent à raconter, documenter et faire connaître leur patrimoine culinaire. Cette démarche prend plusieurs formes : recueillir des souvenirs, écrire des livres, retrouver des plats moins connus ou montrer la diversité des façons de manger selon les territoires.',
          'Leur travail soulève une question importante : comment conserver une mémoire sans transformer une version particulière en vérité définitive ? Le mot « traditionnel » ne signifie pas que tout le monde cuisine de la même manière. Une préparation peut évoluer avec les saisons, les migrations, les moyens disponibles et les goûts d\'une génération.',
          'Le kroeung trouve sa place dans ce récit : non comme une leçon à reproduire exactement, mais comme l\'un des fils qui relient les repas du présent à des histoires familiales et collectives. C\'est cette dimension humaine qui relève des Carnets. Les parfums transmis de génération en génération ne se résument pas à une série de gestes.'
        ]
      }
    ],
    image: '/images/cuisine/carnet-kroeung-memoire-1536.webp',
    imageAlt: 'Scène illustrative de deux générations autour de la mémoire culinaire cambodgienne, avec des aromates sur une table',
    imageWidth: 1536,
    imageHeight: 1024,
    imageWidths: [480, 800, 1200, 1536],
    socialImage: '/images/cuisine/carnet-kroeung-memoire-1536.webp',
    socialImageRole: 'illustration',
    sources: [
      { label: 'Journal of Ethnic Foods (2019) — place du kroeung dans le répertoire khmer', url: 'https://link.springer.com/article/10.1186/s42779-019-0027-1' },
      { label: 'Mekong Review (mai 2018) — histoire récente et transmission de la cuisine cambodgienne', url: 'https://mekongreview.com/eating-amok/' },
      { label: 'Tenement Museum — témoignage diaspora Kroeung: The Taste of Home', url: 'https://yourstory.tenement.org/stories/kroeung/' },
      { label: 'Saveros Pou (1992) — étude du vocabulaire culinaire khmer, sans preuve directe de l’origine du kroeung', url: 'https://angkordatabase.asia/publications/khmer-cuisine-vocabulary' }
    ]
  },
  {
    slug: 'comprendre-amok',
    title: 'L’amok, entre patrimoine et tables d’aujourd’hui',
    eyebrow: 'Mémoire culinaire',
    intro: 'L’amok de poisson est devenu l’un des plats les plus reconnaissables de la cuisine cambodgienne. Il apparaît dans les récits de voyage, sur les tables de restaurants khmers et dans des livres qui souhaitent faire connaître cette cuisine. Mais l’amok n’a pas toujours la même place selon qu’on le découvre pour la première fois ou qu’on le connaît depuis longtemps. Derrière sa présentation souvent associée aux feuilles de bananier, il y a aussi des questions de mémoire, d’occasions particulières et de représentation du pays. Son histoire ne peut pas se réduire à une origine royale affirmée sans preuve, ni à une version unique que toutes les familles reproduiraient.',
    seoDescription: 'L’amok de poisson raconte plus qu’une recette : fêtes, feuilles de bananier, récits d’origine royale, restaurants et diaspora cambodgienne, entre tradition et changements.',
    readingTime: '4 min',
    sections: [
      {
        title: 'Quand un plat devient un emblème',
        paragraphs: [
          'Certains plats finissent par représenter un pays aux yeux des visiteurs. L’amok, et particulièrement l’amok trey au poisson, occupe cette place dans de nombreux récits consacrés à la cuisine cambodgienne. Sa présence répétée dans les restaurants et les ouvrages de gastronomie a contribué à en faire un symbole immédiatement reconnaissable.',
          'Cette célébrité ne signifie pas qu’il serait le repas le plus courant dans tous les foyers. Elle raconte plutôt ce qu’une société, ses restaurateurs et ses observateurs choisissent de montrer lorsqu’il s’agit de présenter sa cuisine. D’autres plats de riz, de nouilles, de soupe ou de légumes tiennent une place tout aussi importante dans la vie quotidienne.',
          'Le fait de reconnaître l’amok comme un emblème ne doit donc pas effacer la diversité des repas cambodgiens. Il peut être une porte d’entrée vers le patrimoine, sans en devenir l’unique définition.'
        ]
      },
      {
        title: 'À la table des grandes occasions',
        paragraphs: [
          'Des cuisinières cambodgiennes décrivent l’amok comme une préparation que l’on retrouve volontiers lors de certaines célébrations, réceptions ou réunions importantes. Pour Kethana Dunnett, restauratrice cambodgienne, l’amok n’est pas nécessairement un plat de tous les jours : il peut marquer un moment que l’on souhaite partager.',
          'Ce témoignage éclaire une dimension moins visible dans les menus destinés aux touristes : la différence entre un plat célèbre et un plat quotidien. À une table de fête, le temps qu’on lui consacre et la manière de le présenter peuvent lui donner une place particulière. Dans un restaurant, le même nom peut au contraire apparaître au menu chaque jour.',
          'Il ne serait pas exact d’en déduire que toutes les familles servent l’amok à chaque cérémonie ou qu’il possède partout la même fonction rituelle. Les habitudes varient. Ce qui importe est cette coexistence entre une mémoire des occasions spéciales et une présence désormais familière dans la restauration.'
        ]
      },
      {
        title: 'La feuille de bananier, une image qui voyage',
        paragraphs: [
          'L’amok est souvent photographié dans de petites corbeilles de feuilles de bananier. Cette présentation contribue fortement à son identité visuelle : un contenant végétal qui encadre le plat et qui rappelle un usage culinaire plus large des feuilles dans la région.',
          'Pourtant, toutes les versions d’amok ne se ressemblent pas. Certains cuisiniers le présentent autrement ; les feuilles de bananier peuvent être remplacées par d’autres récipients selon les circonstances. Une cheffe cambodgienne contemporaine propose elle-même plusieurs modes de service possibles.',
          'La feuille de bananier est ainsi devenue un élément important de la représentation publique de l’amok sans constituer une preuve d’authenticité exclusive. Pour un Carnet culturel, observer les images et la manière dont elles circulent est plus intéressant que d’expliquer comment plier une corbeille en feuille de bananier.'
        ]
      },
      {
        title: 'Une origine royale souvent racontée, pas démontrée',
        paragraphs: [
          'On rencontre fréquemment l’idée selon laquelle l’amok aurait été préparé pour la cour royale du Cambodge depuis l’époque d’Angkor. Cette histoire est reprise dans des présentations gastronomiques et son association à la royauté continue de marquer l’imaginaire du plat.',
          'Être présenté comme royal ne démontre pas une naissance à la cour d’Angkor. Aucune recette historique datée ni description ancienne suffisamment précise n’a été établie ici pour confirmer la création de l’amok actuel à cette époque. Les ressemblances avec des préparations régionales ne permettent pas davantage de déterminer à elles seules une origine ou un emprunt.',
          'Il est donc plus juste de parler d’un récit d’origine largement diffusé, tout en reconnaissant l’absence de certitude historique. Le patrimoine culinaire a besoin de mémoire ; il ne gagne rien à transformer une hypothèse séduisante en fait établi.'
        ]
      },
      {
        title: 'D’un restaurant à l’autre, plusieurs amoks',
        paragraphs: [
          'Le nom amok rassemble aujourd’hui des présentations et des interprétations différentes. Le poisson reste au cœur des formes les plus connues, mais certaines cartes de restaurant proposent aussi d’autres produits. Cette diversité reflète des usages variés et parfois des adaptations destinées à des clientèles différentes.',
          'Au début du XXIe siècle, plusieurs interprétations de l’amok coexistaient déjà au Cambodge et suscitaient des discussions parmi les cuisiniers. Les goûts, les produits disponibles, l’idée de ce qui fait un amok et les attentes des convives influencent la manière dont il est présenté.',
          'Cela ne signifie pas que toutes les interprétations sont indifférenciées ou qu’il n’existe plus de repères communs. C’est plutôt un rappel : une tradition culinaire vit à travers des personnes qui font des choix, et non comme une photographie figée d’un plat idéal.'
        ]
      },
      {
        title: 'Un nom qui traverse aussi les frontières',
        paragraphs: [
          'L’amok ne reste pas seulement dans les restaurants du Cambodge. En mai 1990, il figurait déjà sur la carte d’un restaurant cambodgien à Long Beach, en Californie, dans une scène culinaire animée notamment par les communautés installées aux États-Unis.',
          'La présence d’un plat à l’étranger ne résume pas l’expérience de l’exil ni la totalité des pratiques de la diaspora. Elle montre néanmoins que les restaurants sont aussi des lieux où l’on transmet, transforme et présente une cuisine à des convives qui ne partagent pas tous la même histoire familiale.',
          'Des chefs cambodgiens contemporains continuent aujourd’hui de revendiquer et de réinterpréter l’amok dans leurs livres et leurs restaurants. Entre plats d’occasion, mémoire des cuisines du pays et découverte à l’étranger, son parcours raconte finalement une chose simple : les traditions n’ont pas besoin d’être immobiles pour rester importantes.'
        ]
      }
    ],
    image: '/images/cuisine/amok-1600.webp',
    imageAlt: 'Amok de poisson servi dans des feuilles de bananier avec du riz, sur une table de restaurant',
    imageWidth: 1600,
    imageHeight: 1067,
    imageWidths: [480, 800, 1200, 1600],
    socialImage: '/images/cuisine/amok-alt-1600.webp',
    socialImageRole: 'article',
    sources: [
      { label: 'Audrey Gillan, National Geographic Traveller UK (octobre 2017) — occasions et représentations de l’amok', url: 'https://www.audreygillan.com/archives/cambodia-the-art-of-amok' },
      { label: 'Ambassade du Cambodge à Londres (février 2022) — récit de tradition royale', url: 'https://www.cambodiaembassyuk.org/fish-amok-recipe/' },
      { label: 'Chef Nak — présentation et adaptations contemporaines de l’amok', url: 'https://www.chefnak.com/cambodian-fish-amok' },
      { label: 'Phil Lees (mai 2007) — discussions sur les versions de l’amok', url: 'https://www.phnomenon.com/index.php/cambodian-food/meta/amokalypse-now-byline-ahoy/' },
      { label: 'Los Angeles Times (mai 1990) — amok dans un restaurant cambodgien à Long Beach', url: 'https://www.latimes.com/archives/la-xpm-1990-05-13-ca-276-story.html' },
      { label: 'ARTE (décembre 2025) — poisson amok et gastronomie contemporaine', url: 'https://www.arte.tv/fr/videos/119582-140-A/voyage-en-cuisine/' }
    ]
  },
  {
    slug: 'kep-marche-crabe-poivre',
    title: 'Kep, au marché des crabes, entre mer et poivre',
    eyebrow: 'Terroirs et marchés',
    intro: 'À Kep, le marché aux crabes relie deux paysages du sud du Cambodge : la côte où vivent les pêcheurs et les terres voisines où pousse le poivre de Kampot. Le même lieu concentre les arrivages, la vente de produits de la mer et les cuisines qui leur donnent une autre vie. C\'est ce voisinage entre l\'eau, les marchés et les assiettes qui a rendu Kep reconnaissable bien au-delà de sa taille.  Le crabe y occupe une place particulière. Mais pour raconter ce marché sans le réduire à une carte postale gourmande, il faut aussi parler des personnes qui en dépendent et de la nécessité de préserver les ressources dont elles vivent.',
    seoDescription: 'À Kep, au sud du Cambodge, découvrez le marché aux crabes, la pêche côtière, l’association au poivre de Kampot et les enjeux de préservation de la mer.',
    readingTime: '5 min',
    sections: [
      {
        title: 'Kep, une ville tournée vers la mer',
        paragraphs: [
          'Kep se trouve sur la côte méridionale du Cambodge, près de Kampot et du golfe de Thaïlande. Sa réputation balnéaire est ancienne, mais elle ne résume pas les activités de la ville. La pêche et la vente de produits marins y tiennent également une place visible, en particulier autour du marché connu sous le nom de Psar Kdam, le marché aux crabes.',
          'La proximité de Kampot compte dans cette géographie culinaire. En peu de distance, on passe des terres agricoles au bord de mer. Il serait pourtant trompeur de faire comme si toute l\'économie de Kep reposait sur un seul plat ou comme si chaque repas local était nécessairement composé de crabe.',
          'Le marché est un bon point de départ pour comprendre le lieu : il relie des métiers différents sans les confondre. Entre le produit encore vivant, le commerce, la préparation et le service, plusieurs personnes interviennent avant qu\'une spécialité arrive à table.'
        ]
      },
      {
        title: 'De la pêche au marché',
        paragraphs: [
          'Les crabes nageurs bleus font partie des ressources marines recherchées le long des côtes cambodgiennes. Ils constituent une source de revenu importante pour certaines communautés de pêcheurs. Leur présence dans les marchés de Kep rappelle qu\'un produit réputé dépend d\'abord du travail effectué en mer.',
          'À proximité du marché, des paniers et des casiers servent à conserver ou à présenter une partie des prises. Des vendeuses et des vendeurs participent au tri, à la vente et parfois à l\'organisation de la préparation. Leur rôle ne doit pas être effacé derrière le mot « spécialité » : le commerce côtier repose sur des compétences concrètes et sur des échanges avec les pêcheurs.',
          'Les formes de vente, les arrivages et la disponibilité peuvent varier. Plutôt que de décrire des horaires, un prix ou une journée de pêche que nous n\'avons pas observés, retenons ce que l\'on peut établir : le marché fait le lien entre des ressources marines, des métiers et les personnes venues se fournir ou manger.'
        ]
      },
      {
        title: 'Pourquoi le crabe est devenu l\'image de Kep',
        paragraphs: [
          'Le crabe occupe une place singulière dans la représentation de Kep. On le retrouve dans les descriptions du marché, dans les assiettes associées à la ville et jusque dans ses images touristiques. Cette notoriété peut donner l\'impression d\'une tradition immuable, alors que les habitudes de consommation et les possibilités de pêche évoluent.',
          'Le nom courant de « crabe bleu » désigne ici les crabes nageurs présents dans les eaux côtières. Il faut rester prudent avec les appellations commerciales : elles peuvent mélanger plusieurs dénominations et ne remplacent pas une identification précise de l\'espèce lorsqu\'elle est nécessaire.',
          'Ce qui rend le marché intéressant ne tient pas seulement à la couleur d\'une carapace. C\'est la continuité entre le produit de la mer, le travail des personnes qui le vendent et la cuisine pratiquée sur place. Cette continuité n\'empêche ni les changements économiques ni les tensions sur la ressource.'
        ]
      },
      {
        title: 'Le poivre de Kampot rencontre le crabe',
        paragraphs: [
          'Parmi les associations culinaires de la région, celle du crabe avec du poivre vert frais de Kampot est particulièrement connue. Le contraste a du sens : la chair délicate du crustacé et le parfum végétal, vif, du poivre racontent deux activités voisines, la pêche d\'un côté et l\'agriculture de l\'autre.',
          'Cette rencontre ne signifie pas que les producteurs de poivre et les pêcheurs pratiquent les mêmes métiers, ni que tous les crabes servis à Kep sont nécessairement pêchés dans les eaux les plus proches. Elle illustre plutôt la manière dont la cuisine peut rapprocher plusieurs produits d\'un territoire.',
          'Pour comprendre comment le poivre est cultivé, récolté et protégé par une indication géographique, il faut se tourner vers le Carnet consacré à Kampot. Ici, l\'intérêt est ailleurs : dans la rencontre entre ce qui arrive du littoral et ce que les terres voisines apportent à l\'assaisonnement.'
        ]
      },
      {
        title: 'La mer n\'est pas une ressource infinie',
        paragraphs: [
          'La renommée du crabe de Kep pose aussi une question moins souvent racontée : comment continuer à vivre de cette pêche lorsque la pression sur la ressource augmente ? Des travaux menés depuis plusieurs années dans la région documentent les difficultés de gestion des stocks de crabes et la nécessité de protéger les habitats côtiers.',
          'En 2026, des opérations de restauration des populations de crabes nageurs ont été soutenues dans des communautés de pêche de Kep et de Kampot. Elles s\'inscrivent dans un ensemble plus vaste d\'initiatives pour renforcer la résilience des moyens de subsistance face aux changements environnementaux.',
          'Ces actions ne prouvent pas, à elles seules, que les populations de crabes sont désormais rétablies ou que chaque capture vendue au marché est durable. Elles montrent en revanche que la préservation des ressources est devenue un enjeu concret, pour le milieu marin comme pour les personnes dont la pêche constitue une source de revenus.'
        ]
      },
      {
        title: 'Ce que le marché raconte de la cuisine cambodgienne',
        paragraphs: [
          'À Kep, le marché ne vend pas uniquement du crabe. D\'autres poissons et produits de la mer y ont leur place, aux côtés de condiments et de préparations qui répondent à des usages variés. Regarder cet ensemble évite de résumer la cuisine côtière à une seule recette devenue célèbre.',
          'Le poivre rappelle les fermes de Kampot ; les paniers de produits marins évoquent le travail des pêcheurs ; les marchés mettent en contact vendeurs, cuisiniers, habitants et voyageurs. Mais ce lieu n\'est pas un décor figé. Il dépend des saisons, des ressources et des choix collectifs sur la manière de continuer à pêcher.',
          'Si le marché aux crabes de Kep mérite un Carnet, c\'est précisément parce qu\'il ne raconte pas seulement une saveur. Il donne à voir comment une spécialité relie la mer, les terres, des métiers et des questions d\'avenir.'
        ]
      }
    ],
    image: '/images/cuisine/kep-crab-market-1280.webp',
    imageAlt: 'Le marché de Kep et ses visiteurs sous les auvents colorés, au Cambodge',
    imageWidth: 1280,
    imageHeight: 960,
    imageWidths: [480, 800, 1200, 1280],
    /** Visuel existant inchangé pour préserver le catalogue social ; à remplacer avant publication de C05. */
    socialImage: '/images/cuisine/kep-market-1600.webp',
    socialImageRole: 'article',
    sources: [
      { label: 'SEAFDEC — Filière et pêche du crabe nageur à Kep (juin 2020)', url: 'https://repository.seafdec.or.th/handle/20.500.12067/1471' },
      { label: 'FAO — Restauration des stocks de crabe à Kep et Kampot (15 juin 2026)', url: 'https://www.fao.org/cambodia/news/detail/850-000-blue-swimming-crablets-released-in-kampot-to-support-coastal-fisheries-and-climate-resilience/en' },
      { label: 'SEAFDEC — Gestion communautaire de la pêche à Angkaol', url: 'https://repository.seafdec.org/handle/20.500.12066/6449' },
      { label: 'OMPI — Poivre de Kampot et indication géographique', url: 'https://www.wipo.int/fr/web/lisbon-system/w/news/2021/news_0001' }
    ]
  },
  {
    slug: 'prahok-fermentation-umami',
    title: 'Prahok, quand la pêche devient patrimoine',
    eyebrow: 'Mémoire culinaire',
    intro: 'Au Cambodge, le prahok est bien plus qu\'un goût reconnaissable. Cette pâte de poisson fermenté relie les tables à une histoire de rivières, de villages et de saisons de pêche. Derrière un aliment conservé pour durer, il y a des générations de travail et une façon de vivre avec les variations de l\'eau.  Le prahok raconte aussi des réalités contemporaines : les revenus tirés du poisson, la place des femmes dans sa transformation, les échanges entre campagnes et villes, et les inquiétudes devant des ressources moins accessibles. C\'est cette histoire humaine et collective qui mérite sa place dans les Carnets, loin d\'un mode d\'emploi de fermentation.',
    seoDescription: 'Découvrez la saison du prahok au Cambodge, de décembre à février : cycle du Tonlé Sap, calendrier des pêches, savoir-faire et transmission du poisson fermenté.',
    readingTime: '5 min',
    sections: [
      {
        title: 'Le Tonlé Sap, un paysage qui change avec les saisons',
        paragraphs: [
          'Au centre du Cambodge, le lac Tonlé Sap est lié au Mékong par un système d\'eaux dont le mouvement varie fortement au cours de l\'année. Pendant la saison des pluies, l\'eau gagne les plaines et les zones inondées. Lorsque les niveaux redescendent, le paysage se transforme encore et les poissons se déplacent avec ces changements.',
          'Cette alternance rythme depuis longtemps la vie des communautés riveraines. On ne pêche pas partout de la même manière ni aux mêmes moments, et les activités de nombreuses familles ont dû composer avec la disponibilité saisonnière des poissons d\'eau douce.',
          'Le prahok appartient à ce paysage. Il rappelle qu\'une ressource abondante à certaines périodes peut devenir plus rare à d\'autres. Mais le Tonlé Sap n\'est pas la seule région du Cambodge où l\'on connaît ce produit : son histoire s\'étend au-delà des rives du lac, par les déplacements de personnes et les échanges de marchandises.'
        ]
      },
      {
        title: 'La saison du prahok : de décembre à février',
        paragraphs: [
          'À la fin de la mousson, le Tonlé Sap se vide progressivement vers le Mékong. Les poissons quittent les zones inondées et rejoignent les cours d’eau. Les pêches migratoires connaissent généralement leurs périodes les plus abondantes en décembre et janvier ; l’activité peut encore se poursuivre en février.',
          'Ce rendez-vous revient chaque année, mais les dates précises varient. Les observations de la Commission du Mékong montrent que les prises augmentent souvent dans les jours précédant la pleine lune. Les niveaux d’eau et les conditions météorologiques jouent également un rôle.',
          'Au fil de la saison, l’administration cambodgienne des pêches informe les familles et les professionnels des périodes favorables. C’est le moment de s’approvisionner en poissons d’eau douce pour préparer le prahok, mais aussi des poissons séchés ou fumés et de la sauce de poisson.',
          'La saison du prahok est donc d’abord celle de sa fabrication. Il se déguste toute l’année : un peu dans les soupes et les sauces, ou en ingrédient central du prahok ktis, une préparation au poisson fermenté et au lait de coco.'
        ]
      },
      {
        title: 'Quand le poisson reliait les villages aux rivières',
        paragraphs: [
          'Dans des récits historiques sur les campagnes cambodgiennes, la période des pêches importantes était aussi une période de mouvement. Des familles venant de régions éloignées rejoignaient les rivières ou les marchés pour obtenir du poisson, parfois en échangeant du riz. Ces voyages reliaient des territoires agricoles à des lieux de pêche.',
          'La conservation du poisson permettait d\'étendre la présence de cette ressource au-delà de la période où les prises étaient les plus importantes. La pâte de poisson fermenté est ainsi devenue une composante durable du paysage alimentaire, particulièrement là où l\'accès régulier au poisson frais pouvait varier selon les saisons et les distances.',
          'Les moyens de transport, les marchés et la distribution ont depuis changé ces relations. Il serait trompeur de décrire tous les villages actuels comme s\'ils suivaient encore un même trajet ancien. Ce qui demeure, c\'est le lien entre le produit, la géographie et l\'organisation économique des échanges.'
        ]
      },
      {
        title: 'Des savoirs et des revenus portés par des productrices',
        paragraphs: [
          'Autour du Tonlé Sap, la transformation du poisson représente aussi une activité professionnelle. Dans certaines communautés étudiées, de nombreuses femmes y jouent un rôle central : elles organisent le travail, achètent des prises, vendent le produit fini et composent avec les besoins de leur foyer.',
          'Leur savoir-faire ne se réduit pas à une tâche domestique. Pour certaines, produire du prahok signifie exercer un métier, gagner un revenu et maintenir une compétence acquise auprès de proches. La qualité de ce qu\'elles proposent fait aussi partie de leur réputation professionnelle.',
          'Cette réalité ne doit pas devenir un cliché selon lequel toutes les Cambodgiennes prépareraient le prahok ou seraient responsables de transmettre seules la cuisine du pays. Les parcours sont différents d\'un village à l\'autre, et la place des femmes dans ces métiers dépend aussi des possibilités économiques et de l\'histoire de chaque famille.'
        ]
      },
      {
        title: 'Un produit de terroirs, de marchés et de goûts différents',
        paragraphs: [
          'Le prahok n\'est pas une préparation strictement identique dans tous les foyers et sur tous les marchés. Selon les territoires, les poissons disponibles et les préférences locales, on rencontre des formes et des caractères distincts. Cette diversité donne au produit une valeur qui dépasse l\'idée d\'un simple assaisonnement standardisé.',
          'Les circuits de vente relient les pêcheurs, les personnes chargées de la transformation, les commerçants et les familles qui achètent le prahok. Les marchés des villes accueillent ainsi des productions venues d\'autres régions. Les évolutions des transports ont modifié la manière dont ces produits circulent.',
          'Il y a dans ces échanges une histoire de savoirs, de réputations et de choix de consommation. Pour certaines familles, la préférence pour un prahok particulier peut rappeler une région ou une habitude familière. Ces attachements ne sont pas mesurables à l\'échelle d\'un pays entier, mais ils éclairent ce qu\'un aliment peut représenter au-delà de sa fonction dans une assiette.'
        ]
      },
      {
        title: 'Préserver le prahok, c\'est aussi préserver une ressource',
        paragraphs: [
          'Les communautés de pêche du Tonlé Sap sont confrontées à des changements environnementaux et économiques. Dans certaines zones étudiées, la disponibilité de petits poissons a diminué ou leur accès est devenu plus coûteux. Les productrices de prahok doivent alors s\'adapter, parfois en réduisant leur activité ou en cherchant d\'autres revenus.',
          'Une autre tension apparaît lorsque des petits poissons autrefois destinés à l\'alimentation humaine sont utilisés pour nourrir des poissons d\'élevage. Ce déplacement de la demande pose une question de partage des ressources, notamment pour les ménages qui dépendent encore du poisson accessible localement.',
          'Aucune de ces observations ne suffit à annoncer la disparition du prahok dans tout le Cambodge. Elles montrent plutôt que préserver une tradition culinaire ne consiste pas seulement à en répéter le nom : il faut aussi regarder les conditions de vie et l\'environnement des personnes qui la rendent possible.'
        ]
      },
      {
        title: 'Une mémoire vivante, pas une recette figée',
        paragraphs: [
          'Parler du prahok uniquement par son odeur ferait passer à côté de l\'essentiel. Il est lié à l\'histoire alimentaire de nombreuses familles et à des activités qui ont évolué au gré des saisons, des marchés et des déplacements. Sa place dans la culture cambodgienne est aussi celle d\'un produit sur lequel des personnes ont bâti une compétence et parfois leur métier.',
          'Cette histoire ne se limite ni à une époque lointaine ni à une seule façon de manger. Les usages, les formes et les circuits de vente changent. Certaines familles continuent de produire du prahok ; d\'autres l\'achètent ou l\'utilisent occasionnellement. La diversité ne contredit pas le patrimoine : elle en fait partie.',
          'C\'est pourquoi ce Carnet parle d\'abord des eaux du Tonlé Sap, des échanges entre villages et du travail de celles et ceux qui vivent de la pêche. Ce sont les personnes, les paysages et les savoirs transmis entre générations que le prahok nous invite à comprendre.'
        ]
      }
    ],
    image: '/images/cuisine/carnet-prahok-tonle-sap-1536.webp',
    imageAlt: 'Scène illustrative de pêcheurs, vendeuses et embarcations dans un village lacustre inspiré du Tonlé Sap',
    imageWidth: 1536,
    imageHeight: 1024,
    imageWidths: [480, 800, 1200, 1536],
    socialImage: '/images/cuisine/prahok-1600.webp',
    socialImageRole: 'article',
    gallery: [{
      image: '/images/actualites/prahok-broyage-battambang-960.webp',
      imageAlt: 'Un producteur broie du poisson fermenté pour fabriquer du prahok',
      caption: 'Broyage du poisson fermenté à Battambang, 21 septembre 2012. Photographie d’archives.',
      credit: 'Cristina Bejarano / Wikimedia Commons · CC BY 2.0 · redimensionnement',
      source: 'https://commons.wikimedia.org/wiki/File:Prahoc_market_(8198458865).jpg',
      width: 960,
      height: 1280
    }],
    sources: [
      { label: 'LeGrand, Borarin et Young (mai 2020) — Tonlé Sap, culture et conservation du poisson', url: 'https://link.springer.com/article/10.1186/s42779-019-0027-1' },
      { label: 'Food and Foodways (2025) — femmes productrices et enjeux sociaux du prahok', url: 'https://doi.org/10.1080/07409710.2025.2564492' },
      { label: 'Regional Environmental Change (octobre 2026) — petits poissons entre alimentation et élevage', url: 'https://link.springer.com/article/10.1007/s10113-026-02706-8' },
      { label: 'FAO — profil des pêches et produits transformés au Cambodge', url: 'https://www.fao.org/fishery/facp/KHM/en' },
      {"label": "Commission du Mékong — pêcheries migratoires du Tonlé Sap, p. 115", "url": "https://www.mrcmekong.org/?document_id=01BMXYOADTBKEQ6CLANVHLRSLXESJHEGL2&download_document=1&name=The-Stationary-Trawl-%28Dai%29-Fisheries-of-the-Tonle-Sap-Great-Lake-System%2C-Cambodia.pdf#page=141"},
      {"label": "FAO — Pêcheries du Cambodge, 13 janvier 2025", "url": "https://www.fao.org/cambodia/news/detail/cambodia-s-fisheries-in-focus--dr.-manuel-barange-s-visit-highlights-sustainability-and-opportunities/en"}
    ]
  },
  {
    slug: 'construire-repas-cambodgien',
    title: 'Le repas cambodgien : riz, plats et partage',
    eyebrow: 'Vie quotidienne',
    intro: 'Au Cambodge, un repas familial réunit souvent plusieurs plats à partager autour du riz : une soupe, du poisson, des légumes ou une grillade. Chacun se sert selon son appétit, au fil de la conversation. Cette façon de manger dit beaucoup de la cuisine khmère, mais aussi de la place accordée aux proches et aux invités. Comment s’organise le repas cambodgien et que nous apprend-il des habitudes de table ?',
    seoDescription: 'Découvrez le repas cambodgien : la place du riz, les soupes et les plats à partager, les saveurs khmères et les traditions de table en famille.',
    readingTime: '3 min',
    sections: [
      {
        title: 'Le riz, au cœur du repas cambodgien',
        paragraphs: [
          'Le riz blanc accompagne une grande partie des repas quotidiens au Cambodge. Servi dans un bol ou une assiette, il se mange avec les plats disposés à portée des convives.',
          'Sa saveur douce contraste avec les bouillons acidulés, les poissons grillés et les sauces plus relevées. On passe ainsi d’une bouchée de riz à une cuillerée de soupe ou à quelques légumes.',
          'Le riz occupe aussi une place dans le langage courant. Demander à quelqu’un s’il a déjà mangé du riz revient souvent à lui demander s’il a pris son repas. Une façon familière de prendre de ses nouvelles.'
        ]
      },
      {
        title: 'Comment se compose un repas khmer ?',
        paragraphs: [
          'À la maison, plusieurs préparations sont souvent servies ensemble. Le riz est individuel, tandis que les soupes, les légumes, les plats de poisson ou de viande se partagent.',
          'Le samlor, terme khmer qui désigne les soupes, illustre bien cette habitude. Un bouillon au tamarin peut côtoyer un poisson grillé ou des légumes sautés : les saveurs se répondent au cours du repas.',
          'Le prahok, pâte de poisson fermenté, apporte du caractère à certaines préparations. Les légumes frais et les herbes offrent un contraste de texture et de goût. La composition varie selon les produits disponibles et les habitudes de chaque foyer.'
        ]
      },
      {
        title: 'Les traditions de partage et d’hospitalité',
        paragraphs: [
          'Au cours d’un repas commun, les plats restent accessibles à tous. Chacun peut goûter différentes préparations et se resservir en fonction de sa faim.',
          'L’accueil d’un invité passe volontiers par une invitation à manger. Dans de nombreuses familles, les aînés et les visiteurs font l’objet d’une attention particulière au moment de servir.',
          'L’hospitalité se manifeste dans des gestes simples : rapprocher un plat, proposer une autre portion ou réserver une part à un proche absent. Ces gestes prennent des formes différentes d’une famille à l’autre.'
        ]
      },
      {
        title: 'Le partage des repas entre proches et voisins',
        paragraphs: [
          'L’entraide alimentaire ne s’arrête pas toujours au foyer. Des échanges de nourriture entre voisins ont notamment été documentés dans des quartiers urbains confrontés à la précarité.',
          'Donner une portion de riz ou partager un plat peut apporter un soutien immédiat à une personne qui manque de ressources. Ces échanges entretiennent aussi les relations de voisinage.',
          'Ils ne font pas disparaître les difficultés économiques. Ils rappellent cependant que, dans certaines situations, un repas représente aussi une forme concrète d’entraide.'
        ]
      },
      {
        title: 'Les habitudes de table au Cambodge aujourd’hui',
        paragraphs: [
          'Les repas quotidiens évoluent avec les horaires de travail, les déplacements et la vie familiale. À Phnom Penh comme dans les autres villes, on peut manger à la maison, au marché ou dans un petit restaurant de quartier.',
          'Les petits-déjeuners à base de nouilles de riz, comme le num banh chok, montrent que le riz servi en grains n’est pas la seule base de l’alimentation cambodgienne.',
          'Les réunions familiales et les fêtes offrent d’autres occasions de se retrouver autour de plusieurs plats. Les familles cambodgiennes installées à l’étranger adaptent également leurs habitudes aux produits disponibles et à leur mode de vie.'
        ]
      },
      {
        title: 'La cuisine khmère, une tradition familiale',
        paragraphs: [
          'Les habitudes de table se transmettent autant par les repas que par les recettes. En mangeant ensemble, les enfants découvrent les associations de saveurs et les préparations appréciées dans leur famille.',
          'Les plats changent avec les saisons, les occasions et les générations. Une soupe familière, un poisson grillé ou le parfum d’une préparation aux herbes peuvent néanmoins rester associés à des souvenirs de famille.',
          'Découvrir la cuisine cambodgienne, c’est donc aussi observer la manière dont les plats se complètent et se partagent. Le repas raconte une culture vivante, qui continue d’évoluer au rythme de ceux qui la font vivre.'
        ]
      }
    ],
    image: '/images/cuisine/v19-table-partage-desktop-1440.webp',
    imageAlt: 'Illustration éditoriale de convives partageant des plats et du riz autour d’une table',
    imageWidth: 1440,
    imageHeight: 810,
    imageWidths: [800, 1200, 1440],
    socialImage: '/images/cuisine/v19-table-partage-desktop-1440.webp',
    socialImageRole: 'illustration',
    sources: [
      { label: 'Chef Nak — guide des tables et repas cambodgiens', url: 'https://www.chefnak.com/cambodian-cuisine-guide' },
      { label: 'Recherche en santé publique — enquête qualitative sur les choix alimentaires des familles', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13499906/' },
      { label: 'Environment and Urbanization (2019) — entraide alimentaire entre voisins en situation urbaine précaire', url: 'https://journals.sagepub.com/doi/10.1177/0956247819863246' },
      { label: 'Étude méthodologique — quantification des plats partagés et des portions', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9545030/' }
    ]
  },
  kampongSpeuPalmSugar,
  fruitsSaisons,
];
