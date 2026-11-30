# Synchronisation 02 vers 03

Le 02 conserve son passage quotidien de midi. Après la persistance du conteneur,
il transmet seulement l’identifiant de ligne, celui du conteneur et leurs états
au 03 existant avec Execute Sub-workflow, sans attendre sa fin. Le 03 accepte cet
appel uniquement du 02 et attend une minute avant sa réservation ciblée. Aucun
webhook public, nouveau workflow, nouvelle connexion ou migration SQL.

La réservation reste `FOR UPDATE SKIP LOCKED`. Le couple ligne/conteneur est
revérifié en base. Une cible inexistante, ancienne ou déjà publiée n’entraîne
jamais la sélection d’un autre contenu. Le passage horaire conserve sa sélection
générale, sans cible fournie par l’extérieur.

`FINISHED` seul autorise `submitting`, puis un unique `media_publish`.
`IN_PROGRESS` rend le même conteneur au secours horaire. Toute autre réponse
passe en revue manuelle. Une interruption en `checking`, `creating` ou
`submitting` reste exclue des reprises automatiques, conformément à la règle
historique. Les POST Meta ne sont jamais réessayés automatiquement. L’échec de
l’appel interne laisse le conteneur persisté disponible au passage horaire.

Le contrôle à une minute est une première tentative, pas un délai de publication
garanti. Un traitement Meta plus long utilise la cadence horaire conservée.

## Livraison et rollback

L’autorisation du propriétaire du 30 novembre vise ce raccordement en production
après tests. Exporter les deux définitions réelles, vérifier leurs versions
publiées et leurs empreintes, puis utiliser
`scripts/prepare-social-instagram-handoff.mjs`. Le préparateur conserve tous les
anciens nœuds et connexions aux fournisseurs, hors les deux requêtes explicitement
revues. Il refuse les versions inattendues et les données épinglées.

Tester import/réexport du backup et du candidat en n8n 2.32.7 isolé, sans réseau ni
secrets réels. Livrer d’abord le 03 puis le 02, avec suspension ciblée, import et
publication UI, sans redémarrage. Comparer les versions publiées et les empreintes
des autres workflows. Ne pas exécuter le 02 en production pour le tester.

Rollback en ordre inverse, restaurer et republier le 02 sauvegardé avant le 03.
Ne pas modifier les lignes métier lors du rollback. Un conteneur persisté peut
encore être traité par le 03 horaire, selon son état certain.

Références techniques examinées, documentation Execute Sub-workflow de n8n et
sources officielles des nœuds ExecuteWorkflow, ExecuteWorkflowTrigger et Wait au
tag `n8n@2.32.7`. La temporisation relative de 60 secondes ne modifie aucun cron.
