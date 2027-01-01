export interface GlossaryEntry {
  slug: string;
  term: string;
  short: string;
  href?: string;
  family?: 'Base aromatique' | 'Herbe & racine' | 'Condiment' | 'Cuisson & plat' | 'Produit';
  fruit?: boolean;
  culinaryUse?: string;
  cue?: string;
}

export const glossaryEntries: GlossaryEntry[] = [
  {
    slug: 'kroeung',
    term: 'Kroeung',
    short: 'Famille de pâtes fraîches d’aromates pilés. Citronnelle, galanga, curcuma, combava, ail et échalote peuvent s’y retrouver selon le plat.',
    href: '/ingredients/kroeung/',
    family: 'Base aromatique',
    culinaryUse: 'On l’utilise dans les currys, marinades, soupes et amok. Il se prépare avant la cuisson pour bien libérer le parfum des aromates.',
    cue: 'La pâte doit sentir frais et citronné avant même d’être chauffée.'
  },
  {
    slug: 'prahok',
    term: 'Prahok',
    short: 'Préparation cambodgienne de poisson fermenté, salée et très umami. Elle s’utilise comme assaisonnement, dans des sauces ou comme composante forte d’un plat.',
    href: '/ingredients/prahok/',
    family: 'Condiment',
    culinaryUse: 'Ajoutez-en peu à peu dans une sauce, une soupe ou un plat mijoté : il apporte à la fois du sel et beaucoup d’umami.',
    cue: 'Commencez par une petite quantité : son goût est puissant et il peut être plus ou moins salé selon le produit.'
  },
  {
    slug: 'poivre-de-kampot',
    term: 'Poivre de Kampot',
    short: 'Poivre cultivé dans la région de Kampot. Selon sa maturité, il peut être vif, floral, fruité ou plus profond.',
    href: '/ingredients/poivre-de-kampot/',
    family: 'Produit',
    culinaryUse: 'À moudre au dernier moment, dans le lok lak, avec les produits de la mer ou dans un condiment au citron vert.',
    cue: 'Un bon poivre fraîchement moulu doit rester parfumé plusieurs secondes après la première chaleur.'
  },
  {
    slug: 'tamarin',
    term: 'Tamarin',
    short: 'Pulpe acidulée et fruitée utilisée pour apporter une acidité ronde aux soupes, sauces et préparations aigres-douces.',
    href: '/ingredients/tamarin/',
    family: 'Produit',
    culinaryUse: 'Diluez la pulpe, filtrez-la puis ajoutez-la petit à petit dans les sauces et les soupes jusqu’à obtenir l’acidité qui vous plaît.',
    cue: 'L’acidité est plus ronde que celle du citron et laisse une légère note fruitée.'
  },
  {
    slug: 'citronnelle',
    term: 'Citronnelle',
    short: 'Tige aromatique fraîche, citronnée et légèrement végétale. Le cœur tendre se hache ou se pile très finement dans les kroeung et marinades.',
    family: 'Herbe & racine',
    culinaryUse: 'Retirer les couches externes dures, garder le cœur tendre et hacher très finement avant de piler.',
    cue: 'Le parfum doit être net, citronné et végétal, sans amertume fibreuse.'
  },
  {
    slug: 'galanga',
    term: 'Galanga',
    short: 'Rhizome aromatique plus ferme et plus camphré que le gingembre, avec des notes citronnées et poivrées.',
    family: 'Herbe & racine',
    culinaryUse: 'Le trancher très finement ou le piler avec la citronnelle dans les bases aromatiques.',
    cue: 'Plus résineux et camphré que le gingembre, avec une texture beaucoup plus ferme.'
  },
  {
    slug: 'curcuma',
    term: 'Curcuma frais',
    short: 'Rhizome terreux, chaud et légèrement amer qui apporte sa belle couleur jaune et une saveur plus chaude à certains kroeung.',
    family: 'Herbe & racine',
    culinaryUse: 'À piler dans certains kroeung pour apporter couleur, chaleur et une légère amertume.',
    cue: 'Le frais colore immédiatement les doigts et dégage une odeur terreuse plus vive que la poudre.'
  },
  {
    slug: 'combava',
    term: 'Combava',
    short: 'Agrume très parfumé. Le zeste et les feuilles apportent une note verte, citronnée et très persistante.',
    family: 'Herbe & racine',
    culinaryUse: 'Prélever très peu de zeste sans la partie blanche ; les feuilles se cisèlent très finement ou infusent.',
    cue: 'Une petite quantité suffit : on doit sentir son parfum citronné sans qu’il couvre les autres aromates.'
  },
  {
    slug: 'sucre-de-palme',
    term: 'Sucre de palme',
    short: 'Sucre aux notes caramélisées utilisé pour arrondir l’acidité, le piment et les saveurs salées sans donner une sensation simplement sucrée.',
    family: 'Condiment',
    culinaryUse: 'Il adoucit une sauce trop vive, équilibre le tamarin et atténue un assaisonnement un peu trop salé.',
    cue: 'Le plat doit paraître plus rond, sans donner l’impression d’avoir simplement ajouté du sucre.'
  },
  {
    slug: 'sauce-poisson',
    term: 'Sauce de poisson',
    short: 'Condiment liquide salé et fermenté utilisé pour assaisonner, renforcer l’umami et équilibrer une sauce ou une marinade.',
    family: 'Condiment',
    culinaryUse: 'Ajoutez-la par petites touches dans les marinades, les sauces et les plats mijotés : elle sale et renforce le goût.',
    cue: 'Après l’ajout, le plat doit être plus savoureux sans goûter uniquement la sauce de poisson.'
  },
  {
    slug: 'lait-de-coco',
    term: 'Lait de coco',
    short: 'Liquide onctueux extrait de la chair de coco. Il apporte rondeur, matière et douceur aux currys et à l’amok.',
    family: 'Produit',
    culinaryUse: 'Dans l’amok et les currys, il apporte matière et douceur ; éviter de le faire bouillir brutalement trop longtemps.',
    cue: 'Un lait de coco riche donne une texture souple et satinée, pas aqueuse.'
  },
  {
    slug: 'feuille-bananier',
    term: 'Feuille de bananier',
    short: 'Feuille utilisée comme contenant ou enveloppe de cuisson et de service. Elle ne se mange pas mais participe à la présentation et à la cuisson douce.',
    family: 'Cuisson & plat',
    culinaryUse: 'Assouplir brièvement à la chaleur avant de plier pour former une coupe ou envelopper une préparation.',
    cue: 'La feuille devient plus souple et brillante quand elle est prête à être pliée.'
  },
  {
    slug: 'amok',
    term: 'Amok',
    short: 'Préparation cambodgienne parfumée au kroeung, souvent au poisson, liée avec coco et œuf puis cuite doucement jusqu’à une texture souple.',
    href: '/recettes/amok-trey/',
    family: 'Cuisson & plat',
    culinaryUse: 'Cuire doucement pour obtenir une préparation liée mais encore moelleuse ; servir avec du riz.',
    cue: 'La surface doit être prise sans devenir sèche, l’intérieur restant souple et parfumé.'
  },
  {
    slug: 'lok-lak',
    term: 'Lok Lak',
    short: 'Plat de bœuf rapidement saisi, servi avec crudités et un condiment acidulé au poivre. La réussite tient surtout à la cuisson vive.',
    href: '/recettes/lok-lak/',
    family: 'Cuisson & plat',
    culinaryUse: 'Saisir le bœuf en petites quantités à feu très vif puis servir immédiatement avec le condiment poivré-acidulé.',
    cue: 'Les cubes doivent être colorés dehors sans baigner dans leur jus.'
  },
  {
    slug: 'basilic-asiatique',
    term: 'Basilic asiatique',
    short: 'Herbe fraîche aux notes anisées ou épicées selon la variété. Elle s’ajoute souvent en fin de cuisson pour garder son parfum.',
    family: 'Herbe & racine',
    culinaryUse: 'Ajouter en fin de cuisson ou au service pour préserver les huiles aromatiques.',
    cue: 'Les feuilles doivent rester fraîches et très odorantes ; la chaleur prolongée les ternit vite.'
  },
  {
    slug: 'riz-jasmin',
    term: 'Riz jasmin',
    short: 'Riz long parfumé servi avec de nombreux plats. Sa texture légère absorbe sauces et jus sans prendre le dessus sur les aromates.',
    family: 'Produit',
    culinaryUse: 'Servir chaud pour absorber les sauces, jus et condiments sans masquer les aromates.',
    cue: 'Les grains doivent rester distincts, souples et légèrement parfumés.'
  },
  {
    slug: 'ail',
    term: 'Ail',
    short: 'Bulbe formé de petites gousses à la peau fine, au goût fort et piquant une fois pilé ou haché. C’est l’une des bases aromatiques les plus présentes dans la cuisine cambodgienne.',
    family: 'Base aromatique',
    culinaryUse: 'Il entre dans la composition des kroeung, aux côtés de la citronnelle et du galanga, et il parfume de nombreux sautés, marinades et soupes.',
    cue: 'Un bon ail a des gousses fermes et serrées, sans germe vert ni taches ; il se conserve au sec, à l’air libre.'
  },
  {
    slug: 'oignon',
    term: 'Oignon',
    short: 'Bulbe à la chair juteuse, vif et piquant quand il est cru, doux et fondant une fois cuit. Il apporte une note sucrée de fond à beaucoup de plats.',
    family: 'Base aromatique',
    culinaryUse: 'Il accompagne le lok lak en lamelles crues, entre dans les salades et fait partie des bases fondues des sautés et des samlor.',
    cue: 'Un oignon de qualité est lourd et ferme, à la peau sèche ; des germes verts signalent un oignon déjà vieux.'
  },
  {
    slug: 'coriandre',
    term: 'Coriandre',
    short: 'Herbe fraîche aux feuilles dentelées, au parfum citronné et légèrement poivré. C’est l’une des herbes de finition les plus courantes.',
    family: 'Herbe & racine',
    culinaryUse: 'Ses feuilles parfument les soupes comme le kuy teav, les samlor et les salades, où leur fraîcheur contraste avec les bouillons chauds.',
    cue: 'Elle se reconnaît à ses feuilles fines et à son parfum, qui se dégage dès qu’on la froisse ; fraîche, elle est d’un vert vif, sans feuilles jaunies.'
  },
  {
    slug: 'gingembre',
    term: 'Gingembre',
    short: 'Rhizome à la peau fine et beige, à la chair juteuse, piquante et citronnée. Il est plus vif et plus tendre que le galanga, auquel il est apparenté.',
    family: 'Herbe & racine',
    culinaryUse: 'Il parfume les sautés comme le cha kney, les marinades et certaines soupes, où il apporte à la fois chaleur et fraîcheur.',
    cue: 'Le gingembre frais a une peau lisse et tendue et une chair qui casse nettement ; un rhizome ridé et léger a perdu son jus.'
  },
  {
    slug: 'anis-etoile',
    term: 'Anis étoilé',
    short: 'Fruit séché en forme d’étoile à huit branches, au parfum doux et anisé, très reconnaissable. Son goût rappelle celui de la réglisse et du fenouil.',
    family: 'Produit',
    culinaryUse: 'Il parfume les bouillons longs, comme celui du kuy teav, et les plats mijotés au caramel comme le kaw.',
    cue: 'Les étoiles entières, aux branches régulières et brunes, sont les plus parfumées ; réduit en poudre, l’anis étoilé perd vite son arôme.'
  },
  {
    slug: 'clou-de-girofle',
    term: 'Clou de girofle',
    short: 'Bouton floral séché, brun et dur, en forme de petit clou. Son parfum est chaud, puissant, presque médicinal.',
    family: 'Produit',
    culinaryUse: 'Il parfume en très petite quantité certains bouillons et plats mijotés, où il se remarque en arrière-plan plutôt qu’au premier plan.',
    cue: 'Un clou de qualité est brun foncé et entier, avec sa petite tête ronde ; friable et terne, il a perdu son huile parfumée.'
  },
  {
    slug: 'ciboule',
    term: 'Ciboule',
    short: 'Oignon jeune récolté avec sa longue tige verte. Le blanc est doux, le vert a une fraîcheur proche de celle de la ciboulette.',
    family: 'Herbe & racine',
    culinaryUse: 'Elle garnit les soupes comme le kuy teav et les sautés, dont elle relève à la fois le goût et la présentation.',
    cue: 'Elle se reconnaît à ses tiges vertes bien droites et à son petit bulbe blanc à peine formé ; des tiges flétries indiquent un produit fatigué.'
  },
  {
    slug: 'feuilles-de-combava',
    term: 'Feuilles de combava',
    short: 'Feuilles du combava, brillantes, vert foncé et comme doublées d’une seconde feuille. Leur parfum d’agrume est intense, proche du zeste du fruit — l’entrée « Combava » du glossaire concerne le fruit lui-même.',
    family: 'Herbe & racine',
    culinaryUse: 'Elles parfument l’amok, les currys et les soupes, où leur arôme citronné est l’une des signatures de la cuisine khmère.',
    cue: 'Elles se reconnaissent à leur forme en deux lobes soudés et à leur parfum, qui se libère dès qu’on les froisse entre les doigts.'
  },
  {
    slug: 'liseron-deau',
    term: 'Liseron d’eau',
    short: 'Légume aquatique aux longues tiges creuses et aux feuilles tendres, en forme de lance. Très courant sur les marchés cambodgiens, il a un goût vert et délicat.',
    family: 'Produit',
    culinaryUse: 'Il est le légume du cha trakuon, le sauté à l’ail, et il entre aussi dans certaines soupes, où ses tiges restent croquantes.',
    cue: 'Il se reconnaît à ses tiges creuses qui craquent sous les doigts ; des tiges molles et des feuilles jaunies signalent un légume passé.'
  },
  {
    slug: 'piment',
    term: 'Piment',
    short: 'Petit fruit allongé, vert puis rouge à maturité, employé frais ou séché. Sa force varie beaucoup selon les variétés, de doux à très brûlant.',
    family: 'Produit',
    culinaryUse: 'Dans la cuisine cambodgienne, il relève les sauces, les salades et le prahok ktis avec mesure : il accompagne les plats plus qu’il ne les domine.',
    cue: 'Un piment frais a la peau lisse, tendue et brillante ; les petits piments oiseau comptent parmi les plus forts.'
  },
  {
    slug: 'sauce-soja',
    term: 'Sauce soja',
    short: 'Sauce fermentée à base de soja, liquide, brune et salée. Son goût est franc, avec une profondeur qui vient de la fermentation.',
    family: 'Condiment',
    culinaryUse: 'Elle assaisonne les marinades des viandes grillées, les sautés et certaines sauces à tremper, aux côtés de la sauce de poisson ou à sa place.',
    cue: 'Une sauce soja de qualité a une odeur fermentée nette, sans aigreur ; elle se conserve longtemps à l’abri de la lumière.'
  },
  {
    slug: 'sauce-huitre',
    term: 'Sauce à l’huître',
    short: 'Sauce épaisse et brune, à base d’extrait d’huître, salée avec une pointe sucrée. Sa texture enrobe et son goût est rond et profond.',
    family: 'Condiment',
    culinaryUse: 'Elle est caractéristique des sautés cambodgiens, de légumes ou de viande, auxquels elle donne liant et brillant, et elle entre aussi dans des marinades.',
    cue: 'Elle se reconnaît à sa consistance sirupeuse et à sa couleur brun foncé ; après ouverture, elle se garde au réfrigérateur.'
  },
  {
    slug: 'sauce-chili-douce',
    term: 'Sauce chili douce',
    short: 'Sauce rouge translucide, douce et légèrement pimentée, parsemée de morceaux de piment et d’ail. C’est la « sweet chili sauce » nommée dans l’article d’époque.',
    family: 'Condiment',
    culinaryUse: 'C’est la sauce d’accompagnement classique des fritures — nems, beignets, grillades — et une base fréquente des sauces aigre-douces.',
    cue: 'Sa douceur vient avant le piquant : le sucre domine en bouche, la chaleur du piment n’arrive qu’ensuite.'
  },
  {
    slug: 'persil',
    term: 'Persil',
    short: 'Herbe fraîche aux feuilles plates ou frisées, au goût vert et légèrement poivré. Elle appartient aux herbes de finition, comme la coriandre.',
    family: 'Herbe & racine',
    culinaryUse: 'Il apparaît en touche finale sur certains plats et dans les assiettes d’herbes qui accompagnent les soupes.',
    cue: 'Il se reconnaît à ses feuilles d’un vert soutenu et à son parfum herbacé discret ; des tiges jaunies ou molles indiquent une herbe fatiguée.'
  },
  {
    slug: 'fleur-de-bananier',
    term: 'Fleur de bananier',
    short: 'Utilisée en salade ou en soupe ; grosse fleur de couleur pourpre.',
    family: 'Produit'
  },
  {
    slug: 'cha',
    term: 'Cha (ឆា)',
    short: 'Sauter au wok à feu très vif, en remuant sans arrêt. C’est le geste de tous les plats « cha », parfumés au kroeung, au gingembre ou au poivre.',
    family: 'Cuisson & plat',
    culinaryUse: 'On le retrouve dans le cha kroeung : le poulet saute à feu vif avec la pâte d’aromates et les haricots encore croquants.',
    cue: 'Feu très vif et cuisson courte : les morceaux doivent dorer sans perdre leur jus.'
  },
  {
    slug: 'chean',
    term: 'Chean (ចៀន)',
    short: 'Frire dans l’huile chaude, à la poêle ou en bain d’huile, jusqu’à obtenir une surface dorée et croustillante.',
    family: 'Cuisson & plat',
    culinaryUse: 'C’est la cuisson des nems cambodgiens, les cha yaw, roulés dans la galette de riz puis frits jusqu’à être bien dorés.',
    cue: 'L’huile doit frémir autour de l’aliment sans fumer ; trop froide, l’aliment absorbe l’huile et devient gras.'
  },
  {
    slug: 'ang',
    term: 'Ang (អាំង)',
    short: 'Griller au-dessus des braises ou d’une flamme vive, pour une surface dorée et un léger parfum fumé.',
    family: 'Cuisson & plat',
    culinaryUse: 'Le porc du bai sach chrouk est ang : grillé jusqu’à être bien doré, puis servi sur le riz avec des pickles.',
    cue: 'On cherche de belles marques de grillade et des bords bien dorés, sans dessécher la viande.'
  },
  {
    slug: 'chom-hoy',
    term: 'Chom hoy (ចំហុយ)',
    short: 'Cuire à la vapeur, dans un panier ou une feuille de bananier, sans que l’aliment touche l’eau bouillante.',
    href: '/recettes/amok-trey/',
    family: 'Cuisson & plat',
    culinaryUse: 'L’amok trey cuit chom hoy : la préparation au kroeung et au lait de coco cuit doucement à la vapeur dans sa feuille de bananier.',
    cue: 'Une vapeur régulière, et un couvercle qu’on ouvre le moins possible : tout cuit de la même façon.'
  },
  {
    slug: 'rom-ngoah',
    term: 'Rom ngoah (រង្ងាស់)',
    short: 'Mijoter longtemps à feu doux, dans un bouillon ou une sauce, pour rendre les morceaux tendres et bien mélanger les saveurs.',
    href: '/recettes/samlor-kako/',
    family: 'Cuisson & plat',
    culinaryUse: 'Le samlor kako mijote ainsi : poisson, légumes, riz grillé et kroeung cuisent ensemble jusqu’à une soupe épaisse et parfumée.',
    cue: 'Un léger frémissement suffit : si ça bout trop fort, le bouillon devient trouble et les morceaux durcissent.'
  },
  {
    slug: 'dot',
    term: 'Dot (ដុត)',
    short: 'Rôtir au four ou près des braises, sans eau ni sauce, jusqu’à ce que la peau soit dorée et croustillante.',
    family: 'Cuisson & plat',
    culinaryUse: 'C’est la cuisson du poulet rôti des jours de fête, mariné aux aromates puis rôti entier jusqu’à être bien doré.',
    cue: 'La peau doit être bien sèche avant la cuisson : c’est ce qui la rend croustillante.'
  },
  {
    slug: 'dam-bay',
    term: 'Dam bay (ដាំបាយ)',
    short: 'Cuire le riz. Dam signifie cuire, bay le riz cuit : dam bay, c’est le premier geste de presque tous les repas khmers.',
    family: 'Cuisson & plat',
    culinaryUse: 'Un riz jasmin bien cuit accompagne soupes, grillades et plats en sauce : il absorbe les jus sans cacher leur goût.',
    cue: 'Des grains bien séparés, souples et parfumés : ni collants, ni durs au milieu.'
  },
  {
    slug: 'dam-teuk',
    term: 'Dam teuk (ដាំទឹក)',
    short: 'Faire bouillir l’eau (teuk, l’eau). C’est le point de départ des bouillons, des soupes et des nouilles.',
    href: '/recettes/kuy-teav/',
    family: 'Cuisson & plat',
    culinaryUse: 'Le bouillon du kuy teav commence ainsi, avant d’y cuire les viandes, les herbes et les nouilles de riz.',
    cue: 'On fait bien bouillir pour cuire, puis on baisse le feu pour garder le bouillon clair.'
  },
  {
    slug: 'samlor',
    term: 'Samlor (សម្លរ)',
    short: 'La soupe. C’est le mot qui ouvre le nom de la plupart des soupes khmères, du samlor kako au samlor machu.',
    href: '/recettes/samlor-kako/',
    family: 'Cuisson & plat',
    culinaryUse: 'Un samlor se sert presque toujours avec du riz : on mange une cuillerée de soupe, une cuillerée de riz, pour équilibrer le sel, l’acidité et les parfums.',
    cue: 'Une bonne soupe khmère cherche l’équilibre : salée, un peu acide et parfumée à la fois.'
  },
  {
    slug: 'mangue',
    term: 'Mangue (ស្វាយ)',
    short: 'Fruit sucré et parfumé. Bien mûr, il est fondant ; encore vert, il est croquant et un peu acide. Sa pleine saison va de mars à mai.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Mûre, elle se mange telle quelle ou en dessert ; verte, elle se râpe en salade avec de la sauce de poisson, des herbes et du piment.',
    cue: 'Une mangue mûre est un peu molle sous le doigt et sent fort le fruit près de la queue.'
  },
  {
    slug: 'durian',
    term: 'Durian (ទុរេន)',
    short: 'Le « roi des fruits » : une grosse coque pleine d’épines et une chair crémeuse qui sent très fort. Sa saison est courte, de mai à juillet, dès les premières pluies.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Il se mange frais, morceau par morceau, dès qu’on l’ouvre ; on le retrouve aussi en glaces et en desserts au lait de coco.',
    cue: 'Un durian mûr sent fort, sa coque commence à s’ouvrir et il sonne creux quand on le tapote.'
  },
  {
    slug: 'mangoustan',
    term: 'Mangoustan (មង្ឃុត)',
    short: 'La « reine des fruits » : une écorce violette épaisse qui cache des quartiers blancs, juteux, doux et acidulés. Pleine saison de mai à juillet.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Il se mange frais, simplement ouvert à la main ; on le sert souvent après le durian, car il est plus léger et plus frais.',
    cue: 'Choisissez-le avec une écorce un peu souple sous le doigt et une petite tige encore verte.'
  },
  {
    slug: 'ramboutan',
    term: 'Ramboutan (សាវម៉ាវ)',
    short: 'Petit fruit rond couvert de filaments rouges ou verts. Sa chair est translucide, douce et juteuse, autour d’un noyau. Récolte de juin à septembre.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Il se mange frais, ouvert avec les doigts, au marché ou en dessert.',
    cue: 'Plus la peau est rouge et les filaments souples, plus le fruit est frais ; ils brunissent en séchant.'
  },
  {
    slug: 'longane',
    term: 'Longane (មៀន)',
    short: 'Petit fruit rond à la coque fine et cassante. Sa chair translucide a un goût fin, proche du litchi mais plus doux. Celle de Pailin est réputée. Saison de juillet à octobre.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Fraîche, elle se mange par grappes au marché ; séchée, elle sert dans les infusions et les desserts sucrés.',
    cue: 'La coque doit être intacte et la chair, une fois écalée, claire et ferme.'
  },
  {
    slug: 'santol',
    term: 'Santol (កំពីងរាជ)',
    short: 'Fruit rond à la peau épaisse. Sa chair blanche, un peu cotonneuse, entoure les graines ; elle est douce ou bien acide selon que le fruit est mûr ou non. Saison de juin à août.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'On mange la chair autour des graines, nature ou avec un peu de sel et de piment ; pas tout à fait mûr, il donne un goût acide aux salades et aux soupes.',
    cue: 'Choisissez-le lourd, à la peau jaune sans taches brunes.'
  },
  {
    slug: 'jacquier',
    term: 'Jacquier (ខ្នុរ)',
    short: 'Le fruit du jacquier est l’un des plus gros fruits d’arbre : sous l’écorce rugueuse, des morceaux jaunes, sucrés et parfumés. Présent presque toute l’année, meilleur de mars à août.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Les morceaux mûrs se mangent frais ou en dessert ; le fruit jeune, encore sans beaucoup de goût, se cuisine dans les plats mijotés.',
    cue: 'Un jacquier mûr sent fort à travers l’écorce et sonne creux sous la main.'
  },
  {
    slug: 'fruit-du-dragon',
    term: 'Fruit du dragon (ស្រកានាគ)',
    short: 'Fruit d’un cactus, à la peau rose vif. Son nom khmer, sraka neak, veut dire « écailles de dragon ». Sa chair blanche ou rouge est pleine de petites graines noires ; elle est douce et rafraîchissante. Récoltes surtout de mai à octobre.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Il se mange à la cuillère, bien frais, ou en morceaux dans les salades de fruits et les jus.',
    cue: 'La peau doit être bien rose et souple, sans parties flétries.'
  },
  {
    slug: 'corossol',
    term: 'Corossol (ទៀបបារាំង)',
    short: 'Gros fruit vert à la peau souple hérissée de pointes molles, chair blanche fibreuse, crémeuse, douce et acidulée. On le trouve surtout en saison des pluies, d’avril à novembre.',
    href: '/culture/calendrier-des-fruits-du-cambodge/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Il se mange à la cuillère ou mixé en jus et en tuk krolok, le jus de fruits mixés vendu sur les marchés cambodgiens.',
    cue: 'Il est mûr quand la peau cède sous une légère pression et que les pointes s’écartent.'
  },
  {
    slug: 'noix-de-coco',
    term: 'Noix de coco (ដូង)',
    short: 'Le fruit du cocotier, présent toute l’année : jeune, on boit son eau et on racle sa chair tendre ; mûre, sa chair blanche et ferme donne le lait de coco.',
    href: '/recettes/chek-ktis/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Son lait parfume currys, amok et desserts ; râpée fraîche, elle garnit les douceurs au riz gluant.',
    cue: 'Secouez le fruit : on doit entendre l’eau bouger à l’intérieur.'
  },
  {
    slug: 'banane',
    term: 'Banane (ចេក)',
    short: 'Présente toute l’année, en de nombreuses variétés : la petite chek pong moan, « banane œuf de poule », est celle qu’on trouve le plus sur les marchés. Douce et parfumée, elle n’est jamais loin d’un dessert.',
    href: '/recettes/chek-ktis/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Elle se mange crue, frite, grillée dans sa feuille, ou cuite dans le lait de coco comme dans le chek ktis.',
    cue: 'Pour un dessert au lait de coco, choisissez des bananes mûres mais encore fermes.'
  },
  {
    slug: 'ananas',
    term: 'Ananas (ម្នាស់)',
    short: 'Fruit à la chair jaune, juteuse, sucrée et un peu acide, disponible toute l’année. Au Cambodge, on le mange aussi en morceaux avec du sel et du piment.',
    href: '/recettes/samla-mchou-yuon/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Il donne leur goût acide aux soupes comme le samla m’chou yuon et le samlor machu, et se mange frais en dessert.',
    cue: 'Un ananas mûr sent le fruit à la base et ses feuilles centrales se détachent sans forcer.'
  },
  {
    slug: 'papaye',
    term: 'Papaye (ល្ហុង)',
    short: 'Fruit allongé à la chair orange fondante et douce une fois mûr ; verte et croquante, elle se prépare en salade. Présente toute l’année.',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Mûre, elle se mange fraîche au petit déjeuner ou en dessert ; verte, râpée en salade relevée.',
    cue: 'Mûre, sa peau jaune-orangée cède légèrement sous le doigt.'
  },
  {
    slug: 'fruit-du-palmier-a-sucre',
    term: 'Fruit du palmier à sucre (ត្នោត)',
    short: 'Le fruit du thnot, le palmier à sucre qu’on voit partout au bord des rizières. Jeune, il donne de petites poches translucides, fraîches comme une gelée ; mûr, sa pulpe jaune parfume les gâteaux de riz. Le fruit frais se trouve surtout de décembre à mars.',
    href: '/culture/sucre-de-palme-kampong-speu/',
    family: 'Produit',
    fruit: true,
    culinaryUse: 'Les poches jeunes se mangent bien fraîches, nature ou en dessert ; la pulpe mûre colore et parfume le num akor, gâteau de riz au palmier.',
    cue: 'Les poches doivent être translucides et souples ; une fois le fruit ouvert, elles se gardent peu de temps.'
  }
];

export function getGlossaryEntries(slugs: string[]) {
  return glossaryEntries.filter((entry) => slugs.includes(entry.slug));
}
