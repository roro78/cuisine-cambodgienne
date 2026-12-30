# Shorts Cuisine du Cambodge — standard officiel V9

**Statut : VALIDÉ par Romé le 30 décembre 2026. Identifiant : CDC-SHORTS-V9.**

Ce contrat spécialisé s'applique à **tous les prochains Shorts de Cuisine du Cambodge**, indépendamment du créateur (humain, ChatGPT, Codex, robot, prestataire ou autre outil). Il complète le [référentiel éditorial commun](../REFERENTIEL-GENERATION-IA-EDITORIALE-VISUELLE.md), sans modifier les règles du site ou de publication. Les exports V9 de l'épisode 1 « Crevettes au poivre vert de Kampot » (marinade, 13,68 s ; cuisson, 26,60 s) sont les références visuelles approuvées. Le format est validé, **pas** une autorisation générale de publication.

## 1. Règles non négociables

- Vidéo verticale 9:16, 1080 × 1920, pleine image sans bandes ni panneaux décoratifs ; 25 i/s, MP4 H.264 (yuv420p), audio AAC, export faststart. Garder la qualité de la source ; une mise à l'échelle ne rend pas une source plus détaillée.
- Dès l'ouverture (environ 2 à 3 secondes), montrer le plat ou un geste appétissant et le **nom exact de la recette** ; sous-titre court indiquant le bénéfice ou le geste. Pas de teasing anonyme.
- Filmer/cadrer les gestes, les ingrédients et le résultat. Préserver la narration et la cohérence culinaire ; ne jamais inventer un ingrédient ou un temps de cuisson. Les indications incrustées sont de courts repères utiles, pas une transcription intégrale imposée.
- Logo officiel **absent de la préparation** ; aucun fanion, carré blanc, cartouche final, fond vert, bandeau, dégradé ni assombrissement de la vidéo à la fin.
- Filigrane exact `www.cuisine-du-cambodge.com`, fin et semi-transparent, sans fond, de la fin de l'introduction au début du logo final.
- Plan final de Dara, idéalement avec le plat servi, d'au moins quatre secondes. Les trois étapes du générique en fondu de 0,25 s restent à l'écran jusqu'à la dernière image :

| Temps relatif à la fin | Éléments qui apparaissent |
|---|---|
| T − 4,0 s | Logo officiel, variante transparente à lettrage ivoire |
| T − 3,0 s | « Recette complète avec Dara » + pictogramme de lecture rouge + `@cuisineducambodge` |
| T − 2,0 s | « Abonnez-vous » (doré) |

La chaîne officielle est [Cuisine du Cambodge](https://www.youtube.com/@cuisineducambodge). Ne pas confondre son identifiant et l'adresse du site. La recette complète doit être accessible et correctement reliée lors de la publication ; utiliser la vidéo associée dans YouTube Studio lorsque disponible et validée. Pas d'annonce d'un épisode non publié comme s'il était déjà visible.

## 2. Gabarit de montage (repères en pixels, 1080 × 1920)

| Élément | Position / taille V9 |
|---|---|
| Titre (Playfair Display Bold) | x=118, y=1003 et 1095, 77 px ; 1–2 lignes |
| Trait doré du titre | x=90, y=1008, 8 × 225 px |
| Sous-titre (Raleway Bold ivoire) | x=118, y=1198, 46 px |
| Repères culinaires (Raleway Bold) | x=96 pour fond vert #143929, largeur adaptée max 750 px, h=76, y=410 ou 850 selon l'action ; liseré #E2B65C 7 px, texte x=120, y+13, 45 px |
| Filigrane (Raleway Regular) | x=118, y=1260, 36 px, blanc 88 %, ombre/contour fins |
| Logo final ivoire | x=210, y=850, largeur=530 px, proportions préservées |
| Recette complète avec Dara | centre x=475, y=1034, Raleway Bold 47 px, #FFF7E4 |
| Pictogramme lecture + identifiant | icône x=174, y=1103, 66 × 47 ; texte x=256, y=1100, 48 px, blanc |
| Abonnez-vous | centre x=475, y=1195, 46 px, #F5D589 |

La zone utile interne de prudence est environ x=90–850 et y=300–1300 ; le reste reste disponible pour la vidéo, le HUD et les variations d'écran. **Ce n'est pas une garantie officielle de YouTube.** Adapter exceptionnellement le cadrage/la mise en page pour préserver la lisibilité et éviter de masquer les visages, les gestes et l'assiette, sans introduire de nouveau style. Réduire/répartir le texte si nécessaire, ne jamais le tronquer. Vérifier l'interface Shorts sur smartphone avant publication, car les commandes et sous-titres du lecteur peuvent varier.

Assets de référence :
- [logo fond transparent ivoire](assets/logo-fond-transparent-ivoire.png), variante dérivée du logo officiel du projet (emblème identique, lettrage clair) ;
- [pictogramme de lecture](assets/youtube-play.png), signe rouge et blanc du générique.
- Polices Raleway Regular/Bold et Playfair Display Bold (SIL OFL 1.1) : utiliser les fichiers TTF de ces familles, sans substituer une autre police silencieusement.

## 3. Reproduire le format avec n'importe quel outil

1. Créer le montage vertical **sans aucun texte ni logo incorporé** avec les plans approuvés et l'audio mixé. Réserver au moins 4 s au plan final. Ne pas regénérer le visage/les gestes simplement pour afficher le générique.
2. Préparer un brief par Short sur le modèle [brief-exemple.json](brief-exemple.json) (la recette, le sujet, les repères exacts et leurs temps sont variables). Ne jamais reprendre les quantités de l'exemple pour une autre recette.
3. Appliquer le gabarit dans son éditeur (CapCut, Premiere, Resolve, IA ou autre) **ou** utiliser le script local de référence avec Python 3, FFmpeg/ffprobe et les polices TTF. Le script ne téléverse rien et ne crée aucun contenu ni audio.
   
   ```bash
   python docs/shorts/apply-branding-v9.py montage-vertical.mp4 short-final.mp4 \
     --brief mon-brief.json \
     --raleway-regular /chemin/Raleway_400Regular.ttf \
     --raleway-bold /chemin/Raleway_700Bold.ttf \
     --playfair-bold /chemin/PlayfairDisplay_700Bold.ttf
   ```
   
   Le montage doit déjà être 1080 × 1920 et avoir l'audio voulu. Le script conserve sa durée et son mixage, ajoute les éléments de charte et réencode en Full HD. Contrôler le résultat ; il ne détecte pas automatiquement le visage, les textes trop longs ou les contenus culinaires inventés.
4. Livrer le MP4, identifier l'épisode, la recette, le créateur, la source autorisée et la version de charte. Ne pas stocker les vidéos inédites, les liens privés ou les identifiants de connexion dans ce dépôt public.

## 4. Checklist obligatoire et réception

- [ ] Nom de recette exact et geste identifiable dès le début.
- [ ] Vidéo 1080 × 1920, 9:16, pleine image, son écouté et synchronisé.
- [ ] Repères courts, exacts et sans chevauchement ni contradiction avec la recette.
- [ ] Orthographe exacte du site et de l'identifiant YouTube.
- [ ] Logo uniquement en conclusion, version ivoire sans fond ; apparition −4, −3, −2 s, jusqu'à la fin.
- [ ] Visage, mains et plat visibles, texte lisible sans dégradé.
- [ ] Contrôle des ouvertures, repères, transitions et 3 étapes de fin, puis aperçu dans le véritable lecteur Shorts sur smartphone.
- [ ] Vidéo liée correctement, métadonnées et date approuvées : contrôle de doublon et **autorisation distincte** avant toute publication ou programmation.

Toute non-conformité reste en brouillon. Une variation substantielle de style, d'identité ou de générique nécessite la validation de Romé puis la mise à jour versionnée de cette norme (une PR), pas une décision isolée du créateur. Ce document reste applicable après changement de conversation ou d'outil. Il n'active ni n8n, ni API IA/TTS, ni déploiement OVH, ni publication sociale.
