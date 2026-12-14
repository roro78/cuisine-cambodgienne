# Accueil « Du marché à la tablée » — séquences d'images et images

La refonte cinématographique de l'accueil (prototype validé le 13 décembre
2026) est pilotée au scroll par des **séquences de frames WebP dessinées
sur canvas** (choix du propriétaire le 14 décembre 2026) : le seek vidéo restait saccadé sur mobile malgré des images-clés tous les
8 frames. Frames extraites des films sources à 12 fps, progression lissée
(lerp temporel) et fondu entre frames adjacentes dans
`src/scripts/marcheTableeMotion.ts`. Chargement progressif : poster
immédiat, frames d'un acte chargées à son approche (ordre en peigne),
acte suivant préchargé, concurrence réseau limitée.

## Séquences — `public/images/cuisine/accueil-frames/<acte>/f000.webp…`

| Dossier | Acte | Frames | Paramètres | Poids |
| --- | --- | --- | --- | --- |
| `kuy-teav-hero/` | Hero, nouilles dans le bol | 120 | 640 px, q62 | 2,33 Mo |
| `aromates-planche/` | Six aromates sur la planche | 90 | 640 px, q62 | 2,58 Mo |
| `mortier-kroeung/` | COUPER / PILER / SENTIR | 120 | 640 px, q62 | 2,44 Mo |
| `comptoir-recettes/` | Quatre plats sur le comptoir | 120 | 640 px, q62 | 2,12 Mo |
| `desserts-chek-ktis/` | Desserts | 30 | 640 px, q62 | 0,84 Mo |
| `angkor-aube/` | Finale Angkor au lever du soleil | 120 | 560 px, q52 (détail dense, poids contenu) | 3,66 Mo |

Total : 14,0 Mo, jamais chargé d'un coup (par acte, à
l'approche). Les anciens films `public/videos/accueil/*.mp4` ne sont
plus référencés par l'accueil ; ils restent dans le dépôt comme sources
de ré-extraction. Plats centrés dans la séquence comptoir (mesurés image
par image, repris dans `data-center` du composant) : amok 0,25 s,
lok lak 2,65 s, num banh chok 4,9 s, prahok 7,4 s.

## Images — `public/images/cuisine/`

Posters `accueil-*-poster.webp` (fallback sans JS / mouvement réduit et
premier affichage de chaque acte), `accueil-kuy-teav-bouchee.webp`
(bouchée du hero, image sociale), `accueil-marche-khmer.webp` (étal de
marché plein écran).

Tous ces visuels sont des créations IA déclarées sur `/credits-photos/`
(section « Illustrations créées avec l'IA »), jamais en légende sur
l'accueil, conformément au référentiel de génération IA du dépôt.
