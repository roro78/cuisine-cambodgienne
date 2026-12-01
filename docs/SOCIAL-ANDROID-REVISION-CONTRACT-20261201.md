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

## Avancée de qualification

Les trois tests PostgreSQL ont été exécutés avec succès le 01/12 dans un
conteneur éphémère sans réseau ni port, image identique au PostgreSQL installé,
base explicitement isolée et ressources limitées. Un gagnant unique observé
pour deux connexions concurrentes ; ancien contenu et versions périmées bloqués.
Le conteneur de test a été arrêté, tous les conteneurs de production conservés.

L'adaptateur `prepare-social-android-revisions.mjs` prépare un candidat du 01
sans l'appliquer. Il conserve les nœuds de sélection/génération/JPEG et l'insertion
initiale. Il ajoute un formulaire courant, un contrôle de version soumise,
la correction ciblée et le compare-and-swap. Les anciens POST de formulaire
reviennent à l'attente de décision, sans approbation ni nouveau courriel.
Le schéma hiddenField/fieldName/fieldValue a été rapproché de la source officielle
n8n Form utils ; la réception dans la version installée reste obligatoire.

Cinq tests VM supplémentaires exécutent les vrais nœuds du candidat : ciblage
Facebook seul, autre angle relu Instagram, version absente/périmée, conservation
des autres nœuds, arrêt sur visuel non qualifié. Total JavaScript : 21 tests.
La régénération automatique choisit un autre angle déjà relu ; elle ne prétend
pas satisfaire une instruction libre arbitraire. Le texte humain proposé est
une correction à approuver séparément, jamais une sortie d'Ollama.

`qualify-social-android-runtime.mjs` crée une fixture hors réseau sans credentials,
HTTP, PostgreSQL ni Wait réel. Elle vérifie dans n8n la boucle de correction,
un ancien formulaire puis la nouvelle approbation ; elle ne remplace pas une
recette HTTP du vrai formulaire Android ni les tests PostgreSQL distincts.
Aucun de ces candidats n'a été livré sur le workflow actif.
