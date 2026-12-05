<?php
declare(strict_types=1);
/**
 * Real Coral voice: existing OVH Studio -> authenticated HTTPS job gateway.
 * No secrets in the client, no direct PHP/OpenAI call and no repeated submit.
 */
if(isset($_SERVER['SCRIPT_FILENAME'])&&realpath((string)$_SERVER['SCRIPT_FILENAME'])===__FILE__){
  http_response_code(404);exit;
}
function cmsCoralRealSpeechSettings(array $cfg,string $private): ?array {
  // Fixtures may only use the built-in server locally; no HTTP gateway is used.
  $test=$cfg['editorial_real_speech_fixture']??null;
  if(PHP_SAPI==='cli-server'&&getenv('CORAL_REAL_SPEECH_LOCAL_FIXTURE')==='1'
    &&in_array($_SERVER['REMOTE_ADDR']??null,['127.0.0.1','::1'],true)&&is_callable($test))
    return ['fixture'=>$test];
  $s=$cfg['editorial_real_speech']??null;
  if(!is_array($s)||($s['enabled']??false)!==true)return null;
  if(($s['qualified']??false)!==true||($s['budget_verified']??false)!==true
    ||($s['base']??null)!=='https://n8n.orvekio.com/editorial-ai/v1/jobs')
    throw new RuntimeException('REAL_TTS_DISABLED');
  $file=$s['token_file']??null;
  if(!is_string($file)||is_link($file)||!is_file($file)||realpath(dirname($file))!==realpath($private)
    ||(PHP_OS_FAMILY!=='Windows'&&((fileperms($file)&0077)!==0||fileowner($file)!==fileowner($private))))
    throw new RuntimeException('REAL_TTS_TOKEN');
  $raw=file_get_contents($file);
  if(!is_string($raw)||strlen($raw)<32||strlen($raw)>513)throw new RuntimeException('REAL_TTS_TOKEN');
  $token=rtrim($raw,"\r\n");
  if(!preg_match('/^[\x21-\x7e]{32,512}$/D',$token))throw new RuntimeException('REAL_TTS_TOKEN');
  return ['base'=>$s['base'],'token'=>$token,
    'dispatch_authorized'=>($s['consolidated_release_authorized']??false)===true];
}
function cmsCoralRealSpeechDispatchAllowed(array $settings): bool {
  // After retirement, existing private audio may remain readable, but Speech
  // is never used for new/resumed synthesis. Realtime needs a separate contract.
  return isset($settings['fixture'])||(($settings['dispatch_authorized']??false)===true
    &&time()<strtotime('2027-01-06T00:00:00Z'));
}
function cmsCoralRealSpeechTransport(array $settings,string $job,string $verb,?array $request=null): array|string {
  if(!preg_match('/^[a-f0-9]{48}$/D',$job)
    ||!in_array($verb,['submit','poll','audio','preview','resume','release','build-inputs'],true)
    ||(in_array($verb,['submit','resume'],true)&&!cmsCoralRealSpeechDispatchAllowed($settings)))
    throw new RuntimeException('REAL_TTS_GATEWAY');
  if(isset($settings['fixture']))return $settings['fixture']($job,$verb,$request);
  if(($settings['base']??null)!=='https://n8n.orvekio.com/editorial-ai/v1/jobs'
    ||!function_exists('curl_init'))throw new RuntimeException('REAL_TTS_GATEWAY');
  $body=$request===null?null:json_encode($request,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
  if(in_array($verb,['submit','release','build-inputs'],true)!==($body!==null)||($body!==null&&strlen($body)>($verb==='build-inputs'?1500000:90000)))
    throw new RuntimeException('REAL_TTS_REQUEST');
  $url=$settings['base'].'/'.$job.(in_array($verb,['audio','preview','resume','release','build-inputs'],true)?'/'.$verb:'');
  $curl=curl_init($url);if($curl===false)throw new RuntimeException('REAL_TTS_GATEWAY');
  $raw='';$max=in_array($verb,['audio','preview'],true)?32000000:150000;
  try {
    curl_setopt_array($curl,[
      CURLOPT_CUSTOMREQUEST=>$verb==='submit'?'PUT':(in_array($verb,['resume','release','build-inputs'],true)?'POST':'GET'),
      CURLOPT_FOLLOWLOCATION=>false,CURLOPT_SSL_VERIFYPEER=>true,
      CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_CONNECTTIMEOUT=>4,
      CURLOPT_TIMEOUT=>$verb==='audio'?40:12,
      CURLOPT_HTTPHEADER=>[
        'Authorization: Bearer '.$settings['token'],
        'Accept: '.($verb==='audio'?'audio/mpeg':($verb==='preview'?'audio/wav':'application/json')),
        'Content-Type: application/json','Cache-Control: no-store'
      ],
      CURLOPT_WRITEFUNCTION=>static function($c,string $bytes)use(&$raw,$max):int{
        if(strlen($raw)+strlen($bytes)>$max)return 0;
        $raw.=$bytes;return strlen($bytes);
      }
    ]);
    if($body!==null)curl_setopt($curl,CURLOPT_POSTFIELDS,$body);
    if(defined('CURLOPT_PROTOCOLS_STR'))curl_setopt($curl,constant('CURLOPT_PROTOCOLS_STR'),'https');
    elseif(defined('CURLOPT_PROTOCOLS'))curl_setopt($curl,CURLOPT_PROTOCOLS,CURLPROTO_HTTPS);
    $ok=curl_exec($curl);$code=(int)curl_getinfo($curl,CURLINFO_RESPONSE_CODE);
    $mime=(string)curl_getinfo($curl,CURLINFO_CONTENT_TYPE);
    if($ok!==true||!in_array($code,in_array($verb,['submit','resume','release','build-inputs'],true)?[200,202]:[200],true))
      throw new RuntimeException('REAL_TTS_GATEWAY_UNCERTAIN');
    if($verb==='audio'||$verb==='preview'){
      $mimeExpected=$verb==='preview'?'~^audio/(wav|x-wav)(?:;|$)~i':'~^audio/(mpeg|mp3)(?:;|$)~i';
      if(strlen($raw)<48||!preg_match($mimeExpected,$mime))
        throw new RuntimeException('REAL_TTS_MP3');
      return $raw;
    }
    if(strlen($raw)>120000||!str_starts_with(strtolower($mime),'application/json'))
      throw new RuntimeException('REAL_TTS_RESPONSE');
    $state=json_decode($raw,true,24,JSON_THROW_ON_ERROR);
    if(!is_array($state)||($state['id']??null)!==$job
      ||!in_array($state['status']??null,['queued','running','awaiting_preview_approval','interrupted','uncertain','failed','succeeded'],true))
      throw new RuntimeException('REAL_TTS_RESPONSE');
    return $state;
  }finally{curl_close($curl);}
}
function cmsCoralRealSpeechRequestStored(string $private,string $id,string $job): array {
  if(!preg_match('/^c-[a-f0-9]{24}$/D',$id)||!preg_match('/^[a-f0-9]{48}$/D',$job))
    throw new RuntimeException('REAL_TTS_JOB');
  $r=cmsCoralTtsRead(cmsCreationDir($private).'/real-tts-request-'.$job.'.json');
  if(($r['request_id']??null)!==$job||($r['creation_id']??null)!==$id)
    throw new RuntimeException('REAL_TTS_JOB');
  return $r;
}
function cmsCoralRealSpeechStart(
  string $private,array $record,array $settings,
  array $catalog,array $canonical,array $guided
): string {
  if(!cmsCoralRealSpeechDispatchAllowed($settings))throw new RuntimeException('REAL_TTS_RETIRED');
  $r=cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided);
  $job=$r['request_id'];$id=$r['creation_id'];
  $previous=false;
  cmsCoralTtsLocked($private,$id,static function($dir,$saved)use($private,$r,$job,$catalog,$canonical,$guided,&$previous):void{
    if(cmsCoralRealSpeechApprovedRequest($private,$saved,$catalog,$canonical,$guided)!==$r)
      throw new RuntimeException('REAL_TTS_STALE');
    $file=$dir.'/real-tts-request-'.$job.'.json';
    if(file_exists($file)){
      if(cmsCoralTtsRead($file)!==$r)throw new RuntimeException('REAL_TTS_CONFLICT');
      $previous=true;return;
    }
    cmsCoralTtsWrite($file,$r); // Irreversible intent BEFORE network.
  });
  if($previous)return $job; // Do not resend after an unknown paid request.
  try {
    $ack=cmsCoralRealSpeechTransport($settings,$job,'submit',$r);
    if(!is_array($ack)||$ack['id']!==$job)throw new RuntimeException('REAL_TTS_ACK');
  }catch(Throwable $e){
    // The same job ID remains for safe GET polling; no automatic PUT retry.
  }
  return $job;
}
function cmsCoralRealSpeechObserve(
 string $private,string $id,string $job,array $settings,
 array $catalog,array $canonical,array $guided
): array {
  $r=cmsCoralRealSpeechRequestStored($private,$id,$job);
  $record=cmsCreationRead(cmsCreationDir($private),$id);
  if(!is_array($record)||cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided)!==$r)
    throw new RuntimeException('REAL_TTS_AUTHORITY');
  $state=cmsCoralRealSpeechTransport($settings,$job,'poll');
  if(!is_array($state)||($state['id']??null)!==$job
    ||!in_array($state['status']??null,['queued','running','awaiting_preview_approval','interrupted','uncertain','failed','succeeded'],true))
    throw new RuntimeException('REAL_TTS_STATE');
  if($state['status']==='succeeded'){
    $m=json_decode($state['result']??'',true,32,JSON_THROW_ON_ERROR);
    if(!is_array($m)||($m['contract']??null)!=='cdc-coral-real-speech-result-v1'
      ||($m['request_id']??null)!==$job||($m['binding_sha256']??null)!==$r['binding_sha256']
      ||($m['voice']??null)!=='coral'||($m['model']??null)!=='gpt-4o-mini-tts'
      ||($m['speed']??null)!==0.93||($m['simulated']??true)!==false
      ||($m['format']??null)!=='mp3'||!preg_match('/^[a-f0-9]{64}$/D',$m['sha256']??'')
      ||!is_int($m['bytes']??null)||$m['bytes']<1024||$m['bytes']>32000000
      ||!is_array($m['chapters']??null)||count($m['chapters'])!==7
      ||!is_numeric($m['duration']??null)||$m['duration']<=0)
      throw new RuntimeException('REAL_TTS_RESULT');
    // Do not accept a complete MP3 without seven strictly ordered chapter
    // boundaries matching the approved Studio scripts.
    $lastEnd=0.0;
    foreach(cmsAtelierScriptIds() as $i=>$chapterId){
      $chapter=$m['chapters'][$i]??null;
      if(!is_array($chapter)||($chapter['id']??null)!==$chapterId
        ||!is_numeric($chapter['start']??null)||!is_numeric($chapter['end']??null)
        ||abs((float)$chapter['start']-$lastEnd)>0.02
        ||(float)$chapter['end']<=(float)$chapter['start'])
        throw new RuntimeException('REAL_TTS_CHAPTER_ORDER');
      $lastEnd=(float)$chapter['end'];
    }
    if(abs((float)$m['duration']-$lastEnd)>0.2)
      throw new RuntimeException('REAL_TTS_DURATION');
    $state['manifest']=$m;
  }
  return $state;
}
function cmsCoralRealSpeechAudio(
 string $private,string $id,string $job,array $settings,
 array $catalog,array $canonical,array $guided
): string {
  $state=cmsCoralRealSpeechObserve($private,$id,$job,$settings,$catalog,$canonical,$guided);
  if($state['status']!=='succeeded')throw new RuntimeException('REAL_TTS_NOT_READY');
  return cmsCoralRealSpeechVerifiedAudio($settings,$job,$state['manifest']);
}
function cmsCoralRealSpeechVerifiedAudio(array $settings,string $job,array $manifest): string {
  $bytes=cmsCoralRealSpeechTransport($settings,$job,'audio');
  if(!is_string($bytes)||strlen($bytes)!==$manifest['bytes']
    ||!hash_equals($manifest['sha256'],hash('sha256',$bytes)))
    throw new RuntimeException('REAL_TTS_SHA');
  return $bytes;
}

function cmsCoralRealSpeechPreview(
 string $private,string $id,string $job,array $settings,
 array $catalog,array $canonical,array $guided
): string {
  $state=cmsCoralRealSpeechObserve($private,$id,$job,$settings,$catalog,$canonical,$guided);
  if(!in_array($state['status'],['awaiting_preview_approval','interrupted','succeeded'],true))
    throw new RuntimeException('REAL_TTS_PREVIEW_NOT_READY');
  $bytes=cmsCoralRealSpeechTransport($settings,$job,'preview');
  $sha=$state['preview']['sha256']??'';
  if(!is_string($bytes)||strlen($bytes)<48||!is_string($sha)
    ||!hash_equals($sha,hash('sha256',$bytes))
    ||substr($bytes,0,4)!=='RIFF'||substr($bytes,8,4)!=='WAVE')
    throw new RuntimeException('REAL_TTS_PREVIEW_WAV');
  return $bytes;
}
/** Human preview approval is a separate, one-shot Studio action. */
function cmsCoralRealSpeechApprovePreview(
 string $private,array $record,string $job,string $previewSha,array $settings,
 array $catalog,array $canonical,array $guided
): void {
  if(!cmsCoralRealSpeechDispatchAllowed($settings))throw new RuntimeException('REAL_TTS_RETIRED');
  $r=cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided);
  if(!hash_equals($r['request_id'],$job)||!preg_match('/^[a-f0-9]{64}$/D',$previewSha))
    throw new RuntimeException('REAL_TTS_JOB');
  $s=cmsCoralRealSpeechObserve($private,$record['id'],$job,$settings,$catalog,$canonical,$guided);
  if(($s['status']??'')!=='awaiting_preview_approval'||!hash_equals($previewSha,(string)($s['preview']['sha256']??'')))
    throw new RuntimeException('REAL_TTS_PREVIEW_NOT_READY');
  if(!hash_equals($previewSha,hash('sha256',cmsCoralRealSpeechPreview($private,$record['id'],$job,$settings,$catalog,$canonical,$guided))))
    throw new RuntimeException('REAL_TTS_PREVIEW_NOT_READY');
  $previous=false;
  cmsCoralTtsLocked($private,$record['id'],static function($dir,$saved)use($private,$r,$job,$previewSha,$catalog,$canonical,$guided,&$previous):void{
    if(cmsCoralRealSpeechApprovedRequest($private,$saved,$catalog,$canonical,$guided)!==$r)
      throw new RuntimeException('REAL_TTS_STALE');
    $file=$dir.'/real-tts-preview-approval-'.$job.'.json';
    if(file_exists($file)){$previous=true;return;}
    cmsCoralTtsWrite($file,['request_id'=>$job,'creation_version'=>$saved['version'],'preview_sha256'=>$previewSha,'approved_at'=>gmdate('c')]);
  });
  if($previous)return; // Unknown POST outcome: never issue a duplicate resume.
  cmsCoralRealSpeechTransport($settings,$job,'resume');
}

/** The real Coral listening journal is distinct from simulated-tone approvals.
 * It binds a human decision to the current creation version AND final MP3 SHA.
 * A new version, different MP3 or later revocation invalidates the approval.
 */
function cmsCoralRealSpeechListeningApproved(
 string $private,array $record,array $manifest,array $catalog,array $canonical,array $guided
): bool {
  // A previous listening visa is never enough: the private Studio must still
  // authorize precisely the same current seven-text request and human rights.
  try {
    $request=cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided);
    if(!is_string($manifest['request_id']??null)
      ||!hash_equals($request['request_id'],$manifest['request_id']))return false;
  }catch(Throwable $e){return false;}
  $journal=cmsCoralTtsJournal(cmsCreationDir($private),$record['id'],'real-listening');
  $last=$journal['events']?end($journal['events']):null;
  $binding=cmsCoralTtsBinding($record,$catalog,$canonical,$guided);
  return is_array($last)&&($last['action']??null)==='approve'
    &&($last['creation_version']??null)===$record['version']
    &&hash_equals($binding['binding_sha256'],(string)($last['binding_sha256']??''))
    &&hash_equals((string)$manifest['sha256'],(string)($last['artifact_sha256']??''));
}

/** Explicit authenticated full-MP3 listening/revocation; never publishes. */
function cmsCoralRealSpeechListeningAction(
 string $private,array $record,string $job,string $audioSha,string $action,array $checks,string $note,
 bool $confirmed,bool $authenticated,array $settings,
 array $catalog,array $canonical,array $guided
): void {
  if(!$authenticated||!$confirmed||!in_array($action,['approve','revoke'],true))
    throw new RuntimeException('REAL_TTS_LISTENING_CONFIRM');
  $r=cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided);
  if(!hash_equals($r['request_id'],$job))throw new RuntimeException('REAL_TTS_LISTENING_JOB');
  $state=cmsCoralRealSpeechObserve($private,$record['id'],$job,$settings,$catalog,$canonical,$guided);
  if(($state['status']??null)!=='succeeded'||!is_array($state['manifest']??null))
    throw new RuntimeException('REAL_TTS_LISTENING_NOT_READY');
  // Do not approve a manifest alone: read and SHA-verify the entire private MP3.
  if(!hash_equals($state['manifest']['sha256'],$audioSha))throw new RuntimeException('REAL_TTS_AUDIO_STALE');
  cmsCoralRealSpeechVerifiedAudio($settings,$job,$state['manifest']);
  cmsCoralTtsDecision($private,$record['id'],$record['version'],'real-listening',$action,
    $checks,$note,$confirmed,$authenticated,$catalog,$canonical,$guided,
    $state['manifest']['sha256'],
    static fn(array $saved)=>cmsCoralRealSpeechApprovedRequest($private,$saved,$catalog,$canonical,$guided)===$r);
}

/**
 * Separate release intent. This is NOT an OVH deployment command: no remote
 * backup channel is proven, and this private creation has not yet been
 * projected into a reviewed native Astro blueprint.
 * Consent stays revocable, bound to the latest Studio authority and MP3 SHA.
 */
function cmsCoralRealSpeechPublicationApproved(
 string $private,array $record,array $manifest,array $catalog,array $canonical,array $guided
): bool {
  if(!cmsCoralRealSpeechListeningApproved($private,$record,$manifest,$catalog,$canonical,$guided)
     ||!function_exists('cmsCoralAstroReviewCurrent')
     ||!is_array(cmsCoralAstroReviewCurrent(
         $private,$record,$manifest,$catalog,$canonical,$guided)))
    return false;
  $dir=cmsCreationDir($private);
  $listening=cmsCoralTtsJournal($dir,$record['id'],'real-listening');
  // Audio revocation/re-approval invalidates ALL older publication approvals.
  $consentSha=hash('sha256',(string)$manifest['sha256'].'|'.$listening['last_hash']);
  $events=cmsCoralTtsJournal($dir,$record['id'],'real-publication')['events'];
  $last=$events?end($events):null;
  $binding=cmsCoralTtsBinding($record,$catalog,$canonical,$guided);
  return is_array($last)&&($last['action']??null)==='approve'
    &&($last['creation_version']??null)===$record['version']
    &&hash_equals($binding['binding_sha256'],(string)($last['binding_sha256']??''))
    &&hash_equals($consentSha,(string)($last['artifact_sha256']??''));
}

/** Independent, authenticated and revocable human publication intent. */
function cmsCoralRealSpeechPublicationAction(
 string $private,array $record,string $job,string $action,array $checks,string $note,
 bool $confirmed,bool $authenticated,array $settings,
 array $catalog,array $canonical,array $guided
): void {
  if(!$authenticated||!$confirmed||!in_array($action,['approve','revoke'],true))
    throw new RuntimeException('CORAL_RELEASE_CONFIRM');
  $request=cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided);
  if(!hash_equals($request['request_id'],$job))throw new RuntimeException('CORAL_RELEASE_JOB');
  $state=cmsCoralRealSpeechObserve($private,$record['id'],$job,$settings,$catalog,$canonical,$guided);
  if(($state['status']??null)!=='succeeded'||!is_array($state['manifest']??null))
    throw new RuntimeException('CORAL_RELEASE_AUDIO_NOT_READY');
  if($action==='approve'&&!cmsCoralRealSpeechListeningApproved(
    $private,$record,$state['manifest'],$catalog,$canonical,$guided))
    throw new RuntimeException('CORAL_RELEASE_LISTENING_REQUIRED');
  if($action==='approve'&&(!function_exists('cmsCoralAstroReviewCurrent')
     ||!is_array(cmsCoralAstroReviewCurrent(
       $private,$record,$state['manifest'],$catalog,$canonical,$guided))))
    throw new RuntimeException('CORAL_RELEASE_NATIVE_REVIEW_REQUIRED');
  // Check the actual immutable audio, not just the gateway status/manifest.
  cmsCoralRealSpeechAudio($private,$record['id'],$job,$settings,$catalog,$canonical,$guided);
  $listenJournal=cmsCoralTtsJournal(cmsCreationDir($private),$record['id'],'real-listening');
  $consentSha=hash('sha256',$state['manifest']['sha256'].'|'.$listenJournal['last_hash']);
  cmsCoralTtsDecision($private,$record['id'],$record['version'],'real-publication',
    $action,$checks,$note,$confirmed,$authenticated,
    $catalog,$canonical,$guided,$consentSha);
}

/**
 * No-text, no-secret machine envelope for a future scoped Astro publisher.
 * This only describes an approved source, never sets publication_ready=true.
 * An executor MUST separately prove the Astro blueprint, production backup,
 * target mapping, live SHA preconditions, rollback and current Studio consent.
 */
/** Pure projection: never include private text, a bearer or publication authority. */
function cmsCoralRealSpeechReleaseEnvelope(array $r,array $m,mixed $ref,array $record): array {
  $job=$r['request_id'];
  if(!is_array($ref)||!is_string($ref['recipeSlug']??null)
    ||!preg_match('/^[a-z0-9-]{3,100}$/D',$ref['recipeSlug']))
    throw new RuntimeException('CORAL_RELEASE_RECIPE');
  $publicSlug=$record['slug']??null;
  if(!is_string($publicSlug)||!preg_match('/^[a-z0-9][a-z0-9-]{2,99}$/D',$publicSlug)
    ||cmsCreationSlug((string)($record['title']??''))!==$publicSlug)
    throw new RuntimeException('CORAL_RELEASE_SLUG');
  $workshopSlug='atelier-pratique-'.$publicSlug;
  $audioPath='audio/workshops/'.$workshopSlug.'/atelier-coral-'.substr($m['sha256'],0,12).'.mp3';
  $chapters=[];
  foreach($r['chapters'] as $i=>$chapter){
    if(($m['chapters'][$i]['id']??null)!==$chapter['id'])
      throw new RuntimeException('CORAL_RELEASE_CHAPTER');
    $chapters[]=['id'=>$chapter['id'],'text_sha256'=>$chapter['sha256'],
      'startSec'=>$m['chapters'][$i]['start'],'endSec'=>$m['chapters'][$i]['end']];
  }
  // No private narration text and no bearer token in this export.
  return ['contract'=>'cdc-coral-studio-release-intent-v1',
    'creation_id'=>$r['creation_id'],'creation_version'=>$r['creation_version'],
    'request_id'=>$job,'binding_sha256'=>$r['binding_sha256'],
    'recipe_sha256'=>$r['recipe_sha256'],'recipe_slug'=>$ref['recipeSlug'],
    'candidate_public_slug'=>$publicSlug,
    'candidate_workshop_slug'=>$workshopSlug,
    'candidate_audio_path'=>$audioPath,
    'voice'=>'coral','model'=>'gpt-4o-mini-tts','speed_milli'=>930,
    'mp3_sha256'=>$m['sha256'],'mp3_bytes'=>$m['bytes'],
    'mp3_duration_seconds'=>$m['duration'],
    'chapters'=>$chapters,
    'human_publication_consent'=>true,
    'publication_ready'=>false,'deployment_triggered'=>false,
    'pending'=>['native_astro_blueprint','approved_media_rights',
      'targeted_public_bundle','live_backup_and_rollback','authenticated_deploy_channel']];
}

function cmsCoralRealSpeechReleaseIntent(
 string $private,array $record,string $job,array $settings,
 array $catalog,array $canonical,array $guided
): array {
  $r=cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided);
  if(!hash_equals($r['request_id'],$job))throw new RuntimeException('CORAL_RELEASE_JOB');
  $state=cmsCoralRealSpeechObserve($private,$record['id'],$job,$settings,$catalog,$canonical,$guided);
  $m=$state['manifest']??null;
  if(($state['status']??null)!=='succeeded'||!is_array($m)
    ||!cmsCoralRealSpeechPublicationApproved($private,$record,$m,$catalog,$canonical,$guided))
    throw new RuntimeException('CORAL_RELEASE_NOT_AUTHORIZED');
  $ref=cmsAtelierReferenceClean($record['atelier_reference']??null,$catalog);
  return cmsCoralRealSpeechReleaseEnvelope($r,$m,$ref,$record);
}

/** Exact PRIVATE workshop and human Astro review for the existing Coral worker.
 * Never writes to public Git, static assets or a browser URL.
 * The worker merely stores immutable inputs for a separately verified build.
 */
function cmsCoralRealSpeechBuildInputs(
 string $private,array $record,string $job,array $intent,array $settings,
 array $catalog,array $canonical,array $guided
): array {
  $fresh=cmsCreationRead(cmsCreationDir($private),$record['id']);
  if(!is_array($fresh)||$fresh!==$record)
    throw new RuntimeException('CORAL_BUILD_SOURCE_STALE');
  $state=cmsCoralRealSpeechObserve(
    $private,$record['id'],$job,$settings,$catalog,$canonical,$guided);
  if(($state['status']??null)!=='succeeded'||!is_array($state['manifest']??null))
    throw new RuntimeException('CORAL_BUILD_AUDIO_NOT_READY');
  $profile=cmsCoralAstroReviewCurrent(
    $private,$record,$state['manifest'],$catalog,$canonical,$guided);
  if(!is_array($profile)
    ||!cmsCoralRealSpeechPublicationApproved(
      $private,$record,$state['manifest'],$catalog,$canonical,$guided))
    throw new RuntimeException('CORAL_BUILD_REVIEW_STALE');
  $source=array_intersect_key($record,array_flip([
    'id','version','kind','slug','title','fields',
    'atelier_reference','atelier_phase_details','atelier_scripts'
  ]));
  if(count($source)!==9||!is_array($source['atelier_scripts']['chapters']??null)
    ||count($source['atelier_scripts']['chapters'])!==7)
    throw new RuntimeException('CORAL_BUILD_SOURCE_INCOMPLETE');
  $packet=['contract'=>'cdc-coral-studio-private-build-inputs-v1',
    'intent'=>$intent,'profile'=>$profile,'source'=>$source];
  if(isset($profile['privateVisualVersion'])){
    $asset=cmsCoralAstroSelectedVisual($private,$record);
    if($asset===null||$asset['version']!==$profile['privateVisualVersion']
        ||$asset['url']!==$profile['media']['finishedPreparationImage']
        ||$asset['sha']!==$profile['visualSha256'])
      throw new RuntimeException('CORAL_BUILD_REVIEW_STALE');
    $packet['visual']=base64_encode($asset['bytes']);
  }
  return $packet;
}

/** The Studio submits a consented, no-text release intent to its EXISTING
 * private HTTPS worker. The worker stores it but MUST NOT publish to OVH.
 * Replays of the same intent are idempotent, no speech is regenerated.
 */
function cmsCoralRealSpeechStageRelease(
 string $private,array $record,string $job,array $settings,
 array $catalog,array $canonical,array $guided
): array {
  $intent=cmsCoralRealSpeechReleaseIntent(
    $private,$record,$job,$settings,$catalog,$canonical,$guided);
  $state=cmsCoralRealSpeechTransport($settings,$job,'release',$intent);
  if(!is_array($state)||($state['release_staged']??false)!==true)
    throw new RuntimeException('CORAL_RELEASE_NOT_STAGED');
  // Transmit the exact private source only after the no-text intent is staged.
  // Same job, same token, no Speech rerun or automatic publication.
  $packet=cmsCoralRealSpeechBuildInputs(
    $private,$record,$job,$intent,$settings,$catalog,$canonical,$guided);
  $staged=cmsCoralRealSpeechTransport($settings,$job,'build-inputs',$packet);
  if(!is_array($staged)||($staged['build_inputs_staged']??false)!==true)
    throw new RuntimeException('CORAL_BUILD_INPUTS_NOT_STAGED');
  return $staged;
}

function cmsCoralRealSpeechProductionPanel(
 string $private,array $record,array $catalog,array $canonical,array $guided,
 string $csrf,array $settings,string $filtersUrl=''
): string {
 $id=$record['id'];$version=$record['version'];
 $url='?new=1&amp;cid='.cmsEsc($id).($filtersUrl!==''?'&amp;'.cmsEsc($filtersUrl):'');
 $request=cmsCoralRealSpeechApprovedRequest($private,$record,$catalog,$canonical,$guided);
 $job=$request['request_id'];$recorded=false;
 $path=cmsCreationDir($private).'/real-tts-request-'.$job.'.json';
 if(file_exists($path)) {
   $saved=cmsCoralRealSpeechRequestStored($private,$id,$job);
   if($saved!==$request)throw new RuntimeException('REAL_TTS_VERSION');
   $recorded=true;
 }
 $html='<section id="cms-real-speech-private" data-real-speech-production><h3>MP3 Coral de cet atelier</h3>';
 if(isset($settings['fixture']))$html.='<p>Simulation locale : cet audio n’est pas une voix Coral réelle.</p>';
 if(!$recorded && !cmsCoralRealSpeechDispatchAllowed($settings))return $html.'<p>Nouvelle synthèse indisponible pour cette configuration.</p></section>';
 if(!$recorded) {
   $html.='<form method="post" class="stack" action="'.$url.'#cms-real-tts">'
     .'<input type="hidden" name="csrf" value="'.cmsEsc($csrf).'">'
     .'<input type="hidden" name="creation_id" value="'.cmsEsc($id).'">'
     .'<input type="hidden" name="expected_version" value="'.(int)$version.'">'
     .'<label><input type="checkbox" name="tts_confirm" value="1" required> '
     .'Je confirme la demande de préécoute privée Coral (réservation interne de 0,75 USD, pas un plafond garanti par le fournisseur). Toute suite exige mon accord après écoute.</label>'
     .'<button type="submit" name="tts_action" value="generate_real">Préparer la préécoute Coral</button></form>';
 }else{
   $html.='<p>Génération enregistrée, identifiant '.cmsEsc(substr($job,0,12)).'…</p>';
   try{
     $s=cmsCoralRealSpeechObserve($private,$id,$job,$settings,$catalog,$canonical,$guided);
     $labels=['queued'=>'En attente','running'=>'Génération audio en cours',
       'awaiting_preview_approval'=>'Préécoute prête : écoute et accord nécessaires',
       'interrupted'=>'Interrompue : contrôle nécessaire','uncertain'=>'Résultat de dépense incertain : aucun renvoi automatique',
       'succeeded'=>'MP3 privé contrôlé, en attente de validation'];
     $html.='<p data-real-speech-status="'.cmsEsc($s['status']).'">'
       .cmsEsc($labels[$s['status']]??'Suivi indisponible').'</p>';
     $html.='<p>Chapitres terminés : '.(int)($s['completed_chapters']??0).' / 7</p>';
     if($s['status']==='awaiting_preview_approval'&&preg_match('/^[a-f0-9]{64}$/D',(string)($s['preview']['sha256']??''))){
       $preview='?new=1&amp;cid='.cmsEsc($id).'&amp;tts_real_preview='.cmsEsc($job);
       $html.='<p>Écoute privée du premier fragment de l’introduction :</p>'
         .'<audio controls preload="metadata" src="'.$preview.'"></audio>'
         .(cmsCoralRealSpeechDispatchAllowed($settings)?'<form method="post" class="stack" action="'.$url.'#cms-real-tts">'
         .'<input type="hidden" name="csrf" value="'.cmsEsc($csrf).'">'
         .'<input type="hidden" name="creation_id" value="'.cmsEsc($id).'">'
         .'<input type="hidden" name="expected_version" value="'.(int)$version.'">'
         .'<input type="hidden" name="tts_job" value="'.cmsEsc($job).'">'
         .'<input type="hidden" name="tts_sha" value="'.cmsEsc($s['preview']['sha256']).'">'
         .'<label><input type="checkbox" name="tts_confirm" value="1" required> '
         .'J’ai écouté et validé la préécoute Coral ; j’autorise la suite de la génération des sept chapitres.</label>'
         .'<button type="submit" name="tts_action" value="approve_real_preview">Valider la préécoute et poursuivre</button></form>':'<p>Reprise de la synthèse indisponible pour cette configuration.</p>');
     }
     if($s['status']==='succeeded'){
       $src='?new=1&amp;cid='.cmsEsc($id).'&amp;tts_real_audio='.cmsEsc($job);
       $html.='<audio controls preload="metadata" src="'.$src.'"></audio>'
         .'<p><a href="'.$src.'">Écouter ou enregistrer le MP3 généré</a></p>';
       $approved=cmsCoralRealSpeechListeningApproved(
         $private,$record,$s['manifest'],$catalog,$canonical,$guided);
       $html.='<p>'.($approved?'Écoute intégrale du MP3 exact approuvée.':'Écoute intégrale et ordre des sept chapitres à approuver.').'</p>'
         .'<form method="post" class="stack" action="'.$url.'#cms-real-tts">'
         .'<input type="hidden" name="csrf" value="'.cmsEsc($csrf).'">'
         .'<input type="hidden" name="creation_id" value="'.cmsEsc($id).'">'
         .'<input type="hidden" name="expected_version" value="'.(int)$version.'">'
         .'<input type="hidden" name="tts_job" value="'.cmsEsc($job).'">'
         .'<input type="hidden" name="tts_sha" value="'.cmsEsc($s['manifest']['sha256']).'">';
       if(!$approved){
         $html.='<label><input type="checkbox" name="tts_checks[full_listening]" value="1" required> J’ai écouté intégralement ce MP3.</label>'
           .'<label><input type="checkbox" name="tts_checks[chapter_order]" value="1" required> J’ai vérifié les sept chapitres dans l’ordre.</label>';
       }
       $html.='<label>Compte rendu de contrôle (20 caractères minimum)'
         .'<textarea name="tts_note" minlength="20" maxlength="900" required></textarea></label>'
         .'<label><input type="checkbox" name="tts_confirm" value="1" required> '
         .($approved?'Je confirme la révocation du visa d’écoute.':'Je valide précisément cet audio après écoute humaine.').'</label>'
         .'<button type="submit" name="tts_action" value="'
         .($approved?'revoke_real_audio':'approve_real_audio').'">'
         .($approved?'Révoquer l’approbation audio':'Approuver le MP3 écouté').'</button></form>'
         .'<p>Le visa audio n’est pas un ordre de publication.</p>';
       if($approved){
         $html.=cmsCoralAstroReviewPanel(
           $private,$record,$request,$s['manifest'],
           $catalog,$canonical,$guided,$csrf,$url);
         $nativeReview=cmsCoralAstroReviewCurrent(
           $private,$record,$s['manifest'],$catalog,$canonical,$guided);
         if($nativeReview===null){
           $html.='<p data-astro-review-gate="blocked">Terminez la validation '
             .'du visuel, de ses droits et des essais sur appareils avant de '
             .'demander la préparation de publication.</p>';
         }else{
         $releaseApproved=cmsCoralRealSpeechPublicationApproved(
           $private,$record,$s['manifest'],$catalog,$canonical,$guided);
         $html.='<h4>Autorisation de publication distincte</h4>'
           .'<p>'.($releaseApproved
             ?'Accord éditorial enregistré ; publication technique non déclenchée.'
             :'Une autorisation séparée est requise avant de préparer une livraison publique.').'</p>'
           .'<form method="post" class="stack" action="'.$url.'#cms-real-tts">'
           .'<input type="hidden" name="csrf" value="'.cmsEsc($csrf).'">'
           .'<input type="hidden" name="creation_id" value="'.cmsEsc($id).'">'
           .'<input type="hidden" name="expected_version" value="'.(int)$version.'">'
           .'<input type="hidden" name="tts_job" value="'.cmsEsc($job).'">';
         if(!$releaseApproved){
           $html.='<label><input type="checkbox" name="tts_checks[reviewed_page]" value="1" required> '
             .'J’ai relu le contenu public et ses informations culinaires.</label>'
             .'<label><input type="checkbox" name="tts_checks[audio_checksum]" value="1" required> '
             .'Je confirme l’empreinte et les sept chapitres du MP3 validé.</label>'
             .'<label><input type="checkbox" name="tts_checks[publish_requested]" value="1" required> '
             .'Je demande distinctement la préparation d’une publication publique.</label>';
         }
         $html.='<label>Justification de la décision (minimum 20 caractères)'
           .'<textarea name="tts_note" minlength="20" maxlength="900" required></textarea></label>'
           .'<label><input type="checkbox" name="tts_confirm" value="1" required>'
           .($releaseApproved?' Je révoque l’autorisation de préparer la publication.'
             :' J’autorise la préparation du dossier de publication, sans transfert OVH.').'</label>'
           .'<button type="submit" name="tts_action" value="'
           .($releaseApproved?'revoke_real_publication':'approve_real_publication').'">'
           .($releaseApproved?'Révoquer l’autorisation':'Valider la préparation de publication').'</button></form>';
         if($releaseApproved){
           $intentUrl='?new=1&amp;cid='.cmsEsc($id).'&amp;tts_real_release='.cmsEsc($job);
           $html.='<p><a href="'.$intentUrl.'">Exporter le contrat privé de publication (sans textes ni secrets)</a></p>';
           if(($s['release_staged']??false)===true){
             $html.='<p data-real-release-stage="ready">Contrat transmis à la file privée, aucun fichier public remplacé.</p>';
           }else{
             $html.='<p data-real-release-stage="pending">Accord enregistré, contrat pas encore reçu par la file privée.</p>'
               .'<form method="post" class="stack" action="'.$url.'#cms-real-tts">'
               .'<input type="hidden" name="csrf" value="'.cmsEsc($csrf).'">'
               .'<input type="hidden" name="creation_id" value="'.cmsEsc($id).'">'
               .'<input type="hidden" name="expected_version" value="'.(int)$version.'">'
               .'<input type="hidden" name="tts_job" value="'.cmsEsc($job).'">'
               .'<label><input type="checkbox" name="tts_confirm" value="1" required> '
               .'Renvoyer le même contrat approuvé à la file privée, sans appel TTS ni publication OVH.</label>'
               .'<button type="submit" name="tts_action" value="stage_real_release">Reprendre la mise en file privée</button></form>';
           }
         }
         } // human Astro review must be current
       }
     }
     $html.='<p><a href="'.$url.'#cms-real-tts">Actualiser le suivi sans relancer</a></p>';
   }catch(Throwable $e){
     $html.='<p>Suivi indisponible. Aucun appel facturable ne sera relancé automatiquement.</p>';
   }
 }
 return $html.'</section>';
}
