# Éligibilité sociale automatique des nouveaux contenus

Depuis le 2026-12-18, un contenu publié sur le site devient éligible à
l'automate social n8n **sans geste manuel**, tant que son image est une
illustration créée avec l'IA pour le site. Ce document décrit le mécanisme ;
il ne change ni les workflows n8n ni Supabase : il ne concerne que leurs
données d'entrée, qui vivent dans ce dépôt.

## Les trois conditions du sélecteur (rappel)

Le workflow 01 ne peut choisir un contenu que si :

1. il est présent dans le flux servi `social-feed.json` ;
2. son JPEG social versionné est servi sous
   `/social-assets/<type>-<slug>-<version>.jpg` ;
3. une autorisation de droits existe au registre
   `automation/n8n/social-rights-registry.json` (copie embarquée dans le
   sélecteur, resynchronisée par `scripts/sync-social-rights-registry.mjs`),
   avec l'empreinte SHA-256 exacte du JPEG servi et celle de l'image
   d'origine.

## Ce qui se passe automatiquement

À l'ajout d'un contenu au catalogue (`src/data/*`), le build produit déjà :

- son entrée dans `social-feed.json` (via `src/data/socialCatalog.ts`) ;
- son JPEG social non versionné (prebuild `scripts/build-social-assets.mjs`,
  recadrage 1080 × 1080).

Il reste une étape, elle aussi automatisée — la qualification des droits :

```
npm run qualify:social            # rapport seul (dry-run)
node scripts/qualify-social-content.mjs --write
```

Le script, pour chaque source du catalogue sans entrée au registre :

- **image déclarée IA** dans `automation/n8n/social-image-provenance.json`
  (déclarations de la page /credits-photos/, rubrique « Illustrations
  créées avec l'IA ») : il crée le JPEG versionné du jour
  (`-vAAAAMMJJ.jpg`, sans jamais écraser un fichier existant), calcule les
  deux empreintes et ajoute l'entrée au registre au format exact des
  entrées existantes (auteur « Cuisine du Cambodge », licence « Création
  éditoriale interne »), puis resynchronise la copie embarquée dans le
  sélecteur. Il signale aussi la ligne `.gitignore` à ajouter pour
  versionner les nouveaux JPEG (`!public/social-assets/*-vAAAAMMJJ.jpg`).
- **toute autre image** : il ne qualifie rien et liste le contenu « à
  qualifier à la main » dans son rapport.

Le script est idempotent : une entrée déjà au registre n'est jamais
régénérée ni modifiée ; il échoue si un JPEG versionné d'une entrée
existante a disparu.

## Périmètre des lots de livraison

`social-feed.json` et les fichiers `social-assets/` nouveaux ou modifiés
font partie du **périmètre standard des lots** `ovh-production` dès qu'ils
changent (ils n'en sont plus exclus) : sans eux, le flux servi reste une
ancienne génération et l'automate ne voit pas les nouveaux contenus.

## Le seul cas qui reste manuel

Une image **sous licence tierce** (photographie d'un auteur extérieur,
même libre type Creative Commons) n'est jamais qualifiée automatiquement :
la qualification exige alors, comme avant, auteur, licence, source
primaire, crédit complet et revue humaine, puis l'ajout à la main au
registre (voir `docs/SOCIAL-MEDIA-SYNC-RECEPTION-20261201.md`). Il en va de
même pour toute image dont la provenance n'est pas déclarée : le script la
signale, il ne devine pas.

Pour rendre une nouvelle image IA éligible, sa déclaration doit exister
aux deux endroits cohérents : la page /credits-photos/ (déclaration
publique) et `social-image-provenance.json` (déclaration machine, avec le
lot de crédits en référence).

## Limite connue

Ce mécanisme alimente les entrées du système. La synchronisation du
sélecteur vers le n8n **en production** reste l'étape opérateur existante
sur Orvekio (`scripts/sync-cuisine-n8n-runtime.mjs`, dry-run par défaut,
fail-closed) : elle n'est ni automatisée ni modifiée ici.
