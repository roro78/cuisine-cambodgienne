# Précontrôle privé Astro : atelier Coral
Cette reprise récupère le convertisseur de fiche, l'intention liée aux sept narrations et une partie du constructeur Astro du correctif #248 (`2e93e2177a8bc0ffc3137eca94dcc3681d316b7b`). L'ancien catalogue complet et le transport OVH ne sont pas habilités par ce lot.

* Le constructeur exige une copie jetable, détachée, propre, épinglée à son SHA, sans `dist` préexistant. Les fichiers d'entrée et de sortie sont en dehors de cette copie et hors racine Web ; ne pas passer le document root ou un répertoire publié.
* Il vérifie la fiche canonique, sa version, les empreintes des sept textes et de l'audio, l'image existante et son empreinte, le profil humain, le lien à la recette dans la vraie page Astro, les index calculés et les dépendances statiques. Les champs d'approbation locaux sont des entrées de répétition, pas une autorité de déploiement.
* Le résultat privé contient exactement la nouvelle page, son nouveau MP3 et un manifeste non déployable. Aucune recette, aucun index, sitemap, média historique ou fichier social n'en fait partie. Le build Astro, sans les hooks de génération JPEG sociale, calcule ses index localement dans la copie jetable ; ne jamais déployer son répertoire `dist` pour ce scénario. Toute opération sur Amok Trey est refusée par cette voie.
* La copie de référence des trois index, si fournie, doit provenir d'un relevé autorisé en lecture seule. La comparaison signale ajouts tiers, pertes et changements sans réécrire les index ; elle ne fournit pas de preuve d'accès ni de sauvegarde OVH. Le précontrôle reste non déployable même en l'absence de divergences. La fiche de recette, les liens de catalogue et la présence/empreinte des ressources statiques sur OVH doivent faire l'objet d'un contrôle et d'un plan ciblés séparés avant toute autorisation.
* Le modèle historique figure uniquement comme provenance du MP3 d'entrée, sans génération ni requête au fournisseur ; l'artefact ne vaut ni reconnaissance du nouveau fournisseur, ni validation d'écoute.

Commande, avec dépendances exactes déjà disponibles dans la copie jetable :
```sh
node scripts/build-coral-private-astro-release.mjs \
 --root /private/checkout-detache --source-sha <SHA-complet> \
 --packet /private/entree.json --audio /private/actif-controle.mp3 \
 --out /private/nouveau-precontrole --baseline /private/releve-index
```

La simulation utilise des données de qualification et ne doit pas servir de contenu éditorial. Le transfert, l'autorisation fraîche, la vérification OVH, la sauvegarde et le rollback ne sont pas exécutés.
