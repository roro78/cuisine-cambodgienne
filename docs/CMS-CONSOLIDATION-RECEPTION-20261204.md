# Studio Cuisine du Cambodge : consolidation et réception

## Filiation et sauvegarde

La base distante relue est `94dbe7ef716a4a00ec676f81163b4072a291a9d2`. Les deux candidats détachés `cbbfd452` et `0e2d287b` ont été récupérés sans les reconstruire. Le bundle incrémental a été restauré à partir de la base dans un dépôt indépendant : SHA du candidat `0e2d287be025cc59e4d915741c20b06f657555fe`, arbre `1a6066d1bcc9437b6a7ef95bf853a0231b8ce6d9`. Les nouvelles corrections descendent de ce candidat. La branche locale Amok et le stash du poste d’origine n’ont pas été ouverts ni modifiés.

## État par fonctionnalité

| Périmètre | Preuves acquises | Reste avant réception |
| --- | --- | --- |
| Site Astro et catalogue | Build 50 pages ; trois index valides. En production : 36 fiches dans chaque index. Le build en contient 37 ; les 36 identifiants communs et leurs empreintes sont identiques. La seule entrée supplémentaire locale est `atelier:atelier-pratique-amok-trey`. | Ne pas livrer les trois index locaux ni publier Amok implicitement. |
| Studio privé | Navigation Créer / Mes contenus / Publications / Calendrier, cinq formulaires, création privée, consultation d’historique et invalidation des liaisons périmées sous Chromium simulant différentes largeurs. OVH anonyme : écran de connexion protégé, bibliothèque bloquée. | Comparer fichiers et sommes de contrôle sur OVH ; ouvrir chaque parcours sur le Studio réellement installé. |
| Sessions, CSRF, reconnexion et export #231/#233/#234 | Tests HTTP/PHP 8.4 et Chromium isolés : refus appropriés, expiration par inactivité et plafond absolu, récupération de la page, et téléchargement des sept textes sans passer outre login, version ou CSRF. Aucun changement de compte réel. | Confirmer la parité PHP 8.3 et le fonctionnement authentifié sur OVH. |
| Portions et cohérence #232 | Navigateur, régressions Node et PHP ; réserves, quantités, casseroles et températures/durées, contrôles d’allergènes. Les fichiers de portions déjà identiques n’ont pas été réappliqués. | Qualification de réception sur les fiches autorisées en production. |
| Calendrier et découverte #259 | Calendrier mensuel conservé. Aperçu des dates en lecture seule et suggestions issues des index existants : filtre des liens déjà publiés, préremplissage dans le formulaire commun et rejet des suggestions périmées ; empreintes des révisions inchangées sous Chromium. Pas d’appel documentaire externe. | Ne pas activer la confirmation groupée tant que la concurrence avec les jobs et la priorité de l’atelier Coral ne sont pas garanties. La date peut être réglée individuellement dans la fiche. Dossier visuel et lien fait/source avancés restent à intégrer sélectivement. |
| Carnets/C2 et cinq familles | Réconciliation #248 déjà présente via #249 : plan borné et faits fournis reproduits, URLs en note privée ; cas Kep et cinq contrats testés avec fournisseurs simulés. Le parcours PHP → HTTP → job → retour au formulaire est exercé localement sur la fixture privée. | Version, image et statut effectifs du worker à relire sur Orvekio ; ne pas relancer Ollama pour remplacer une preuve de version. Réception des générations réelles et état privé de la v2 Kampong Speu non attestés ici. |
| Coral, droits et visas #235 | Préparation et droits récupérés sans sonde du fournisseur, limite de fraîcheur du visa testée, droits séparés de l’autorisation financière. Tests mobile local, zéro génération payante. | Autorisations humaines et réception du parcours réellement installé. |
| Sept narrations, voix et MP3 #236 | Trois briques isolées récupérées : contrat de requête, transport désactivé par défaut et préécoute privée. Simulations Node vérifient le verrou de dépense, l’absence de renvoi après un résultat incertain et les empreintes des WAV. Les scripts ponctuels Amok, publication, service de déploiement et autorité LIVE ne sont pas activés. | Raccordement complet du bouton unique au travailleur existant, production réelle, écoute intégrale et publication contrôlée restent non réceptionnés. Les fichiers MP3 historiques ne sont pas touchés. |
| Visuels et projection Astro | Fixture navigateur : création privée simulée, sélection, révocation à la révision et intégrité des fichiers historiques. Aucun média ou index ajouté au différentiel de code. | Droits sur les nouveaux médias, projection précise et sauvegarde/rollback ciblés du vrai site. |
| Social #121 | Hors des changements Git. Les trois workflows et horaires restent acquis ; Supabase confirme nº 13 = recette, deux plateformes enregistrées publiées à 12 h 01 le 4/12. Le courriel du 4/12 à 07 h 00 min 59 s correspond au nº 14 = atelier, approuvé à 08 h 21 ; encore en attente sur les deux plateformes lors du relevé. | Concordance indépendante Meta si accès, révision réelle d’un prochain brouillon, aucun nouvel envoi de test. |

## Sort des PR

| PR | Décision sur ce candidat |
| --- | --- |
| #231, #232, #233, #234 | Apports utiles récupérés dans les commits parents et testés localement. Pas de fermeture avant preuve de livraison/réconciliation. |
| #235 | Droits et visas repris ; ni génération réelle ni extension de la portée de dépense. |
| #236 | Trois modules isolés réintégrés sans branchement. Transport complet et publication restent à réconcilier ; ne pas réutiliser les scripts ponctuels. |
| #240, #241, #242, #243, #244, #246 | Comparer les apports et preuves uniques à la réconciliation #248/#249 et à l’image installée ; ne pas fusionner en bloc ni réinstaller ces workers. |
| #259 | Aperçu et découverte repris. Les autres évolutions (enregistrement groupé, dossier avancé, correspondance fait/source) ne sont pas déclarées intégrées. |
| #218, #219 | Préflight documentaire et staging historique à comparer à la configuration réellement installée avant remplacement ou fermeture ; aucun secret, réseau ou service modifié. |

## Publication et rollback

- La référence Git `ovh-production` observée à `775a0674a2908928f3092062db12264f876d9da3` n’atteste pas les octets PHP ou l’image Docker réellement installés.
- Les 25 workflows versionnés ont été relus. Aucun déclencheur `create` trouvé ; la CI sur `main` et plusieurs workflows sur PR peuvent se lancer. Déploiement OVH principal manuel, et anciens workflows associés à des marqueurs de mise en production précis. Le webhook externe actuel et les conditions réelles d’exécution restent non vérifiés : aucune référence distante n’a été créée.
- Avant livraison, relever en lecture seule les empreintes des seuls fichiers Studio concernés (entrée, bibliothèque, export, audit et Coral), le manifeste réellement servi ainsi que l’identifiant d’image/empreinte worker sur Orvekio. Sauvegarder ces seuls fichiers et les droits de stockage ; qualifier une restauration isolée. Ne jamais embarquer index locaux, historiques, MP3, secrets ou données privées.
- Publier seulement le différentiel approuvé. Si une régression est constatée, arrêter la recette ; restaurer les fichiers PHP sauvegardés et leurs permissions, ou revenir à l’image worker précédemment attestée si ce périmètre a été effectivement modifié. Ne pas restaurer à l’aveugle des jobs ou effacer une révision.
- Le retrait de `gpt-4o-mini-tts` le 6 janvier 2027 est annoncé dans la [documentation OpenAI](https://developers.openai.com/api/docs/deprecations). Cela empêche de considérer le vieux profil comme une livraison durable. Aucun fournisseur ni modèle n’a été activé ou remplacé ; une qualification du transport et de la voix, avec autorisation de coût, précède toute synthèse réelle.

**Verdict : candidat local consolidé, NO GO mise en production en l’absence de relevé des versions privées, de recette LIVE et d’autorisation de livraison.** Aucune PR historique ne doit être fermée avant de démontrer que ses apports et ses preuves sont conservés.
