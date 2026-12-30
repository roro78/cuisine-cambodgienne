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
    thumbnailAlt: 'Miniature de l’épisode 1 des Minutes Gourmandes du Cambodge : crevettes au poivre vert de Kampot'
  }
];

export function videoWorkshopHref(atelier: VideoWorkshop) {
  return `/recettes/${atelier.sourceRecipeSlug}/`;
}

export function videoWorkshopWatchUrl(atelier: VideoWorkshop) {
  return `https://www.youtube.com/watch?v=${atelier.youtubeId}`;
}

export function videoWorkshopEmbedUrl(atelier: VideoWorkshop) {
  return `https://www.youtube-nocookie.com/embed/${atelier.youtubeId}`;
}
