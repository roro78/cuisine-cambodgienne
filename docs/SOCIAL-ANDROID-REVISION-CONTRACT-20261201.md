# #121 — Révisions Android : candidat et qualification du 1er décembre

État : PR #271 brouillon, aucun déploiement sur le workflow 01 actif.
Le candidat testé est le commit 4ab238fb1e242c61fe734f662f15abe8aa912abc.

## Contrat et raccordement

Le contrat prépare une correction ciblée Facebook, Instagram, visuel ou combinaison.
Toute modification invalide le sceau et la décision antérieurs ; la version précédente
et sa décision restent dans l'historique sous verrou PostgreSQL. Identité, date et
états des plateformes ne sont jamais réinitialisés. Une réservation concurrente
perdante retourne zéro ligne et ne doit envoyer aucun courriel.

L'adaptateur conserve sélection, génération, JPEG et insertion initiale. Il ajoute
le formulaire courant, le contrôle du nonce de version, la correction ciblée et
le compare-and-swap. Un ancien POST revient à l'attente sans approbation ni courriel.
Les textes non ciblés et les crédits obligatoires sont préservés.
La régénération choisit un autre angle déjà relu ; elle ne traite pas arbitrairement
une instruction libre. Une proposition humaine doit également être approuvée.

Un visuel doit venir du vérificateur de médias avec identité et empreintes
correspondantes. Aucun booléen ni URL libre ne constitue une preuve de droits.
Le formulaire candidat accepte la demande de changement de visuel, mais son
application reste bloquée en l'absence d'une alternative qualifiée raccordée.

## Tests effectivement exécutés

- 21 tests JavaScript/VM : invariants, ciblage, crédits, états partiels, anciennes
  versions, conservation des autres nœuds, arrêt sur visuel non qualifié.
- 3 tests PostgreSQL réels : historique/idempotence, refus des publications
  partielles et contenus modifiés, deux connexions concurrentes avec un gagnant.
  Base cdc_social_revision_qualification dans un conteneur éphémère sans réseau
  ni port hôte, image identique au PostgreSQL installé.
- Boucle exécutée dans n8n 2.32.7 : correction, ancienne approbation refusée,
  nouvelle approbation acceptée. Résultat N8N_LOOP_RECEIVED.
- Parcours HTTP avec le véritable nœud Wait/Form de n8n 2.32.7 : formulaire
  initial, POST de correction Facebook, deuxième formulaire, POST périmé refusé,
  POST de la version courante accepté. Deux formulaires/deux courriels simulés,
  trois soumissions, une réservation simulée ; Instagram inchangé.
  Résultat REAL_FORM_HTTP_RECEIVED. Meta viewport mobile présent.

La recette HTTP conserve des doublures sans I/O pour PostgreSQL et les courriels ;
elle complète les trois tests PostgreSQL distincts. Aucun appel Meta, Resend ou
Ollama, aucune publication. Elle n'est pas une recette physique sur Android.
Tous les conteneurs de laboratoire ont été arrêtés ; les conteneurs de production
ont conservé leurs identifiants.

Preuves privées Orvekio :
- /home/debian/.local/share/cuisine-social-media/media-sync-20261201/revision-postgres.log
- même répertoire : android-runtime/received et android-form/received.json

Les URL signées des formulaires de test ne doivent pas être publiées.

## Restant et blocage

Raccorder l'alternative visuelle qualifiée, renforcer l'idempotence de la livraison
de courriel et qualifier les reprises après interruption avant réception finale.
Un quatrième test PostgreSQL et un durcissement des en-têtes de courriel envisagés
en fin de séance ne sont PAS comptés parmi les tests exécutés ni livrés.

L'environnement de travail est devenu indisponible après fermeture des laboratoires.
Aucun candidat Android n'a été appliqué en production. Le workflow 01 reste sur
la version #266 reçue ; 02 et 03 sont inchangés. Reprendre cette PR et ses preuves,
sans reconstruire ni relancer les qualifications déjà acquises sans nécessité.
