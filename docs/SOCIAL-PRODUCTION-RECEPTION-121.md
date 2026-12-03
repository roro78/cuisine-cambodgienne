# Réception technique et restauration — #121

Périmètre : automatisation sociale 01/02/03 uniquement. Direction artistique, enrichissement photographique et catalogue d'alternatives sont un chantier distinct ; leur absence ne bloque pas la réception du circuit de correction textuelle et de publication. Le changement de visuel sans alternative qualifiée reste en attente avec avis au propriétaire.

## Références immuables

- 01 : constructeur `scripts/complete-social-revisions.mjs` au commit `213d6ce6606375c04bf42bc48571e0235e9b3daa`, version publiée rapportée `e1bd8f8d-9de1-4aea-b869-26aa7b379446`, 49 nœuds, 07:00 Europe/Paris.
- 02/03 : fichiers V3 au commit `b8d7ccaddc71e8b70c466b320829002b3e86b275`, 17/23 nœuds, 12:00 et toutes les heures, liaison 02 → 03.
- Sources regroupées au commit `1ce3d09e84a00f1f7b275aa5bbee59b1bf5f762d`. Les deux générateurs de fixtures Instagram adaptés sont sur la branche de consolidation ; ne pas assimiler leur qualification structurelle à une exécution native.
- Réception API V3 : #121 commentaire 7355864447. Réception 01 : #121 commentaire 7362987294. Preuves structurées : `docs/proofs/social-revisions-121-20261203.json`.
- Archives privées : V3 53 fichiers SHA-256 `79d83b2eeed5b88b1c86c6eb50ca2c1dfa193bfdc08902880a6bb72d873c60e3` ; révisions 129 fichiers SHA-256 `126a61fbb79ee78903ff64b3065ff27f482c557aa6c5db669bab9e944c9befc3`. Vérifier à nouveau avant toute utilisation. Ne jamais publier les exports privés, secrets, URL signées ou données métier.

## Restauration contrôlée (uniquement si nécessaire)

1. Depuis VS Code/SSH et l'API officielle n8n déjà qualifiée, lire les versions publiées et brouillons courants, sauvegarder les deux états et relever les identités, activations, paramètres, credentials référencés, associations et données statiques. Vérifier les empreintes des archives et l'absence d'exécution concurrente. Ne pas toucher aux formulaires en attente ni aux états métier.
2. Restaurer un workflow uniquement à partir d'une sauvegarde exacte correspondant à l'état voulu. Le constructeur 01 attend un prédécesseur de 15 nœuds (ou l'étape intermédiaire prévue), pas le workflow complet de 49 nœuds. Pour reconstruire hors ligne : `node scripts/complete-social-revisions.mjs predecessor-01.json candidate-01.json`. Le résultat construit depuis le modèle Git est un candidat, pas un export LIVE identique. Pour 02/03 appliquer uniquement le différentiel V3 au prédécesseur LIVE vérifié, jamais remplacer les paramètres locaux par les modèles publics.
3. Qualifier la restauration API dans un laboratoire isolé si la méthode ou la version a changé. Appliquer le contenu exact avec les utilitaires locaux éprouvés et relire le brouillon ET le contenu réellement publié. Restaurer les activations initiales. Si les deux workflows de publication doivent être restaurés ensemble, traiter 03 puis 02 et vérifier l'autorisation de sous-workflow. N'utiliser ni import sur canevas ni redémarrage global.
4. Si un contrôle échoue, arrêter et revenir à la sauvegarde fraîche vérifiée ; ne pas écraser une décision utilisateur ou une publication intervenue depuis. Une restauration de workflow ne restaure jamais automatiquement une ligne PostgreSQL.
5. Contrôler les prochains passages naturels, sans publication forcée : reçu Resend, version de formulaire, décision explicite, sceau, identifiants Meta, concordance PostgreSQL et absence de doublon.

## Conditions restantes de clôture

- Observer les passages métier réels après livraison (en lecture seule).
- Vérifier les sources consolidées contre les exports privés exacts via l'IDE ; le contrôle hors ligne 49 nœuds / 11 assertions ne constitue pas cette comparaison.
- Exécuter les fixtures V3 adaptées dans n8n isolé si une nouvelle qualification de ces bancs est requise ; 10/10 contrôles structurels ne prouvent pas leur exécution native.
- Recette physique Android et test de la prochaine révision réelle restent ouverts.
- Autorisation distincte avant merge dans main ou nouvelle CI. Ne pas redéployer les workflows déjà reçus simplement pour clôturer le dossier.

Aucune modification de production effectuée par cette documentation.
