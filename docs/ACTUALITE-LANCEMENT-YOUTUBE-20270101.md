# Lancement YouTube — Les Minutes Gourmandes du Cambodge (1er janvier 2027)

- Teaser V5 validé par le propriétaire ; original 20 s conservé dans la bibliothèque ChatGPT. Copie Web : H.264/AAC, 1280 × 720, 25 i/s, fast start, 2 396 640 octets. Même durée, même montage ; réencodage pour réduire le poids.
- Miniatures WebP tirées de la copie originale (480 et 960 px), crédit indiqué dans la page dédiée. Aucune nouvelle image générée.
- URL prévue : `/actualites/lancement-chaine-youtube/`. CTA vers `https://www.youtube.com/@cuisineducambodge?sub_confirmation=1`. Identifiant public cohérent avec le carton V5 validé et les métadonnées du canal.
- Lecture locale sans autoplay ni chargement vidéo anticipé ; description textuelle de l'annonce. Le modèle Actualités, le RSS et le sitemap existants sont conservés.
- Distribution **site seule** : aucune entrée n8n créée ; Facebook/Instagram et programmation YouTube sont des décisions séparées. Aucun accès à un compte YouTube en écriture.
- Contrôles locaux limités : décodage intégral, métadonnées vidéo, deux tests Node dédiés, première actualité dans le tableau trié ; SHA Git des trois médias vérifiés après création des blobs. CI Astro et rendu mobile à vérifier.
- Mise en ligne : respecter `OVH-DEPLOYMENT-RUNBOOK.md` ; revue éditoriale et accord explicite de livraison, contrôle du build, inventaire/sauvegarde/rollback ciblés, puis réception réelle de l'URL, de la plage HTTP du MP4, du lien de chaîne et du RSS/sitemap. Ne jamais synchroniser la source main dans ovh-production, ni modifier CMS/worker/automatisations.
