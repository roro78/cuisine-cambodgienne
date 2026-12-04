# Révisions sociales — finalisation du 3 décembre 2026

## Reprise après correction du faux doublon — 4 décembre 2026

Le correctif de la [PR #273](https://github.com/roro78/cuisine-cambodgienne/pull/273) est livré : comparaison SQL et génération 01 distinguent une paire fiable recette/atelier ; clés, verrous, trigger et workflow 02/03 conservés. Version 01 active a9f5ecd8-8bbd-4677-8f32-282f42a54426, 49 nœuds, 07 h Europe/Paris.

Nº 9 régularisé sur Instagram : **18095961266206213**, [publication vérifiée](https://www.instagram.com/p/DggXkSaiHOg/), conteneur 18458594101120388, Meta/PostgreSQL concordants. Facebook, contenu approuvé, nº 8 et nº 13 inchangés. Le rappel quotidien nº 9 peut être désactivé. Les sauvegardes actuelles sont restaurables et les environnements temporaires supprimés.

Lire [la réception détaillée](SOCIAL-PRODUCTION-RECEPTION-121.md) pour cause, 20 tests PostgreSQL/12 contrôles du sélecteur, livraison, rollback et archives. Les SHA GitHub/locaux finaux figurent dans #121 après synchronisation. Les mentions de blocage nº 9 ci-dessous sont historiques et dépassées. La réception technique est reçue ; Android physique et révision réelle restent deux critères contractuels du propriétaire. Ne pas déclarer la réception opérationnelle complète ni fermer #121 avant ces preuves.

## Point de reprise consolidé — 4 décembre 2026

Le lot technique est consolidé dans la [PR #272](https://github.com/roro78/cuisine-cambodgienne/pull/272), avec qualification native des dix cas adaptés manquants et comparaison stricte des trois workflows LIVE : PASS. Les 65 tests JavaScript restent acquis, sans relecture générale ni redéploiement. #271 est intégralement préservée et sera fermée comme remplacée seulement après fusion vérifiée. Le registre #121 porte les SHA GitHub/locaux finaux et la réception après synchronisation des deux worktrees.

Le nº 9 atelier Lok Lak demeure bloqué par le garde PostgreSQL commun avec la recette nº 8 : approbation/droits/sceau valides, ancien conteneur expiré, aucun média Instagram de l'atelier parmi les 60 médias lus. Aucune écriture Meta ou métier, aucun contournement. Nº 13 approuvé/en attente, inchangé. Le workflow temporaire de lecture est supprimé ; le rappel nº 9 reste nécessaire. La réception globale ne peut donc pas être déclarée close.

Les résultats détaillés, les horaires/versions, la restauration, les limites des sauvegardes et les preuves expurgées sont dans [SOCIAL-PRODUCTION-RECEPTION-121.md](SOCIAL-PRODUCTION-RECEPTION-121.md). Les sections du 3 décembre ci-dessous restent historiques, notamment le statut alors non approuvé du nº 12 ; sa publication ultérieure est acquise dans #121.

Suivi : [registre #121](https://github.com/roro78/cuisine-cambodgienne/issues/121), [PR #271](https://github.com/roro78/cuisine-cambodgienne/pull/271).

Le raccordement concerne uniquement le workflow 01. Les workflows V3 02 et 03 ont leurs circuits de publication et leurs horaires conservés. Une correction produit une nouvelle version non approuvée ; seul le propriétaire peut l'approuver.

## Fonctionnement livré

- Formulaire HTTP commun : approbation, refus, correction Facebook, Instagram, des deux textes ou du visuel. Les champs de texte proposés sont facultatifs ; en leur absence, le système utilise un autre angle déjà relu correspondant aux faits et à l'empreinte de la source.
- Renvoi immédiat après une correction réalisable, sans attendre 7 h. Historique intégral des versions, demandes et décisions dans le stockage existant ; aucune migration.
- Réservation atomique de la version et de l'envoi. Ancien formulaire, double clic et décisions concurrentes protégés. Les états de publication et les identifiants Meta empêchent une correction après le début de publication.
- Légendes sans crédit photographique ; lien canonique conservé. Droits conservés en interne. Une alternative exige des droits admissibles, deux JPEG accessibles (public et diffusion), leur signature et leur SHA-256 concordants. Les photos déjà refusées sont exclues par URL, empreintes et provenance.
- Le catalogue d'alternatives en production est vide faute d'autres visuels reçus et qualifiés. Une demande de changement de visuel entraîne donc un avis au propriétaire, sans invention de média ni publication. Le parcours positif est qualifié avec un JPEG fictif isolé.
- Envoi Resend : corps et clé figés par version, identifiant du fournisseur enregistré. Une erreur transitoire ou une réponse ambiguë autorise une seule reprise avec le même corps et la même clé, dans la fenêtre conservatrice de 23 h. Échec permanent, seconde erreur ou réservation interrompue : rapprochement explicite, sans nouvel envoi aveugle.
- Expiration de formulaire après 72 h ; aucune approbation automatique.

## Construction et restauration

Le constructeur hors ligne applique le différentiel à un export LIVE de 01 :

```sh
node scripts/complete-social-revisions.mjs live-01.json candidate-01.json
```

Un troisième argument facultatif fournit une liste d'alternatives déjà qualifiées, indexées par identité de contenu. Il ne faut jamais y injecter les champs reçus d'un formulaire comme preuve de droits.

Les exports LIVE, données métier, sauvegardes, URL signées des formulaires et preuves détaillées restent privés, hors Git. La livraison utilise l'API officielle déjà qualifiée. Le retour arrière reconstruit le contenu sauvegardé puis réactive sa version publiée d'origine ; aucune restauration de ligne métier ne doit écraser une décision du propriétaire ou une publication intervenue depuis.

## Qualification

Les acquis antérieurs (26 tests JavaScript, 4 PostgreSQL, banc n8n #687, méthode API et restauration) ont été récupérés sans être rejoués.

Le nouveau lot local comporte 30 tests JavaScript. Quatre tests existants ont été adaptés à la suppression obligatoire des crédits et vérifiés séparément ; les autres acquis ne sont pas rejoués. Le banc isolé emploie la version n8n installée, un PostgreSQL indépendant et de vrais GET/POST sur les formulaires Wait. Resend et les téléchargements JPEG sont simulés ; aucun appel de publication Meta n'y est effectué. L'approbation et le refus normaux, les corrections ciblées, trois corrections successives, les visuels, les erreurs/reprises d'envoi et les courses de décision sont vérifiés dans ce banc.

Les défauts détectés avant livraison ont été corrigés : la préparation modifiait la référence utilisée par le compare-and-swap ; le contrôle de signature JPEG intervenait après le nœud Crypto qui supprime le binaire ; les fins de ligne Windows empêchaient le retrait d'un import dans le code embarqué de correction. Les tests de non-régression et le parcours natif couvrent ces causes. Le banc attend les écritures PostgreSQL par interrogation de l'état final, au lieu de supposer un délai fixe. L'interface CLI n8n peut retourner une erreur de sérialisation d'une réponse HTTP circulaire après un moteur effectivement en attente : l'état enregistré, le reçu fournisseur et le véritable formulaire constituent les preuves de résultat.

Le contrôle des adresses ne dépend plus d'un constructeur global `URL`, absent du bac à sable installé. Un test local et le parcours JPEG natif vérifient cette compatibilité.

La recette physique sur un téléphone Android n'est pas revendiquée. Le formulaire réel et sa déclaration de viewport mobile sont contrôlés par HTTP. La temporisation de 72 h est contrôlée par horloge simulée dans le test local.

## Brouillons concernés

Le nº 12 a reçu une proposition corrigée par Resend le 2 décembre. La finalisation a renouvelé le formulaire encore non approuvé afin qu'il embarque le graphe complet ; les légendes, le lien, le visuel et les droits restent identiques. Les anciens jetons perdent le droit de décider sur la nouvelle version. Aucune approbation n'est effectuée par l'agent.

Le nº 11 était bloqué parce qu'un ancien interpréteur n'avait pas reconnu une création de conteneur Instagram pourtant acceptée par Meta. Après contrôle d'absence de publication et autorisation ciblée du propriétaire, seul le conteneur existant a été rattaché à Instagram. Le passage horaire de 03 a publié le 2 décembre à 22 h Paris : [publication Instagram vérifiée](https://www.instagram.com/p/DgcZanWFCJX/). PostgreSQL et Meta concordent. Facebook conserve sa publication d'origine, sans republication.

Les résultats définitifs de livraison et les reçus sont consignés dans #121 et #271. Aucun merge, redémarrage global, nouveau service persistant ou changement d'AhoraGO/Ollama n'est requis. Le commit de la PR porte `[skip ci]`, conformément à la [méthode documentée par GitHub](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs), pour respecter l'interdiction de nouvelle CI.

## Réception définitive

34 contrôles JavaScript distincts (30 nouveaux et 4 adaptés), 26 scénarios natifs n8n/HTTP/PostgreSQL et 5 contrôles PostgreSQL de reprise Instagram reçus : zéro échec résiduel. Tous les cas du banc final ont été exécutés. Voir la [preuve structurée](proofs/social-revisions-121-20261203.json).

Version réellement publiée de 01 : `e1bd8f8d-9de1-4aea-b869-26aa7b379446`, active, 49 nœuds, 7 h Europe/Paris. Le premier essai avait provoqué un ajout automatique de `webhookId` par n8n ; retour arrière exécuté et vérifié, puis identité du nouveau nœud d'attente rendue explicite et nouvelle livraison reçue par comparaison stricte. 02/03 et les autres services sont inchangés.

Dernier envoi du nº 12 accepté par Resend : `01a2393a-d35e-793f-a1c4-ed856e59c687`. Formulaire GET 200, bonne version et graphe publié vérifiés, textes/image/droits/historique conservés. État au contrôle final : `draft`. Aucune approbation par l'agent.
