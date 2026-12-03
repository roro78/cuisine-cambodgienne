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

## Reprise après rétablissement de l'environnement — 01/12, 10 h Paris

Le candidat a été complété sur la même branche (pas de déploiement) :
- Réservation atomique de l'envoi dans le source_snapshot existant, pour une
  seule tentative par ID/version. Aucun schéma supplémentaire. Zéro ligne
  retournée arrête la branche ; les chemins initial et corrigé passent par
  la même réservation avant de préparer et envoyer leur formulaire.
- Aucune expiration automatique de cette réservation : après interruption
  ou résultat ambigu, rapprochement nécessaire, jamais réémission aveugle.
  Cela privilégie l'absence de doublon ; une interruption avant l'envoi peut
  nécessiter une reprise contrôlée.
- Une nouvelle correction retire la réservation de l'ancienne version du
  snapshot courant, en conservant cette réservation dans l'historique.
- En-tête Resend Idempotency-Key stable par ID/version, autres en-têtes
  préservés, pas de retry automatique du nœud HTTP. La garantie du fournisseur
  expire après 24 h : elle ne remplace pas la réservation PostgreSQL durable.
  Source primaire : https://resend.com/docs/dashboard/emails/idempotency-keys
- Valeurs de portée inattendues, y compris les clés héritées de prototype,
  rejetées à l'entrée du formulaire.

**Tests de cette reprise effectivement exécutés : 25 JS/VM réussis**, incluant
les quatre nouveaux cas et les cas affectés par le changement du contrat et
de l'adaptateur. Les 16 tests droits/JPEG et les 56 tests #266 n'ont pas été rejoués.
Le générateur de fixture sans I/O est adapté au nouveau nœud et s'exécute avec
OFFLINE_ANDROID_FIXTURE_READY. Deux EXPLAIN PostgreSQL sans ANALYZE réussis :
réservation d'envoi et décision humaine ; aucune de ces requêtes n'a été exécutée.

Trois nouveaux tests PostgreSQL sont écrits et syntaxiquement valides :
approbation de la nouvelle version une fois, réservation durable/historisée,
concurrence des réservations d'envoi. **Ils ne sont pas encore exécutés.**
Les trois tests PostgreSQL et les deux recettes n8n/HTTP antérieurs restent
des preuves du candidat 4ab238fb ; ne pas les attribuer au nouveau candidat.
La nouvelle réservation impose une réception PostgreSQL/n8n ciblée avant
fusion ou livraison.

Accès n8n authentifié retrouvé. Console serveur OVH : reconnexion requise.
Pas de PostgreSQL/Docker local disponible ; ne pas utiliser la base métier
comme laboratoire. Aucun workflow actif modifié, aucun courriel envoyé.

Lecture PostgreSQL à 09:58:24 Paris : posts10/11 toujours approuvés,
plateformes pending, aucun ID Meta. Midi reste futur. Le contrôle différé
12:05 reste prévu, sans déclenchement de workflow.

Restant inchangé : visuel alternatif qualifié, réception de la nouvelle
réservation, déploiement et recette Android physique. Les lots2/3/5 restent
au dernier état du registre #121 ; aucune hausse de pourcentage de livraison
n'est revendiquée sur la seule préparation de ce durcissement.
