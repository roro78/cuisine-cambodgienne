/**
 * Video ateliers embedded in already published canonical recipes.
 * No independent recipe quantities, CMS drafts, social entries or MP3 assets.
 */
export interface VideoWorkshop {
  slug: string;
  sourceRecipeSlug: string;
  episode: number;
  title: string;
  description: string;
  youtubeId: string;
  uploadDate: string;
  duration: string;
  durationLabel: string;
  thumbnail: string;
  thumbnailAlt: string;
  chapters: { title: string; seconds: number; stepIndex?: number; note?: string }[];
}

export const videoWorkshops: VideoWorkshop[] = [
  {
    slug: 'crevettes-poivre-vert-kampot',
    sourceRecipeSlug: 'crevettes-ciboulette-poivre-vert',
    episode: 1,
    title: 'Crevettes au poivre vert de Kampot',
    description: 'Suivez Srey Dara en vidéo : marinade, découpe des légumes et cuisson à feu vif des crevettes à la ciboulette khmère et au poivre vert.',
    youtubeId: '9zsf3kFitNU',
    uploadDate: '2026-12-30',
    duration: 'PT1M49S',
    durationLabel: '1 min 49',
    thumbnail: '/images/ateliers/ep01-crevettes-poivre-vert-kampot.jpg',
    thumbnailAlt: 'Miniature de l’épisode 1 des Minutes Gourmandes du Cambodge : crevettes au poivre vert de Kampot',
    // The following cue points are derived from the validated French SRT.
    chapters: [
      { title: 'Réunir les ingrédients', seconds: 29, note: 'Préparez tout avant de mettre la sauteuse sur le feu : la cuisson est très rapide.' },
      { title: 'Mariner les crevettes', seconds: 51, stepIndex: 0 },
      { title: 'Préparer les légumes', seconds: 60, stepIndex: 1 },
      { title: 'Saisir les crevettes', seconds: 70, stepIndex: 2 },
      { title: 'Ajouter les légumes et le poivre vert', seconds: 81, stepIndex: 3 },
      { title: 'Servir bien chaud', seconds: 87, note: 'Retirez du feu dès la fin de la cuisson et servez sans attendre.' }
    ]
  }
];

export function videoWorkshopHref(atelier: VideoWorkshop) {
  return `/recettes/${atelier.sourceRecipeSlug}/#atelier-video`;
}

export function videoWorkshopWatchUrl(atelier: VideoWorkshop) {
  return `https://www.youtube.com/watch?v=${atelier.youtubeId}`;
}

export function videoWorkshopEmbedUrl(atelier: VideoWorkshop) {
  return `https://www.youtube-nocookie.com/embed/${atelier.youtubeId}`;
}
