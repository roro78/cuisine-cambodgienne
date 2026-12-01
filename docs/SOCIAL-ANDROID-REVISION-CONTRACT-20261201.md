# #121 — Contrat générique des révisions Android, préparation

Ce lot ne remplace aucun workflow actif et n'est pas encore un parcours Android
livré. Il généralise les invariants de la reprise Kep sans conserver son ID,
sa date, son sujet ou ses empreintes comme exceptions.

`scripts/social-revision-contract.mjs` prépare une nouvelle version ciblée
Facebook, Instagram, visuel ou combinaison. Il ne fait aucun appel réseau.
Le texte saisi par l'humain est distinct d'une génération IA. Les crédits
obligatoires sont conservés/ajoutés, y compris si le visuel change d'auteur.
Un visuel doit venir du vérificateur de médias existant, avec la même identité
de sujet et les empreintes vérifiées ; aucun booléen libre du formulaire ni
URL libre ne peut lui tenir lieu de preuve.

Le candidat ne devient jamais approved. Sceau et décision sont invalidés ;
la version antérieure, sa décision et sa note sont ajoutées à l'historique sous
le verrou de ligne PostgreSQL. Le compare-and-swap réserve la version une fois
seulement. Une requête perdante retourne zéro ligne et ne doit envoyer ni
courriel ni nouveau formulaire. Les versions périmées, les états partiels et
les débuts de publication sont bloqués. Identité, date et états des plateformes
ne sont jamais réinitialisés.

Tests JavaScript : 16 scénarios effectivement passés. Trois tests PostgreSQL
sont écrits (historique/idempotence, publications partielles, deux connexions
concurrentes) ; ils exigent une base explicitement nommée
`cdc_social_revision_qualification` et doivent être exécutés en conteneur
éphémère sans réseau, sans port hôte, hors Supabase et hors métadonnées n8n.
Ne pas compter les tests sautés comme réussis.

Restant avant livraison : exécuter les tests PostgreSQL ; raccorder les champs
du formulaire et le traitement de régénération ciblée aux nœuds existants ;
représenter la version corrigée et lier son nouveau formulaire au nonce de
version ; qualifier l'envoi unique, les anciens liens et le parcours Android
complet sans publication. Une modification automatique du texte n'est pas
une approbation. Une nouvelle image sans droits qualifiés reste bloquée.
