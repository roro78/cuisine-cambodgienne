# Instructions de travail pour les agents du dépôt

**JALON REÇU (6 novembre 2026) :** lire [la clôture technique Studio Coral V2](docs/CMS-CORAL-STUDIO-RECEPTION-CLOTURE-20261106.md) avant toute mission Studio/Coral. Le parcours administrateur réel sur OVH est PASS au commit #220 `8c2698f5998bbba384d16d485d292d009f5fa0cd` ; ne pas refaire réseau, installation ou sauvegardes sans incident nouveau. **IA de narration, OpenAI, TTS et publication restent désactivés.**


## Référence obligatoire — déploiements OVH et Orvekio

**Avant toute mission qui touche une publication, livraison, synchronisation, mise en production, rollback, Studio PHP, fichier statique ou worker Coral : lire en premier [`docs/OVH-DEPLOYMENT-RUNBOOK.md`](docs/OVH-DEPLOYMENT-RUNBOOK.md).** C'est le point d'entrée permanent des agents (Codex, Work, ChatGPT). Ne pas redécouvrir le mécanisme à partir de zéro ni présenter l'absence de déploiement comme un fait.

- **Trois cibles, trois circuits distincts :** site public Astro statique sur hébergement OVH mutualisé (GitHub `ovh-production` + webhook/contrôle public), Studio privé PHP/JSON sur ce même hébergement (paquet ciblé + SFTP/SSH sauvegardé), worker Coral Docker sur **VPS Orvekio** (SSH local Windows `orvekio-vps`). Ne pas confondre ce dernier avec l'accès SSH au mutualisé.
- **Preuve historique reçue le 03/11/2026 :** le propriétaire a vu en public le fichier témoin créé depuis ChatGPT, commit GitHub `775a0674` sur `ovh-production` (voir `docs/CMS-OVH-GIT-REPRISE-20261103.md` et #204). Cela prouve une publication statique ponctuelle, **pas** que toute nouvelle livraison ou le Studio PHP s'installera automatiquement.
- La branche `main` contient la source ; `ovh-production` est un artefact compilé à historique divergent. **Ne jamais les fusionner/synchroniser automatiquement.** Le workflow `deploy-ovh.yml` est manuel et son garde-fou de périmètre interdit actuellement certains builds complets avec fichiers privés. Une fusion de PR n'est pas une approbation de déploiement.
- Toujours vérifier la cible réellement servie, le canal disponible, le périmètre et ses effets, sauvegarder/valider la restauration avant écriture en production, puis vérifier publiquement la version livrée. **Aucune écriture/push de livraison, changement réseau ou activation de service sans autorisation explicite.**
- En cas de 404 du Manager OVH, consulter d'abord les preuves et accès historiques documentés ; **ne pas assimiler ce 404 à l'absence d'un circuit de livraison**. Ne jamais contourner une authentification, une validation d'empreinte ou une sauvegarde.


## Référentiel prioritaire — Studio éditorial

**Lire `docs/CMS-STUDIO-ARCHITECTURE.md` avant toute création, refonte ou modification d'une page de CMS.** Il constitue une décision d'architecture globale, pas une amélioration limitée à Bai Sach Chrouk ou à un atelier.

- **UN modèle de Studio pour TOUT le catalogue** (recettes, Carnets, ateliers, ingrédients, techniques) et toutes les nouvelles fiches.
- Pas de pages d'administration ad hoc par contenu : garder `public/gestion-contenus/index.php` et les composants de rendu, formulaire, prévisualisation et validation de `lib.php` partagés.
- Toute nouvelle fiche enregistrée dans une collection existante doit figurer avec la même identité dans les trois index (social, canonique, guidé) ; la CI et le contrôle OVH doivent bloquer un index guidé incomplet, sans quantité de pages figée.
- Un nouveau modèle doit être explicitement projeté en champs éditables publics et autorisé dans les validateurs ; jamais d'export de l'objet source complet (secrets, sources privées, MP3/audioScript, autorisations).
- UX commune mobile : filtres persistants, champs lisibles, groupes descriptifs dépliables, accès rapide, brouillon privé versionné et aperçu humain, JSON réservé au mode expert.
- Pas de mutation silencieuse de sources Astro, pas de publication sociale, pas de remplacement des images/MP3 Coral. Sauvegarde et approbation obligatoires avant déploiement OVH.
- Les changements d'architecture ou de gabarit doivent passer les contrats Node et les tests PHP sur **tous les contenus réels** après build, puis la CI complète. Aucune PR cassée à fusionner.

## Nouveau premier maillon — création éditoriale avant réseaux sociaux

Lire `docs/EDITORIAL-AI-MEDIA-PIPELINE.md` pour les chantiers de création manuelle/IA et calendrier média.
Lire aussi **`docs/REFERENTIEL-GENERATION-IA-EDITORIALE-VISUELLE.md`** avant de générer **le moindre texte ou visuel** pour le site ou les réseaux : référentiel commun aux cinq familles, avec priorité aux modèles spécialisés ateliers/Carnets et interdiction de fausses photos documentaires.

- Le CMS doit permettre de **créer** de nouvelles fiches des cinq familles, en plus d'éditer les fiches existantes ; même gabarit et mêmes composants pour le mode manuel ou IA.
- La création manuelle P1B s'effectue avec le formulaire commun `cmsCreationFormHtml` et le stockage privé de `cmsCreationSave`; jamais en écrivant directement dans les sources Astro. Ne pas confondre « prêt pour relecture » avec « approuvé », et préserver l'historique déjà présent.
- Le module `scripts/editorial-content-pipeline.mjs` fixe le premier contrat d'idées, vérification anti-doublons et revue humaine. Ce n'est pas une API IA ni un outil de publication.
- Aucun nouveau contenu ou plan social sans vérification des titres et slugs déjà publiés **et** des propositions non publiées ; la similarité sémantique requiert aussi une revue.
- Toute réponse IA est un **brouillon** ; ni une date du calendrier ni un statut de génération ne valent autorisation de publication.
- Le calendrier privé `?calendar=1` projette les **dernières versions de création manuelle** pour organiser le mois et les tâches sans date ; une date cible ne déclenche aucun traitement en tâche de fond ni aucune publication.
- Les pages et ateliers nouvellement approuvés doivent rejoindre les mêmes données Astro, gabarits, contrôles et médias que les anciennes ; ne jamais inventer une filière parallèle d'édition/publication.
- Éligibilité sociale n8n : après l'ajout d'un contenu au catalogue, lancer `node scripts/qualify-social-content.mjs --write` (voir `docs/SOCIAL-ELIGIBILITE-AUTOMATIQUE.md`) et inclure `social-feed.json` + les `social-assets/` nouveaux/modifiés dans le périmètre du lot de livraison. Seules les images IA déclarées dans `automation/n8n/social-image-provenance.json` sont qualifiées automatiquement ; une photo sous licence tierce reste une qualification manuelle.

## Référence obligatoire — Shorts Cuisine du Cambodge

**Lire [le standard officiel CDC-SHORTS-V9](docs/shorts/README.md) avant toute création, adaptation ou validation d'un Short**, que le producteur soit humain, IA ou prestataire. Format validé par Romé le 30 décembre 2026 : vertical Full HD, nom explicite de la recette, filigrane officiel discret, générique transparent sans fond (logo à −4 s, identifiant YouTube à −3 s, abonnement à −2 s). Les assets et le gabarit local sont dans `docs/shorts/`. Ne pas réintroduire un fanion, un cartouche ni un dégradé. Vérifier le lecteur Shorts sur smartphone et obtenir une autorisation distincte avant publication. Toute évolution de la charte nécessite une validation humaine et une PR.

## Autres garde-fous

Utiliser une seule PR par chantier. Ne pas modifier `main` directement ; ne jamais perdre le travail local. Ne pas présenter une CI GitHub verte comme preuve d'un transfert OVH. Les brouillons privés existants en production sont conservés et non migrés sans décision spécifique.

Voir également `docs/CMS-EDITORIAL-PLAN-20261026.md` pour l'état du chantier et `docs/CMS-OVH-RECEPTION-20261027.md` pour la livraison ciblée.
