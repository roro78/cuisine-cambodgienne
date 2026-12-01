# #121 — Registre des droits et synchronisation JPEG

## Contrat et limites

Le registre extrait conserve exactement les douze autorisations précédentes.
`node scripts/sync-social-rights-registry.mjs` contrôle la concordance avec le
sélecteur ; `--write` ne remplace que son bloc de droits. Il ne valide pas une
nouvelle licence. Aucun autre nœud ou paramètre de workflow ne change.
Les droits ne sont jamais déduits d'une image disponible ou du texte d'Ollama.
Un ajout exige auteur, licence, source primaire, pertinence de l'image,
empreintes de l'original et du JPEG, et revue des crédits.

La synchronisation du média ne publie rien et ne change aucune approbation.
Le packager exécute le sélecteur réel, vérifie les originaux et décode les JPEG.
L'installateur ajoute des objets SHA-256 sans écrasement. Une erreur HTTP laisse
les objets vérifiés en place pour permettre une nouvelle sonde ; elle ne les
retire pas et ne rend pas le lot reçu. Le journal indique l'étape échouée sans
légende ni données d'authentification.

## Exécution du lot média

Depuis une release revue, synchroniser puis contrôler le registre avant toute
activation de cette release. Ne jamais modifier automatiquement une branche
Git ou importer un workflow n8n en production depuis le service.

```
node scripts/sync-social-rights-registry.mjs --write
node scripts/sync-social-rights-registry.mjs
/bin/sh scripts/run-social-media-sync.sh EXISTING_ASSETS_DIR https://n8n.orvekio.com/cdc-social-media/sha256/
```

L'enveloppe prend un verrou `flock` sur la destination, y compris pendant les
sondes. Une exécution concurrente termine avec 75. Un processus tué libère le
verrou sans effacer le fichier et sans récupération risquée d'un verrou périmé.

## Déclenchement sur Orvekio

Les trois unités `deploy/social/cuisine-social-media-sync.*` concernent
exclusivement les JPEG Cuisine. Elles n'exigent ni nouveau conteneur, ni port,
ni abonnement, ni changement des horaires n8n 7 h / 12 h / toutes les heures.

Avant installation : vérifier les chemins réels et Node/Sharp, sauvegarder les
unités et configurations éventuellement existantes, tester la restauration en
isolation, et conserver les réseaux/conteneurs existants. L'installation des
unités et leur activation restent distinctes de la validation locale.

Configuration privée `/home/debian/.config/cuisine-social-media-sync.env` :
`CDC_SOCIAL_RELEASE` pointe vers un checkout installé et revu ;
`CDC_SOCIAL_ASSETS` vers le répertoire réel des objets déjà servi par Nginx.
Le service ne télécharge aucun code et ne lit aucune connexion Meta/PostgreSQL.

Après intégration complète et qualification d'une release média, le circuit de
livraison remplace atomiquement le fichier privé
`/home/debian/.local/share/cuisine-social-media/qualified-release` par son SHA de
release. Le `.path` déclenche le service ; le `.timer` réessaie après une heure
pour couvrir les erreurs temporaires. Ne pas remplacer le marqueur pendant un
build partiel. Une nouvelle release ne doit pas rendre son nouveau sujet
sélectionnable dans n8n avant réception du JPEG : la synchronisation de la
source du sélecteur et sa livraison effective sont deux étapes distinctes.
Ce raccordement au circuit de livraison doit être constaté avant de déclarer
l'ingestion entièrement autonome.

Après activation autorisée : contrôler `systemctl status`, `journalctl`, les
SHA-256 externes et un ajout inédit sans publication Meta. Rollback : désactiver
uniquement ces unités et restaurer leur configuration sauvegardée. Conserver
les objets immuables et toutes les approbations existantes.

## Preuves de qualification du 1er décembre

- 13 tests nouveaux de la branche initiale effectivement exécutés : PASS.
- Workflow 01 entier inchangé par les cinq commits initiaux ; douze droits
  comparés strictement avec le bloc du sélecteur : identiques.
- Paquet local réel : 12 qualifiés / 25 exclus.
- Endpoint Orvekio : 24 GET externes standard/Meta-ExternalAgent, octets et
  MIME conformes. Ce profil HTTP n'est pas une ingestion Meta réelle.
- Tests supplémentaires d'intégration : médias réels, répétition idempotente,
  refus d'un objet altéré, exclusion concurrente et libération du verrou,
  nouvelle identité temporaire sans écriture au registre de production.
- `systemd-analyze verify` et syntaxe shell : PASS.
- Brouillon quotidien : exécution 625 réussie, id 11 approuvé à 07:08:56 Paris,
  sous #266. Cycle de midi encore futur, aucun déclenchement manuel.

Référence de reprise : GitHub #121, commentaire 7302780924. La source primaire
Commons `https://commons.wikimedia.org/wiki/File:Prahok_ktis.jpg` a aussi été
consultée pour préparer un candidat ultérieur : Thomas Wanhoff, CC BY-SA 2.0,
licence Flickr vérifiée par Commons le 14/10/2023. Aucun nouveau droit de
production n'est accordé par ce document.
