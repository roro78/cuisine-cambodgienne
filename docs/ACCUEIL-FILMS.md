# Accueil « Du marché à la tablée » — séquences d'images et images

La refonte cinématographique de l'accueil (prototype validé le 13 décembre
2026) est pilotée au scroll par des **séquences de frames WebP dessinées
sur canvas** (choix du propriétaire le 14 décembre 2026) : le seek vidéo restait saccadé sur mobile malgré des images-clés tous les
8 frames. Frames extraites des films sources à 24 fps réels (cadence d'origine,
v2 du 14 décembre 2026 après retour de fluidité : à 12 fps les paliers
se percevaient en scroll lent), progression lissée (lerp temporel) et
fondu entre frames adjacentes dans `src/scripts/marcheTableeMotion.ts`.
Chargement progressif à priorité dynamique : poster immédiat, frames
d'un acte chargées à son approche (ordre en peigne puis priorité aux
frames proches de la progression, dans le sens du scroll), acte suivant
lancé dès que l'acte courant est à moitié chargé, décodage ImageBitmap,
concurrence réseau adaptée à la connexion.

## Séquences — `public/images/cuisine/accueil-frames/<acte>/f000.webp…`

| Dossier | Acte | Frames | Paramètres | Poids |
| --- | --- | --- | --- | --- |
| `kuy-teav-hero/` | Hero, nouilles dans le bol | 240 | 512 px, q38 | 2,72 Mo |
| `aromates-planche/` | Six aromates sur la planche | 179 | 448 px, q36 | 2,63 Mo |
| `mortier-kroeung/` | COUPER / PILER / SENTIR | 240 | 512 px, q38 | 2,81 Mo |
| `comptoir-recettes/` | Quatre plats sur le comptoir | 240 | 512 px, q38 | 2,43 Mo |
| `desserts-chek-ktis/` | Desserts | 61 | 512 px, q38 | 1,04 Mo |
| `angkor-aube/` | Finale Angkor au lever du soleil | 240 | 416 px, q30 (détail dense, poids contenu) | 3,76 Mo |

Total : 15,4 Mo (1 200 frames), jamais chargé d'un coup (par acte, à
l'approche). Les anciens films `public/videos/accueil/*.mp4` ne sont
plus référencés par l'accueil ; ils restent dans le dépôt comme sources
de ré-extraction. Plats centrés dans la séquence comptoir (mesurés image
par image, repris dans `data-center` du composant) : amok 0,25 s,
lok lak 2,65 s, num banh chok 4,9 s, prahok 7,4 s.

## Images — `public/images/cuisine/`

Posters `accueil-*-poster.webp` (fallback sans JS / mouvement réduit et
premier affichage de chaque acte), `accueil-kuy-teav-bouchee.webp`
(bouchée du hero, image sociale). Le marché apparaît uniquement dans
l'acte `aromates-planche`, avec son titre, puis se transforme en planche.
Le visuel historique `accueil-marche-khmer.webp` est conservé comme source,
mais n'est plus affiché comme relais dans le hero. Le passage entre les
deux actes suit le défilement natif sans chevauchement.

Tous ces visuels sont des créations IA déclarées sur `/credits-photos/`
(section « Illustrations créées avec l'IA »), jamais en légende sur
l'accueil, conformément au référentiel de génération IA du dépôt.
