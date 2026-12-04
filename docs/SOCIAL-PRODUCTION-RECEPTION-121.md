# Réception technique et restauration — #121

## Correction métier reçue — 4 décembre 2026

Ce point prévaut sur la réception partielle ci-dessous. La [PR #273](https://github.com/roro78/cuisine-cambodgienne/pull/273) corrige durablement la distinction recette/atelier et porte les preuves de livraison. Les SHA GitHub et locaux finaux sont consignés dans le [registre #121](https://github.com/roro78/cuisine-cambodgienne/issues/121) après fusion et synchronisation.

### Cause et correction

subject_keys rapproche une identité et ses références. Ce rapprochement servait également de verdict définitif dans subject_conflict et dans le sélecteur JavaScript de 01. Ainsi l'atelier Lok Lak nº 9 était assimilé à la recette nº 8.

Les anciennes clés, les verrous consultatifs ordonnés, le trigger, les contraintes et les signatures sont conservés. Le helper SQL additif editorial_kind(source,snapshot) reconnaît uniquement un source_id typé valide dont snapshot.id et snapshot.kind concordent. subject_conflict ignore l'intersection seulement entre une recette et un atelier tous deux fiables, dans les deux sens. Même famille, nature inconnue, identité contradictoire et historique incomplet gardent la protection conservatrice. COALESCE(...,FALSE) empêche un NULL SQL d'affaiblir ce contrôle. Aucune colonne, catégorie, exception nº 9 ou référence historique modifiée.

Le SQL seul ne suffisait pas : le sélecteur de 01 construisait indépendamment le même faux doublon. L'historique ne projette désormais que la nature vérifiée, sans exporter le snapshot complet. Le différentiel publié touche deux nœuds de 01 sur 49, avec identifiants, paramètres persistants, credentials référencés, horaires et graphe conservés. Version active de 01 : a9f5ecd8-8bbd-4677-8f32-282f42a54426. 02/03 restent strictement inchangés, actifs à midi/chaque heure ; 01 reste actif à 07 h Europe/Paris et la liaison 02 → 03 est conservée.

### Qualification et régularisation nº 9

Défaut reproduit sur les 12 lignes LIVE restaurées dans PostgreSQL isolé 16.14, sans réseau ni montage de production. Forward, rollback puis réapplication conservent les empreintes des lignes, des clés et du trigger. 6 tests PostgreSQL directement concernés et 14 tests ciblés PASS : doublons de chaque famille, deux directions recette/atelier, inconnus, historiques incomplets, concurrence réelle avec chevauchement prouvé, publication confirmée et reprise idempotente. Les 12 contrôles distincts du sélecteur sont reçus ; le chemin de fixture Windows utilise fileURLToPath. Les 75 qualifications acquises ne sont pas rejouées en bloc. Cible LIVE PostgreSQL 17.11, fonctions appliquées et relues avec le rôle applicatif.

Livraison via le canal administrateur Supabase CLI déjà authentifié du projet Cuisine, puis API officielle n8n pour le seul différentiel 01. Les 12 lignes métier restent strictement inchangées pendant cette livraison. Aucune nouvelle clé, élévation de rôle, désactivation du garde ou restauration de lignes.

Après nouvelle preuve Meta sans doublon, ancien conteneur 18457903471120388 confirmé expiré, approbation/droits/sceau et JPEG immuable vérifiés, une réservation atomique conditionnelle réconcilie la ligne partiellement publiée. Le SQL opérateur générique social-instagram-expired-reconcile.sql refuse un second claim et une publication déjà confirmée ; il n'est pas ajouté à un cron. Création et persistance utilisent les interpréteurs et gardes habituels ; réservation, READY, submitting, publication et persistance reprennent le parcours 03 ciblé. Dans le workflow temporaire, la revue des conflits est seulement restreinte davantage à l'identifiant ciblé.

**Nº 9 publié et vérifié :** conteneur 18458594101120388, identifiant Instagram **18095961266206213**, [publication](https://www.instagram.com/p/DggXkSaiHOg/). Meta confirme le conteneur PUBLISHED et la légende exactement approuvée ; PostgreSQL indique global/FB/IG published. Facebook reste 1597867495706194, sans nouvel appel de publication Facebook. Nº 8 et toutes les autres lignes sont strictement inchangés. Le nº 13 recette:num-banh-chok reste approved, FB/IG pending, sans identifiants Meta, en attente nominale du cycle naturel. **Le rappel quotidien nº 9 peut être désactivé** ; aucune automatisation de rappel n'est modifiée par cette mission.

### Restauration et nettoyage

Migration : automation/n8n/sql/social-editorial-identity.sql, transaction avec verrou de table et délais bornés. Rollback exact qualifié : restaurer d'abord la version 01 sauvegardée et sa version publiée d'origine, puis appliquer social-editorial-identity-rollback.sql. Le helper additif reste présent pour les exécutions déjà en vol. Ne jamais utiliser ici le script historique qui désinstalle tout le garde. Un rollback de définition ne retire ni publication Meta ni identifiant définitivement enregistré et ne doit jamais écraser une décision intervenue depuis.

Recherche finale bornée : 165 JSON supplémentaires, dont 66 locaux et 99 VPS, en 43,5 secondes ; aucune correspondance avec les trois empreintes historiques, aucune erreur ou limite atteinte. Les chemins précis restent dans le rapport privé ; les anciennes empreintes restent conservées dans la preuve précédente. Aucun fichier reconstruit n'est présenté comme original.

Un point actuel complet du périmètre contient les trois exports LIVE, quatre définitions de fonctions, trigger, contraintes, index et les 12 lignes après publication. Restauration réellement vérifiée dans PostgreSQL isolé : empreinte globale et définitions exactes, nº 9 publié sous le bon ID. Archive CRC vérifiée, SHA-256 49e8c75fc3b55233e921876011a14456ba0830ac827b85f884647b88cbbbd9a4. Point avant modification et point actuel conservés hors Git dans LOCALAPPDATA/CuisineDuCambodge/receptions/identity-121-20261204/. Les credentials restent dans les mécanismes existants ; aucune valeur exportée.

Le workflow temporaire inactif H0kPl3zjsb81oeNB est supprimé, absence vérifiée HTTP 404. Le conteneur PostgreSQL de qualification est supprimé. [Preuve expurgée et résultats](proofs/social-editorial-identity-20261204.json).

### Réception restant au propriétaire

Opérations techniques restantes : **reçues**. Réception opérationnelle complète : **non déclarée**, car deux critères contractuels restent à réaliser :

1. Sur un téléphone Android physique, ouvrir le dernier formulaire réel reçu, vérifier image/légendes, champs lisibles, boutons, défilement et confirmation de la décision choisie par le propriétaire. Aucun test physique n'est simulé par le contrôle HTTP.
2. Sur un prochain brouillon que le propriétaire souhaite réellement corriger, demander une révision légitime depuis ce formulaire ; vérifier le renvoi immédiat, la nouvelle version non approuvée, le contenu demandé et l'historique conservé. Vérifier qu'un ancien formulaire ne peut plus décider, puis faire prendre au propriétaire l'approbation ou le refus réel. Ne pas modifier le nº 13 pour fabriquer cette recette ni créer de publication factice.

Le registre #121 reste ouvert pour cette réception propriétaire. Aucun nouveau coût payant, déploiement OVH ou chantier photographique associé.

## Finalisation autorisée — 4 décembre 2026

La [PR #272](https://github.com/roro78/cuisine-cambodgienne/pull/272) consolide la branche `chore/social-technical-release-121` vers `main`. Cette réception complète et prévaut sur les conditions historiques ci-dessous. Le SHA de fusion GitHub, les SHA locaux et le sort définitif de #271 sont consignés dans le commentaire final du [registre #121](https://github.com/roro78/cuisine-cambodgienne/issues/121), après exécution des opérations. Le rapport de reprise est [la finalisation existante](SOCIAL-REVISIONS-121-FINALISATION-20261203.md).

### Qualification et LIVE

- Les 65 tests JavaScript sont acquis à la reprise et ne sont pas rejoués : aucun code exécutable du lot n'est modifié pendant cette finalisation.
- Les dix cas adaptés manquants sont reçus sur n8n natif `2.32.7` : `FINISHED`, `IN_PROGRESS`, `ERROR`, `EMPTY`, puis `FIRST/RETRY × CREATED/REJECTED/AMBIGUOUS`. Les trois positifs produisent chacun une publication fictive ; les sept autres n'en produisent aucune. Les dix cas négatifs du banc natif historique #661 étaient déjà reçus et ne sont pas rejoués.
- Laboratoire Docker avec image installée, `--network none`, aucun montage de production, credential réel, appel Meta ni accès SQL métier ; limites 1280 Mio, 0,75 CPU, 192 processus. Conteneur supprimé. Les 66 instances de nœuds exécutables conservés sont strictement égales aux sources. Seuls les simulations, délais, attente de sous-workflow et identités du laboratoire diffèrent. [Preuve native publique](proofs/social-native-final-20261204.json).
- Comparaison exacte de 01 réussie : constructeur actuel appliqué au bon prédécesseur privé, `id/name/nodes/connections/settings` identiques à la version LIVE publiée de 49 nœuds. Les exports courants de 01/02/03 et leurs versions publiées correspondent aux réceptions antérieures ; références de credentials, identités et métadonnées persistantes sont conservées. Aucun redéploiement.
- 01 actif à 07:00, version `e1bd8f8d-9de1-4aea-b869-26aa7b379446` ; 02 actif à 12:00, version `e3703e48-ae76-402c-a1d4-308aad2f2b89` ; 03 actif chaque heure, version `a2503cc6-ff84-4901-8ea2-caa7f1ffc104`. Fuseau commun `Europe/Paris`. Liaison automatique 02 → 03 et autorisation d'appel préservées.

### Nº 9 : blocage précis, aucune republication

L'atelier `atelier:lok-lak-de-la-poele-a-l-assiette` reste distinct éditorialement de la recette nº 8. Son approbation du 29 novembre, ses droits et son sceau recalculé sont valides. Facebook reste publié sous `1597867495706194`. Le conteneur historique `18457903471120388` répond HTTP 200 avec `status_code=EXPIRED`.

La lecture native Meta, avec les références aux credentials n8n existants, parcourt les 60 médias Instagram disponibles sans pagination restante. Aucun média de l'atelier n'est trouvé. La recette nº 8 est bien présente sous `18157803721534337` ; ce média ne doit pas être republié.

La fonction PostgreSQL existante `cuisine_social.subject_conflict(9,source_id,source_snapshot)` renvoie cependant `true`, car l'atelier référence aussi le sujet `recette:lok-lak`. Le garde commun interdit la réservation de publication et le passage `ig_state='submitting'`. Cette restriction technique ne transforme pas l'atelier en doublon éditorial définitif. Aucun contournement, modification du garde ou nouvelle création de conteneur n'est effectué. La création d'une exception sûre ne fait pas partie de cette réception.

Les lignes nº 9 et nº 13 sont strictement identiques avant/après les contrôles. Zéro écriture métier ou Meta. Le workflow temporaire manuel, isolé et inactif `r3JiIYUL0pcXO0VR` est supprimé après conservation des preuves privées. Aucun credential Meta exporté ou déchiffré. Le nº 9 reste `manual_review` ; **son rappel quotidien ne peut pas être désactivé**.

Le nº 13 Num Banh Chok demeure `approved`, Facebook/Instagram `pending`, sans identifiants Meta, approuvé le 3 décembre à 07:02:59 Paris. Attente du prochain passage naturel ; aucun déclenchement général du 02 ni changement du nº 13.

### Git, sauvegardes et limites

Les 14 fichiers utiles de #271 ont des blobs strictement identiques dans la branche technique initiale `db64a32e596da6a41a1b26dcd10d9c5fcd8fb41c`. #271 ne peut être fermée comme remplacée qu'après la fusion vérifiée de #272. Les branches historiques sont conservées.

Les nouveaux exports privés exacts sont conservés dans `C:/tmp/cdc121-final-20261204/live/` ; leurs empreintes sont dans la [preuve de réception expurgée](proofs/social-final-reception-20261204.json). Les trois empreintes historiques annoncées sont conservées dans cette preuve. Leurs fichiers exacts n'ont pas été retrouvés dans les deux dossiers privés et archives inspectés ; aucun de ces fichiers n'a été modifié ou supprimé. Ne jamais intégrer les exports complets, URL signées ou données métier dans Git. La procédure conditionnelle de restauration ci-dessous et sa qualification antérieure restent applicables ; aucune restauration LIVE n'est nécessaire.

La fusion utilise `[skip ci]`, les protections GitHub sont contrôlées et aucun workflow de livraison OVH ni publication Meta n'est déclenché. Aucun dépassement payant Actions n'est autorisé. Les fichiers de déclenchement des anciennes publications OVH ne sont pas dans le diff.

Réception technique des sources et du moteur : **PASS**. Réception globale du chantier : **partielle, P0 nº 9 bloqué**. Le registre #121 reste ouvert pour ce seul blocage. La recette physique Android, la prochaine révision réelle et la localisation des trois sauvegardes annoncées ne sont pas revendiquées. L'enrichissement photographique reste hors périmètre.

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
