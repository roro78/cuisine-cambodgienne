# Éligibilité sociale automatique et versions des visuels

## Source unique, choix éditorial distinct

Le visuel de la recette sur le site (`recipe.image`) reste inchangé. Pour une
recette avec une affiche sociale spécialement choisie par Ro, enregistrer le
fichier original sous `/images/…` et renseigner `recipe.socialImage`.
Uniquement pour une affiche 4:5 terminée, renseigner également
`recipe.socialImageLayout: 'portrait'` : elle est exportée entière en JPEG
1080 × 1350, sans flou ni recadrage. Sinon, le format historique carré 1080 ×
1080 reste inchangé. Les autres familles conservent leurs règles actuelles.
**N'ajouter aucune sélection sans validation éditoriale réelle.** Une image
stockée uniquement dans ChatGPT/Drive n'est pas encore une image choisie dans
le catalogue de production.

## Qualification et versions immuables

```sh
npm run qualify:social                         # contrôle seul, aucune écriture
node scripts/qualify-social-content.mjs --write # mise à jour des fichiers du dépôt
```

La qualification compare, y compris pour un contenu déjà présent au registre :
- le chemin sélectionné dans le catalogue et le format social ;
- le SHA-256 des octets de l'original ;
- le SHA-256 du JPEG versionné déjà enregistré (absent ou altéré = erreur).

Un changement de chemin, d'octets ou de format déclenche une nouvelle
qualification **seulement si la provenance IA est déclarée** dans
`automation/n8n/social-image-provenance.json` et sur `/credits-photos/`.
Une source modifiée et déjà qualifiée sans provenance déclarée bloque la
livraison et exige une revue manuelle. Les alias `catalogPath` intentionnels
restent actifs tant que le chemin du catalogue ne change pas.

Le JPEG est produit directement à partir de l'original sélectionné, jamais
à partir d'un fichier JPEG non versionné potentiellement périmé. Le nouveau nom
`<type>-<slug>-vAAAAMMJJ-<12 hex du SHA-256>.jpg` permet plusieurs révisions le
même jour. Aucune ancienne version n'est écrasée ; le registre actif est
mis à jour et sa copie dans le sélecteur n8n est synchronisée. Les anciens noms
`vAAAAMMJJ` restent valables. Une qualification sans modification est idempotente.

## Livraison et brouillons existants

Le lot OVH doit inclure le nouvel original, `social-feed.json`, le nouveau
JPEG versionné et le JPEG non versionné régénéré. Ne jamais retirer les JPEG
historiques utilisés par des approbations existantes. Vérifier les URLs publiques,
les empreintes, le registre n8n *réellement installé* et le miroir de diffusion
adressé par SHA-256 sur Orvekio conformément au runbook. La PR ou le build ne
prouvent pas la réception OVH/n8n. Aucun déploiement implicite.

Un brouillon déjà enregistré possède une URL, une empreinte et une version de
validation figées. **Ne pas remplacer directement sa colonne `image_url`** ni
son fichier sous une URL existante. Si le propriétaire choisit un nouveau visuel :
1. qualifier, livrer et vérifier l'image nouvelle sur les deux transports ;
2. pour un brouillon non approuvé, utiliser le contrat de révision existant
   (`scripts/social-revision-contract.mjs`) avec l'image alternative qualifiée
   et la version de brouillon attendue ;
3. réserver atomiquement la révision, invalider l'ancien formulaire, conserver
   le snapshot antérieur et envoyer une nouvelle demande de validation ;
4. ne jamais modifier un post approuvé, en diffusion ou publié. Aucun envoi à
   Meta n'est autorisé sans la nouvelle décision humaine.

Le script de qualification n'écrit pas dans Supabase et ne déclenche pas
n8n/Resend/Meta. Une image refusée ou en attente de confirmation ne doit pas
entrer dans le registre actif.

## Toutes les prochaines recettes : fiche illustrée Nems (28/12/2026)

Standard **fiche-recette-v1** : grand titre vert foncé, nom/sous-titre rouge manuscrit,
fond ivoire, petit drapeau cambodgien et logo officiel horizontal, plat principal
illustré au centre, ingrédients accompagnés des quantités exactes dans des
cartouches crème, bandeau vert « Recette complète en commentaire épinglé ».
Format 1080 × 1350. Varier la composition avec le plat et le nombre d'ingrédients.
Le commentaire doit vraiment contenir le lien de la recette ; ne pas annoncer un commentaire épinglé sans le mettre en place.

1. `node scripts/prepare-recipe-social-cards.mjs <slug>` produit les ingrédients,
   portions et l'empreinte de la recette actuelle. Sans slug : tout le stock de
   recettes structurées. Le script ne génère ni image ni publication.
2. Composer et contrôler la fiche (ingrédients visibles, quantités, mentions
   facultatives, orthographe, logo, fidélité culinaire). Ro valide la fiche.
3. Enregistrer l'original **séparément** sous `/images/social/recettes/<slug>-vN.jpg`,
   déclarer sa provenance, puis renseigner `socialImage`, `socialImageLayout: 'portrait'`,
   `socialImageTemplate: 'fiche-recette-v1'` et `socialImageRecipeFingerprint` avec
   l'empreinte du brief effectivement validé. Ne jamais modifier `recipe.image`.
4. Qualifier/versionner le JPEG puis synchroniser le registre. Le sélecteur n8n
   exige désormais à la fois la fiche explicitement validée dans le catalogue,
   les droits correspondant à cette même fiche portrait et l'empreinte des
   ingrédients/portions. Un ancien JPEG ou une recette dont les quantités changent
   reste inéligible, même si sa photographie a déjà été qualifiée. Les autres
   familles et les posts historiques restent inchangés.
5. Avant déploiement, constituer un stock de fiches validées ; sans recette
   admissible, le sélecteur peut utiliser un autre contenu admissible comme auparavant,
   ou ne produire aucun brouillon si tout le stock est épuisé. Les brouillons
   précédemment envoyés doivent passer par le mécanisme de révision et être
   soumis à une nouvelle décision, jamais remplacés en place.

Le modèle s'applique à toutes les recettes à diffuser à l'avenir, pas aux photos
éditoriales du site. Les recettes historiques sans données structurées / fiche
validée restent exclues jusqu'à préparation éditoriale.

### Contrôle des relances avant Resend

Le constructeur de 01 insère le contrôle dans « Préparer envoi stable ».
Pour une instance déjà équipée des révisions, travailler sur un export privé
à jour avec `node scripts/guard-social-recipe-mail.mjs live.json candidate.json`.
La commande prépare un candidat hors ligne sans activer de workflow. Comparer
le nœud modifié et conserver les autres nœuds de production. Actualiser aussi
le sélecteur de 01 et le contrôle d’envoi à chaque évolution du registre.
Ne pas importer le modèle initial à la place du graphe de production.
Une recette sans fiche du registre ou dont le JPEG versionné, le modèle,
les quantités ou les empreintes divergent ne peut pas déclencher de validation.
