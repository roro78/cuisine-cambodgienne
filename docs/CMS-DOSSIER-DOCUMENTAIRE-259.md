# Studio : dossier documentaire privé (#259)

Reprise sélective de `a67811678b2a635cb48af55f03966c2c28199ce1` sur `40cd5297cc2614f7182b0079ad0d3a2380688646`. Les brouillons et projections existants restent compatibles.

- Dans un nouveau Carnet non lié à une fiche publique, enregistrer les faits vérifiés manuellement, chacun avec sa source HTTPS et sa date de contrôle. Un même fait peut citer plusieurs sources. Les pistes, désaccords et notes restent en dehors du brief.
- Utiliser « Préparer le contexte à partir du dossier vérifié ». Cette lecture seule construit les listes et les correspondances à partir de la dernière révision enregistrée. Relire le contexte et confirmer séparément la transmission avant de générer. Ce brief est refusé pour un adaptateur synchrone qui ne dispose pas de la séparation du worker C2. Le formulaire ne marque aucun fait comme vérifié, n'appelle pas le moteur et n'effectue aucune réservation.
- Une correspondance doit couvrir chaque fait et chaque source déclarés, sans indice inexistant ni doublon. Le worker maintient les sections à partir des seuls faits fournis ; liens et correspondances restent dans la note privée, pas dans les données envoyées à Ollama ni dans les champs projetés. Les briefs manuels antérieurs sans correspondance restent compatibles.
- Une photographie candidate peut conserver une légende, la page d'origine, le crédit, la licence et sa preuve, datés si marqués « vérifié ». C'est une fiche privée, pas un téléchargement, un média publié ou une autorisation de droits. La projection Astro et les index publics n'en sont pas modifiés.
- La recherche Crossref facultative est **inactive par défaut**. Elle nécessite le réglage privé explicite `culture_research_enabled => true`, PHP avec cURL et la confirmation de l'envoi des seuls mots-clés saisis (aucun titre privé prérempli). Origine fixe, HTTPS, sans redirection ; résultat borné. Les pistes DOI sont **à vérifier** et ne sont ajoutées au brouillon que lors d'un enregistrement séparé. Aucune personne ni aucun fournisseur n'a été contacté pendant la qualification.

## Qualification isolée

- `php tests/php/editorial-culture-evidence-smoke.php`
- `php tests/php/editorial-ai-content-async-smoke.php dist`
- `node --test tests/editorial-culture-mapping.test.mjs tests/editorial-ai-job-gateway.test.mjs`
- `CHROME_BIN=<Chromium> PHP_BIN=<PHP> node --test tests/editorial-studio-documentary.test.mjs` (données synthétiques, PHP réel, transport Crossref fictif ; cURL bloqué dans le processus PHP).

Le worker présent sur Orvekio n'est pas assimilé à ce candidat : la conservation de la correspondance dans sa note privée doit être vérifiée par empreinte et contrôle autorisé de sa version. Préparer un différentiel ciblé et un retour arrière du Studio/worker ; ne jamais remplacer les index publics ni modifier le pilote culture ou les quotas.
