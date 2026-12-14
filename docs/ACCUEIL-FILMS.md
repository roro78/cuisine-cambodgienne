# Accueil « Du marché à la tablée » — films et images

La refonte cinématographique de l'accueil (prototype validé le 13 décembre
2026) référence les binaires ci-dessous. Ils sont optimisés pour le web
(H.264, faststart, sans piste audio, posters WebP) et doivent être commités
tels quels, aux chemins indiqués, avant fusion de la PR.

## Films — `public/videos/accueil/`

| Fichier | Acte | Durée | Dimensions | Poids | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `kuy-teav-hero.mp4` | Hero, nouilles dans le bol | 10,0 s | 704×1248 | 1,9 Mo | `ad364d21c7c607f26f76f6ef272e364a71200357626edd3e8ebae8dfa7d15e5d` |
| `aromates-planche.mp4` | Six aromates sur la planche (tronqué à 7,45 s, avant le texte généré) | 7,5 s | 768×1152 | 1,5 Mo | `e6e64148184e101f7075f1a10fa239f73a2ab7885dff84406e63e7ed43ed59d3` |
| `mortier-kroeung.mp4` | COUPER / PILER / SENTIR | 10,0 s | 720×1280 | 2,4 Mo | `2a87ecb70275ae04d991292d35cf9cd73a4f16e8302c54976097b3540a8ce645` |
| `comptoir-recettes.mp4` | Quatre plats sur le comptoir (prolongé en 720×1558, fond vert profond, pour éviter le rognage cover mobile) | 10,0 s | 720×1558 | 1,7 Mo | `9dbf1019c87a99cf944fca98b651a0ff592154869acf8a1b0e6963d71296d4ff` |
| `desserts-chek-ktis.mp4` | Desserts (portion cinématographique dès 7,46 s de la source) | 2,6 s | 720×1280 | 0,6 Mo | `716c083e29accf90144a3318d42b798e58ddbc6b946cad185ff444d45ed20d6a` |
| `angkor-aube.mp4` | Finale Angkor au lever du soleil | 10,0 s | 720×1280 | 3,3 Mo | `b3221e60a6534bb246d3c8113bc2c87c21433361b236547d1a41a0f0ae6a7bfc` |

Plats centrés dans `comptoir-recettes.mp4` (mesurés image par image, repris
dans `data-center` du composant) : amok 0,25 s, lok lak 2,65 s,
num banh chok 4,9 s, prahok 7,4 s.

## Images — `public/images/cuisine/`

| Fichier | Rôle | SHA-256 |
| --- | --- | --- |
| `accueil-kuy-teav-bouchee.webp` | Bouchée suspendue du hero, image sociale | `551904581e0c98326e3693fa48d3bf48e4ef9aa44c4d5441be9f69a02036fa51` |
| `accueil-marche-khmer.webp` | Étal de marché khmer plein écran | `8e4f666ea65f48879ba9267e035e4ddb3c3716b0faec87118d746dd078fe4664` |
| `accueil-kuy-teav-hero-poster.webp` | Poster du film hero | `7d07670e7a219cafd9d9ddcda8c89efdccdef9214a9df46f00a6139878bf0ba1` |
| `accueil-aromates-planche-poster.webp` | Poster du film planche | `4ce3835ea28c6506fd7a93c57f1d9b334904bd9d049d3996524ba452ec38a64e` |
| `accueil-mortier-kroeung-poster.webp` | Poster du film mortier | `d9fc0bcf76c078470696f93f6d6230b13e02dd9b29fd1e890e25669b5978aa03` |
| `accueil-comptoir-recettes-poster.webp` | Poster du film comptoir | `8a11b3b7b4ff5483bce921809e0cd2985090e5ae0e255cd8d7f100b88ae17334` |
| `accueil-desserts-chek-ktis-poster.webp` | Poster du film desserts | `520ba337636f1e390a914cf67059f30888f5f820140772de32d51def871c9109` |
| `accueil-angkor-aube-poster.webp` | Poster du film Angkor | `a435d06d6f24e4fdb627c73029b4bfa46eafa1e45ad69bf9cd6b7cec25d201d3` |

Tous ces visuels sont des créations IA déclarées sur `/credits-photos/`
(section « Illustrations créées avec l'IA »), jamais en légende sur
l'accueil, conformément au référentiel de génération IA du dépôt.
