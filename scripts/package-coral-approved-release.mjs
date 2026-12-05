/** Historical #248 Studio intent validation, limited to a private, non-deployable preview.
 * Permission and scope are asserted here for reproducible inspection only; do not
 * interpret client-provided approval fields as authenticated publish authority.
 * The retired model is accepted only as provenance for archived existing audio.
 */
import {createHash} from 'node:crypto';

const sha=value=>createHash('sha256').update(value).digest('hex');
const IDS=Object.freeze(['intro','installer','preparer','assembler','maitriser','rectifier','terminer']);
const SHA=/^[a-f0-9]{64}$/;
const SLUG=/^[a-z0-9][a-z0-9-]{2,99}$/;
const RID=/^[a-f0-9]{48}$/;
const CREATION=/^c-[a-f0-9]{24}$/;
const fail=code=>{throw Error('CORAL_SCOPED_RELEASE_'+code);};
function isObject(value){return value!==null&&typeof value==='object'&&!Array.isArray(value);}
export function validateCoralStudioReleaseIntent(value){
  if(!isObject(value)||value.contract!=='cdc-coral-studio-release-intent-v1'||
    !CREATION.test(value.creation_id??'')||
    !Number.isInteger(value.creation_version)||value.creation_version<1||value.creation_version>9999||
    !RID.test(value.request_id??'')||
    !SHA.test(value.binding_sha256??'')||!SHA.test(value.recipe_sha256??'')||
    !SLUG.test(value.recipe_slug??'')||!SLUG.test(value.candidate_public_slug??'')||
    value.recipe_slug==='amok-trey'||value.candidate_public_slug==='amok-trey'||
    value.simulated===true||
    value.candidate_workshop_slug!=='atelier-pratique-'+value.candidate_public_slug||
    value.candidate_audio_path!=='audio/workshops/'+value.candidate_workshop_slug+
      '/atelier-coral-'+String(value.mp3_sha256??'').slice(0,12)+'.mp3'||
    !SHA.test(value.mp3_sha256??'')||
    value.voice!=='coral'||value.model!=='gpt-4o-mini-tts'||value.speed_milli!==930||
    !Number.isInteger(value.mp3_bytes)||value.mp3_bytes<1024||value.mp3_bytes>32000000||
    !Number.isFinite(value.mp3_duration_seconds)||value.mp3_duration_seconds<=0||
    value.mp3_duration_seconds>14400||
    value.human_publication_consent!==true||
    value.publication_ready!==false||value.deployment_triggered!==false||
    !Array.isArray(value.chapters)||value.chapters.length!==7)
    fail('INTENT');
  let end=0;
  for(let i=0;i<7;i++){
    const chapter=value.chapters[i];
    if(!isObject(chapter)||chapter.id!==IDS[i]||!SHA.test(chapter.text_sha256??'')||
      Object.hasOwn(chapter,'text')||
      !Number.isFinite(chapter.startSec)||!Number.isFinite(chapter.endSec)||
      Math.abs(chapter.startSec-end)>0.02||chapter.endSec<=chapter.startSec)
      fail('CHAPTER');
    end=chapter.endSec;
  }
  if(Math.abs(end-value.mp3_duration_seconds)>0.2)fail('DURATION');
  return value;
}

export const CORAL_BUILD_PACKET_MAX=1500000;
export function coralPrivateVisualPath(id,sha256){
  if(!/^c-[a-f0-9]{24}$/.test(id??'')||!SHA.test(sha256??''))fail('PRIVATE_VISUAL_ID');
  return 'images/cuisine/coral-'+id+'-'+sha256+'.webp';
}
export function validateCoralPrivateVisual(packet){
  const profile=packet.profile;
  if(profile?.privateVisualVersion===undefined){
    if(Object.hasOwn(packet,'visual'))fail('PRIVATE_VISUAL_UNEXPECTED');
    return null;
  }
  const version=profile.privateVisualVersion, encoded=packet.visual, hash=profile.visualSha256;
  const path=coralPrivateVisualPath(packet.intent?.creation_id,hash);
  if(!Number.isInteger(version)||version<1||version>9999||
     profile.media?.finishedPreparationImage!=='/'+path||
     typeof encoded!=='string'||encoded.length>1398104)fail('PRIVATE_VISUAL_CONTRACT');
  const bytes=Buffer.from(encoded,'base64');
  if(bytes.length>1048576||bytes.length<12||bytes.toString('base64')!==encoded||
     bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||
     bytes.readUInt32LE(4)+8!==bytes.length||sha(bytes)!==hash)fail('PRIVATE_VISUAL_SHA');
  return {path,bytes,hash};
}
