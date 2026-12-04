/**
 * Optional PRESENTATION choices for the shared Astro cooking-workshop page.
 * Every new validated guide inherits the defaults automatically; an unusual
 * serving unit or historical canonical route can be expressed as data here.
 * Never change the approved culinary/audio blueprint just to alter its layout.
 */
export type WorkshopPortionKind = 'assiette'|'bol'|'pot';
interface Presentation {
  publicSlug?: string;
  portionKind?: WorkshopPortionKind;
  heroCaption?: string;
  heroServingsLabel?: string;
  promise?: string;
  finishTitle?: string;
  finishText?: string;
  finishLink?: string;
  finishLabel?: string;
}
const presentation: Record<string,Presentation> = {
  'kroeung-jaune':{
    publicSlug:'kroeung-jaune',
    portionKind:'pot',
    heroCaption:'Visuel éditorial du kroeung jaune préparé au mortier.',
    heroServingsLabel:'petit pot',
    promise:'Vous préparerez les aromates, apprendrez pourquoi les fibres se coupent finement et découvrirez comment leur texture évolue au mortier. À la fin, vous saurez reconnaître une pâte liée, fine et très parfumée.',
    finishTitle:'Un petit pot de kroeung utilisable en cuisine.',
    finishText:'La pâte se tient et ne comporte presque plus de longues fibres. Transférez-la dans un contenant propre et utilisez-la pour parfumer une préparation cuite. Le kroeung n’est pas un plat à déguster seul.',
    finishLink:'/recettes/amok-trey/',
    finishLabel:'Utiliser le kroeung dans un Amok Trey'
  },
  'samlor-machu':{portionKind:'bol'},
  'kuy-teav':{portionKind:'bol'},
  'amok-trey':{
    // The internal blueprint slug is atelier-pratique-amok-trey, but the
    // public URL follows the same short canonical form as Kroeung.
    publicSlug:'amok-trey',
    heroCaption:'Amok Trey au poisson et au lait de coco, cuit doucement à la vapeur.',
    finishLink:'/recettes/amok-trey/',
    finishLabel:'Retrouver la recette Amok Trey'
  },
  'num-banh-chok':{portionKind:'bol'}
};
type WorkshopPresentationGuide = {
  sourceRecipeSlug:string;
  slug:string;
  audio?:{status?:string;asset?:{audioUrl?:string;sha256?:string}};
  releaseAuthorization?:{scope?:string};
};
/** New Studio-derived workshops have their own route, not the legacy short alias. */
export function hasScopedStudioWorkshopAudio(guide:WorkshopPresentationGuide): boolean {
  const sha=guide.audio?.asset?.sha256;
  return guide.slug!=='amok-trey'&&guide.sourceRecipeSlug!=='amok-trey'
    && /^[a-z0-9][a-z0-9-]{2,99}$/.test(guide.slug)
    && typeof sha==='string'&&/^[a-f0-9]{64}$/.test(sha)
    && guide.releaseAuthorization?.scope==='studio-coral-atelier-pratique-'+guide.slug
    && guide.audio?.asset?.audioUrl==='/audio/workshops/atelier-pratique-'+guide.slug+
      '/atelier-coral-'+sha.slice(0,12)+'.mp3';
}
export function getWorkshopPresentation(guide:WorkshopPresentationGuide) {
  const options=presentation[guide.sourceRecipeSlug] ?? {};
  const portionKind=options.portionKind ?? 'assiette';
  const singular=portionKind==='pot'?'petit pot':portionKind==='bol'?'bol':'assiette';
  return {
    publicSlug:hasScopedStudioWorkshopAudio(guide)?guide.slug:options.publicSlug ?? guide.slug,
    portionKind,
    singular,
    heroCaption:options.heroCaption ?? 'Visuel éditorial de la préparation.',
    promise:options.promise,
    finishTitle:options.finishTitle,
    finishText:options.finishText,
    finishLink:options.finishLink,
    finishLabel:options.finishLabel
  };
}
