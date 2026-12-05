<?php
declare(strict_types=1);
/** Private editorial CMS P0: preview and immutable drafts only, no publishing. */
require_once __DIR__.'/lib.php';
require_once __DIR__.'/coral-v2-ai.php';
require_once __DIR__.'/coral-astro-review.php';
require_once __DIR__.'/coral-scoped-staging.php';
require_once __DIR__.'/coral-scoped-studio-release.php';
$realSpeechModulesPresent=is_file(__DIR__.'/coral-real-speech-request.php')&&is_file(__DIR__.'/coral-real-speech-bridge.php');
if($realSpeechModulesPresent){
    require_once __DIR__.'/coral-real-speech-request.php';
    require_once __DIR__.'/coral-real-speech-bridge.php';
}
require_once __DIR__.'/narrations-export.php';
require_once __DIR__.'/publication-gap-audit.php';
ini_set('display_errors','0');
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-store, private, max-age=0');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
$nonce=base64_encode(random_bytes(18));
header("Content-Security-Policy: default-src 'none'; style-src 'nonce-{$nonce}'; script-src 'nonce-{$nonce}'; connect-src 'self'; img-src 'self' https://www.cuisine-du-cambodge.com; media-src 'self'; frame-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
function cmsUnavailable(): never { http_response_code(503);exit('Espace CMS privé indisponible.'); }
$https=(!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS'])!=='off')
    || (string)($_SERVER['SERVER_PORT']??'')==='443';
if(!$https){http_response_code(403);exit('HTTPS obligatoire.');}
$private=dirname(__DIR__,3).'/.cuisine-asset-portal';
$file=$private.'/config.php';
if (!is_dir($private) || is_link($private) || !is_file($file) || is_link($file))
    cmsUnavailable();
$cfg=require $file;
if(!is_array($cfg) || !is_string($cfg['admin_user']??null)
    || !is_string($cfg['password_hash']??null)
    || !(str_starts_with($cfg['password_hash'],'$2')
        || str_starts_with($cfg['password_hash'],'$argon')))cmsUnavailable();
// Separate MACHINE-ONLY POST for prebuilt five-file bundles. Does not open an
// owner session and has no path to cmsCoralPublishBundle or the TTS provider.
if(isset($_GET['coral_stage'])){
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store, private, max-age=0');
    try{
        if(count($_GET)!==1||$_GET['coral_stage']!=='1'
            ||(string)($_SERVER['REQUEST_METHOD']??'')!=='POST'
            ||isset($_SERVER['HTTP_ORIGIN'])
            ||!preg_match('~^application/json(?:;\\s*charset=utf-8)?$~i',
                trim((string)($_SERVER['CONTENT_TYPE']??'')))
            ||isset($_SERVER['HTTP_CONTENT_ENCODING']))
            throw new RuntimeException('CORAL_STAGE_ROUTE');
        cmsCoralStageAuthenticate($private,$cfg,
            (string)($_SERVER['HTTP_AUTHORIZATION']??''));
        $raw=file_get_contents('php://input',false,null,0,380001);
        if(!is_string($raw)||$raw===''||strlen($raw)>380000)
            throw new RuntimeException('CORAL_STAGE_BODY');
        $request=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
        if(!is_array($request))throw new RuntimeException('CORAL_STAGE_JSON');
        if(($request['op']??null)==='begin'){
            $pinned=$cfg['coral_scoped_source_commit']??null;
            if(!is_string($pinned)||!preg_match('/^[a-f0-9]{40}$/D',$pinned)
                ||!is_string($request['manifest']['sourceCommit']??null)
                ||!hash_equals($pinned,$request['manifest']['sourceCommit']))
                throw new RuntimeException('CORAL_STAGE_SOURCE_PIN');
        }
        $result=cmsCoralStageOperation($private,dirname(__DIR__),$request);
        echo json_encode($result,JSON_THROW_ON_ERROR);exit;
    }catch(Throwable $e){
        // No token, private path, manifest or error detail is ever reflected.
        http_response_code(404);exit('{"error":"CORAL_STAGING_UNAVAILABLE"}');
    }
}
// Separate machine READ only; disabled by default. Never creates an admin session.
if(isset($_GET['tts_authority'])){
    header('Content-Type: application/json; charset=UTF-8');
    try{
        cmsCoralTtsAuthorityToken($private,$cfg);
        if($_GET['tts_authority']!=='1'||count($_GET)!==1||isset($_SERVER['HTTP_ORIGIN']))throw new RuntimeException('AUTHORITY_ROUTE');
        $bearer=(string)($_SERVER['HTTP_AUTHORIZATION']??'');
        if(!hash_equals('Bearer '.cmsCoralTtsAuthorityToken($private,$cfg),$bearer)){
            http_response_code(401);exit('{"error":"TTS_AUTHORITY_UNAUTHORIZED"}');
        }
        $feed=cmsSourceList(cmsGetFeed()??[]);
        $canon=cmsCanonicalSourceList(cmsGetEditorialIndex()??[],$feed);
        $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canon);cmsAssertGuidedCoverage($guides,$canon);
        $body=file_get_contents('php://input',false,null,0,6001);
        if(!is_string($body))throw new RuntimeException('AUTHORITY_BODY');
        [$code,$reply]=cmsCoralTtsAuthorityCheck($private,$cfg,(string)($_SERVER['REQUEST_METHOD']??''),$bearer,
            (string)($_SERVER['CONTENT_TYPE']??''),$body,$feed,$canon,$guides);
        http_response_code($code);echo json_encode($reply,JSON_THROW_ON_ERROR);exit;
    }catch(Throwable $e){http_response_code(404);exit('{"error":"TTS_AUTHORITY_UNAVAILABLE"}');}
}
// Configure the PHP Web handler directly, BEFORE session_start(). A .user.ini
// can be cached/ignored on OVH. The existing private root is already required
// and writable by the editorial CMS; never use shared /tmp for auth sessions.
// OVH's system-only session.force_path can silently redirect the native files
// handler despite a successful session_save_path(). Keep PHP's session engine,
// strict IDs, cookies and regeneration; only its private file I/O is adapted.
final class CmsPrivateSessionFiles implements SessionHandlerInterface, SessionUpdateTimestampHandlerInterface {
    private mixed $stream=null;
    private string $lockedId='';
    private string $mutex='';
    public function __construct(private readonly string $directory) {}
    private function path(string $id): string|false {
        return preg_match('/\A[a-zA-Z0-9,-]{22,256}\z/D',$id)===1
            ? $this->directory.'/sess_'.$id : false;
    }
    private function safeStat(string $path): array|false {
        clearstatcache(true,$path);
        $st=@lstat($path);
        return is_array($st)&&($st['mode']&0170000)===0100000
            &&(PHP_OS_FAMILY==='Windows'||($st['mode']&0077)===0) ? $st : false;
    }
    private function sameFile(string $path,mixed $stream): bool {
        $disk=$this->safeStat($path);$opened=fstat($stream);
        return $disk!==false&&is_array($opened)
            &&$disk['dev']===$opened['dev']&&$disk['ino']===$opened['ino'];
    }
    public function open(string $path,string $name): bool {
        clearstatcache(true,$this->directory);
        return $path===$this->directory&&!is_link($path)&&is_dir($path)
            &&is_writable($path)
            &&(PHP_OS_FAMILY==='Windows'||(fileperms($path)&0077)===0);
    }
    public function close(): bool {
        $ok=true;
        if(is_resource($this->stream)){
            $ok=flock($this->stream,LOCK_UN);$ok=fclose($this->stream)&&$ok;
        }
        $this->stream=null;$this->lockedId='';
        if($this->mutex!==''){$ok=@rmdir($this->mutex)&&$ok;$this->mutex='';}
        return $ok;
    }
    public function __destruct() {$this->close();}
    private function acquire(string $id): bool {
        // flock() can report success to simultaneous OVH processes. mkdir is
        // atomic on the shared filesystem. Timeout fails closed, never steals
        // another request's lock. PHP close/shutdown releases our own lock.
        $lock=$this->directory.'/.lock_'.$id;$deadline=microtime(true)+10;
        do{
            if(@mkdir($lock,0700)){$this->mutex=$lock;return true;}
            usleep(100000);
        }while(microtime(true)<$deadline);
        return false;
    }
    public function validateId(string $id): bool {
        $path=$this->path($id);return $path!==false&&$this->safeStat($path)!==false;
    }
    public function read(string $id): string|false {
        $path=$this->path($id);if($path===false)return false;
        if(!is_resource($this->stream)||$this->lockedId!==$id){
            if(!$this->close()||!$this->acquire($id))return false;
            // The directory is private (0700); reject links and unsafe existing
            // files before opening, then compare the locked inode once opened.
            clearstatcache(true,$path);
            if(@lstat($path)!==false&&$this->safeStat($path)===false){$this->close();return false;}
            $mask=umask(0077);
            try{$stream=@fopen($path,'c+b');}finally{umask($mask);}
            if($stream===false){$this->close();return false;}
            if(!flock($stream,LOCK_EX)||!$this->sameFile($path,$stream)){
                fclose($stream);$this->close();return false;
            }
            $this->stream=$stream;$this->lockedId=$id;
        }
        $st=fstat($this->stream);
        if(!is_array($st)||$st['size']>65536||!rewind($this->stream))return false;
        return stream_get_contents($this->stream,65537);
    }
    public function write(string $id,string $data): bool {
        $path=$this->path($id);
        if($path===false||strlen($data)>65536||!is_resource($this->stream)
            ||$this->lockedId!==$id||!$this->sameFile($path,$this->stream)
            ||!rewind($this->stream)||!ftruncate($this->stream,0))return false;
        $offset=0;
        while($offset<strlen($data)){
            $n=fwrite($this->stream,substr($data,$offset));
            if($n===false||$n===0)return false;$offset+=$n;
        }
        return fflush($this->stream);
    }
    public function updateTimestamp(string $id,string $data): bool {
        $path=$this->path($id);
        return $path!==false&&is_resource($this->stream)&&$this->lockedId===$id
            &&$this->sameFile($path,$this->stream)&&touch($path);
    }
    public function destroy(string $id): bool {
        $path=$this->path($id);if($path===false)return false;
        if(!is_resource($this->stream)||$this->lockedId!==$id){
            if(!$this->validateId($id))return true;
            if($this->read($id)===false)return false;
        }
        $ok=$this->sameFile($path,$this->stream)&&unlink($path);
        return $this->close()&&$ok;
    }
    public function gc(int $max_lifetime): int|false {
        $files=glob($this->directory.'/sess_*');if($files===false)return false;
        $deleted=0;
        foreach($files as $path){
            // Some network filesystems treat locks as process-owned. Never
            // collect this handler's active file, even in that case.
            if($this->lockedId!==''&&$path===$this->path($this->lockedId))continue;
            $st=$this->safeStat($path);
            if($st===false||$st['mtime']>=time()-$max_lifetime)continue;
            $id=substr(basename($path),5);if($this->path($id)===false)continue;
            $lock=$this->directory.'/.lock_'.$id;
            if(!@mkdir($lock,0700))continue;
            $stream=null;
            try{
                $stream=@fopen($path,'r+b');if($stream===false)continue;
                if(!flock($stream,LOCK_EX|LOCK_NB)||!$this->sameFile($path,$stream))continue;
                $st=fstat($stream);
                if(is_array($st)&&$st['mtime']<time()-$max_lifetime&&unlink($path))$deleted++;
            }finally{if(is_resource($stream))fclose($stream);@rmdir($lock);}
        }
        return $deleted;
    }
}
$studioSessionDir=$private.'/cms-editorial-session-files';
if(is_link($studioSessionDir))cmsUnavailable();
if(!is_dir($studioSessionDir)
    && (!@mkdir($studioSessionDir,0700)||!is_dir($studioSessionDir)))cmsUnavailable();
clearstatcache(true,$studioSessionDir);
if(is_link($studioSessionDir)||!is_dir($studioSessionDir)
    ||!is_writable($studioSessionDir)
    ||(PHP_OS_FAMILY!=='Windows' && ((fileperms($studioSessionDir)&0077)!==0)))
    cmsUnavailable();
if(ini_set('session.save_handler','files')===false
    ||ini_set('session.gc_maxlifetime','43200')===false
    ||ini_set('session.gc_probability','1')===false
    ||ini_set('session.gc_divisor','100')===false
    ||ini_set('session.use_strict_mode','1')===false
    ||ini_set('session.use_only_cookies','1')===false)cmsUnavailable();
if(session_save_path($studioSessionDir)===false
    ||session_save_path()!==$studioSessionDir
    ||ini_get('session.save_handler')!=='files'
    ||(int)ini_get('session.gc_maxlifetime')!==43200)cmsUnavailable();
// Keep the standard native handler everywhere it honours the private path.
if(ini_get('session.force_path')==='1'){
    if(!session_set_save_handler(new CmsPrivateSessionFiles($studioSessionDir),true))cmsUnavailable();
}
session_name('CDC_EDITORIAL_CMS');
session_set_cookie_params([
    'lifetime'=>0,'path'=>'/gestion-contenus/',
    'secure'=>true,'httponly'=>true,'samesite'=>'Strict'
]);
if(session_start()!==true)cmsUnavailable();
if(!is_string($_SESSION['csrf']??null))$_SESSION['csrf']=bin2hex(random_bytes(24));
// Read-only acceptance evidence via two anonymous GET requests sharing the
// cookie. Return only booleans; no path, SID, token, session data or secrets.
// No authorisation/visa follows from a successful probe.
if(isset($_GET['session_storage_probe'])){
    header('Content-Type: application/json; charset=UTF-8');
    header('Vary: Cookie');
    if(count($_GET)!==1||$_GET['session_storage_probe']!=='1'){
        http_response_code(400);exit('{"error":"INVALID_STORAGE_PROBE"}');
    }
    $wasSeen=($_SESSION['cms_storage_probe_seen']??false)===true;
    $_SESSION['cms_storage_probe_seen']=true;
    $probeSid=session_id();
    if(!session_write_close())cmsUnavailable();
    $sessionFile=$studioSessionDir.'/sess_'.$probeSid;
    clearstatcache(true,$sessionFile);
    $stored=is_file($sessionFile)&&!is_link($sessionFile);
    if(!$stored){http_response_code(503);exit('{"storage_ready":false}');}
    echo json_encode(['storage_ready'=>true,'cookie_persisted'=>$wasSeen],
        JSON_THROW_ON_ERROR);exit;
}
// Sliding expiration is based on authenticated server activity, not the time
// the owner first signed in. Retain a separate 12-hour absolute safety bound.
// Old sessions without last_activity are migrated conservatively at login time.
$sessionNow=time();
$sessionIdleSeconds=1800;
$sessionAbsoluteSeconds=43200;
$sessionExpiresAt=0;
if(isset($_SESSION['authenticated_at'])){
    $signedAt=$_SESSION['authenticated_at'];
    $lastAt=$_SESSION['auth_last_activity_at']??$signedAt;
    if(!is_int($signedAt)||!is_int($lastAt)||$signedAt<1||$lastAt<$signedAt
        ||$signedAt>$sessionNow||$lastAt>$sessionNow
        ||$sessionNow-$lastAt>=$sessionIdleSeconds
        ||$sessionNow-$signedAt>=$sessionAbsoluteSeconds){
        unset($_SESSION['authenticated_at'],$_SESSION['auth_last_activity_at']);
    }else{
        $_SESSION['auth_last_activity_at']=$sessionNow;
        $sessionExpiresAt=min($sessionNow+$sessionIdleSeconds,
            $signedAt+$sessionAbsoluteSeconds);
    }
}
$auth=isset($_SESSION['authenticated_at']);
// Same-origin read-only freshness probe. An old tab can contain a CSRF token
// from a previous PHP session after reauthentication in another tab.
// The actual POST remains CSRF-protected and never grants a visa automatically.
if(isset($_GET['session_status'])){
    header('Content-Type: application/json; charset=UTF-8');
    header('Vary: Cookie');
    if(count($_GET)!==1 || $_GET['session_status']!=='1'){
        http_response_code(400);exit('{"error":"INVALID_SESSION_PROBE"}');
    }
    if(!$auth){http_response_code(401);exit('{"authenticated":false}');}
    echo json_encode(['authenticated'=>true,'csrf'=>$_SESSION['csrf'],
        'expires_in'=>max(0,$sessionExpiresAt-time())],JSON_THROW_ON_ERROR);
    exit;
}
$ttsSettings=cmsCoralTtsSettings($cfg);
try{$realTtsSettings=$realSpeechModulesPresent?cmsCoralRealSpeechSettings($cfg,$private):null;}catch(Throwable $e){$realTtsSettings=null;}
// Opening a public PHP directory is not proof of private acceptance.
$publicationsReady=($cfg['social_dashboard_received']??false)===true;
foreach(['index.php','catalog-readonly.php','n8n-wait-readonly.php','diagnostic-cli.php','.htaccess'] as $socialFile)
    if(!is_file(dirname(__DIR__).'/gestion-social/'.$socialFile))$publicationsReady=false;
$error='';
$notice='';
// Strict fail-closed login limiter outside the web root, no log of input secrets.
function cmsLoginAttempt(string $dir,string $ip,bool $failed=false): bool {
    $path=$dir.'/cms-login-'.hash('sha256',$ip).'.json';
    if(is_link($path))cmsUnavailable();
    $f=@fopen($path,'c+');
    if(!$f || !flock($f,LOCK_EX))cmsUnavailable();
    try {
        $stat=fstat($f);
        if(!$stat || $stat['size']>2048)cmsUnavailable();
        $raw=stream_get_contents($f);
        if($raw===false)cmsUnavailable();
        try{$times=json_decode($raw===''?'[]':$raw,true,10,JSON_THROW_ON_ERROR);}
        catch(JsonException $e){cmsUnavailable();}
        if(!is_array($times) || !array_is_list($times) || count($times)>5
            || count(array_filter($times,'is_int'))!==count($times))cmsUnavailable();
        $times=array_values(array_filter($times,static fn(int $t):bool=>$t>=time()-900 && $t<=time()));
        $blocked=count($times)>=5;
        if(!$blocked && $failed)$times[]=time();
        $json=json_encode($times,JSON_THROW_ON_ERROR);
        if(!rewind($f) || !ftruncate($f,0) || fwrite($f,$json)!==strlen($json)
            || !fflush($f) || !@chmod($path,0600))cmsUnavailable();
        return $blocked;
    } finally{flock($f,LOCK_UN);fclose($f);}
}
$method=(string)($_SERVER['REQUEST_METHOD']??'GET');
// A strict same-path return route is preserved across login without trusting
// an arbitrary URL or a redirect target supplied by the browser.
$studioReturnKeys=['new','cid','final_audit','recipe_audit','library',
    'calendar','publications','kind','status','q','month','calendar_kind',
    'calendar_status','visa_saved','visa_chapter','culinary_saved','final_saved'];
$studioReturnFields=[];
foreach($studioReturnKeys as $studioReturnKey){
    $studioReturnValue=$_GET[$studioReturnKey]??null;
    if(is_string($studioReturnValue)&&strlen($studioReturnValue)<=100
        &&!preg_match('/[\\x00-\\x1f\\x7f]/',$studioReturnValue)){
        $studioReturnFields[$studioReturnKey]=$studioReturnValue;
    }
}
if(isset($studioReturnFields['cid'])
    &&cmsCreationId($studioReturnFields['cid'])===null)unset($studioReturnFields['cid']);
$studioReturnUrl='?'.http_build_query($studioReturnFields,'','&',PHP_QUERY_RFC3986);
if(isset($studioReturnFields['final_audit']))$studioReturnUrl.='#final-review';
elseif(isset($studioReturnFields['recipe_audit']))$studioReturnUrl.='#canonical-review';
// Same session and source gates as the shared Studio; no public audio URL.
if($method==='GET'&&isset($_GET['tts_file'])){
    if(!$auth){http_response_code(403);exit('Connexion privée requise.');}
    try{
        if($ttsSettings===null)throw new RuntimeException('TTS_DISABLED');
        $id=cmsCreationId($_GET['cid']??null);$job=is_string($_GET['tts_file'])?$_GET['tts_file']:'';
        if($id===null)throw new RuntimeException('TTS_ID');
        $feed=cmsSourceList(cmsGetFeed()??[]);
        $canon=cmsCanonicalSourceList(cmsGetEditorialIndex()??[],$feed);
        $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canon);cmsAssertGuidedCoverage($guides,$canon);
        $bytes=cmsCoralTtsAudio($private,$id,$job,$ttsSettings,$feed,$canon,$guides);
        $etag='"'.hash('sha256',$bytes).'"';
        [$code,$start,$end]=cmsCoralTtsByteRange(isset($_SERVER['HTTP_IF_RANGE'])&&$_SERVER['HTTP_IF_RANGE']!==$etag?null:($_SERVER['HTTP_RANGE']??null),strlen($bytes));
        header('Accept-Ranges: bytes');header('ETag: '.$etag);
        if($code===416){header('Content-Range: bytes */'.strlen($bytes));http_response_code(416);exit;}
        header('Content-Type: audio/mpeg');header('Content-Length: '.($end-$start+1));
        if($code===206)header('Content-Range: bytes '.$start.'-'.$end.'/'.strlen($bytes));
        http_response_code($code);echo substr($bytes,$start,$end-$start+1);exit;
    }catch(Throwable $e){http_response_code(404);exit('Audio privé indisponible.');}
}
// Private authenticated WAV intro preview; HTTP Range supports Android playback.
if($method==='GET'&&isset($_GET['tts_real_preview'])){
    if(!$auth){http_response_code(403);exit('Connexion privée requise.');}
    try{
        if($realTtsSettings===null)throw new RuntimeException('REAL_TTS_DISABLED');
        $id=cmsCreationId($_GET['cid']??null);
        $job=is_string($_GET['tts_real_preview'])?$_GET['tts_real_preview']:'';
        if($id===null||!preg_match('/^[a-f0-9]{48}$/D',$job))throw new RuntimeException('REAL_TTS_JOB');
        $feed=cmsSourceList(cmsGetFeed()??[]);
        $canon=cmsCanonicalSourceList(cmsGetEditorialIndex()??[],$feed);
        $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canon);cmsAssertGuidedCoverage($guides,$canon);
        $bytes=cmsCoralRealSpeechPreview($private,$id,$job,$realTtsSettings,$feed,$canon,$guides);
        $etag='"'.hash('sha256',$bytes).'"';
        [$code,$start,$end]=cmsCoralTtsByteRange(
          isset($_SERVER['HTTP_IF_RANGE'])&&$_SERVER['HTTP_IF_RANGE']!==$etag
          ?null:($_SERVER['HTTP_RANGE']??null),strlen($bytes));
        header('Accept-Ranges: bytes');header('ETag: '.$etag);
        if($code===416){header('Content-Range: bytes */'.strlen($bytes));http_response_code(416);exit;}
        header('Content-Type: audio/wav');header('Content-Length: '.($end-$start+1));
        if($code===206)header('Content-Range: bytes '.$start.'-'.$end.'/'.strlen($bytes));
        http_response_code($code);echo substr($bytes,$start,$end-$start+1);exit;
    }catch(Throwable $e){http_response_code(404);exit('Préécoute Coral privée indisponible.');}
}
// Private authenticated MP3 proxy. Bearer is used only server-to-server.
if($method==='GET'&&isset($_GET['tts_real_audio'])){
    if(!$auth){http_response_code(403);exit('Connexion privée requise.');}
    try{
        if($realTtsSettings===null)throw new RuntimeException('REAL_TTS_DISABLED');
        $id=cmsCreationId($_GET['cid']??null);
        $job=is_string($_GET['tts_real_audio'])?$_GET['tts_real_audio']:'';
        if($id===null||!preg_match('/^[a-f0-9]{48}$/D',$job))throw new RuntimeException('REAL_TTS_JOB');
        $feed=cmsSourceList(cmsGetFeed()??[]);
        $canon=cmsCanonicalSourceList(cmsGetEditorialIndex()??[],$feed);
        $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canon);
        cmsAssertGuidedCoverage($guides,$canon);
        $bytes=cmsCoralRealSpeechAudio($private,$id,$job,$realTtsSettings,$feed,$canon,$guides);
        $etag='"'.hash('sha256',$bytes).'"';
        [$code,$start,$end]=cmsCoralTtsByteRange(
          isset($_SERVER['HTTP_IF_RANGE'])&&$_SERVER['HTTP_IF_RANGE']!==$etag
          ?null:($_SERVER['HTTP_RANGE']??null),strlen($bytes));
        header('Accept-Ranges: bytes');header('ETag: '.$etag);
        if($code===416){header('Content-Range: bytes */'.strlen($bytes));http_response_code(416);exit;}
        header('Content-Type: audio/mpeg');header('Content-Length: '.($end-$start+1));
        if($code===206)header('Content-Range: bytes '.$start.'-'.$end.'/'.strlen($bytes));
        http_response_code($code);echo substr($bytes,$start,$end-$start+1);exit;
    }catch(Throwable $e){http_response_code(404);exit('MP3 Coral privé indisponible.');}
}
// Authenticated, read-only and revocation-aware release-intent export.
// This does NOT enqueue, publish or modify any public Astro/OVH file.
if($method==='GET'&&isset($_GET['tts_real_release'])){
    if(!$auth){http_response_code(403);exit('Connexion privée requise.');}
    try{
        if($realTtsSettings===null)throw new RuntimeException('CORAL_RELEASE_DISABLED');
        $id=cmsCreationId($_GET['cid']??null);
        $job=is_string($_GET['tts_real_release'])?$_GET['tts_real_release']:'';
        if($id===null||!preg_match('/^[a-f0-9]{48}$/D',$job))
            throw new RuntimeException('CORAL_RELEASE_JOB');
        $record=cmsCreationRead(cmsCreationDir($private),$id);
        if(!is_array($record))throw new RuntimeException('CORAL_RELEASE_DRAFT');
        $feed=cmsSourceList(cmsGetFeed()??[]);
        $canon=cmsCanonicalSourceList(cmsGetEditorialIndex()??[],$feed);
        $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canon);
        cmsAssertGuidedCoverage($guides,$canon);
        $intent=cmsCoralRealSpeechReleaseIntent(
            $private,$record,$job,$realTtsSettings,$feed,$canon,$guides);
        $json=json_encode($intent,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
        header('Content-Type: application/json; charset=UTF-8');
        header('Content-Disposition: attachment; filename="coral-publication-intent-'.substr($job,0,12).'.json"');
        header('Cache-Control: no-store, private, max-age=0');
        header('X-Content-Type-Options: nosniff');
        echo $json;exit;
    }catch(Throwable $e){http_response_code(404);exit('Préparation de publication indisponible.');}
}
// Private read-only export of the EXACT currently approved native Astro profile.
// A file download, not a publish or a raw public source exposure.
if($method==='GET'&&isset($_GET['astro_review_profile'])){
    if(!$auth){http_response_code(403);exit('Connexion privée requise.');}
    try {
        if($realTtsSettings===null)throw new RuntimeException('ASTRO_REVIEW_DISABLED');
        $id=cmsCreationId($_GET['cid']??null);
        $job=is_string($_GET['astro_review_profile'])?$_GET['astro_review_profile']:'';
        if($id===null||!preg_match('/^[a-f0-9]{48}$/D',$job))
            throw new RuntimeException('ASTRO_REVIEW_JOB');
        $record=cmsCreationRead(cmsCreationDir($private),$id);
        if(!is_array($record))throw new RuntimeException('ASTRO_REVIEW_DRAFT');
        $feed=cmsSourceList(cmsGetFeed()??[]);
        $canon=cmsCanonicalSourceList(cmsGetEditorialIndex()??[],$feed);
        $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canon);
        cmsAssertGuidedCoverage($guides,$canon);
        $request=cmsCoralRealSpeechApprovedRequest($private,$record,$feed,$canon,$guides);
        if(!hash_equals($request['request_id'],$job))throw new RuntimeException('ASTRO_REVIEW_STALE');
        $state=cmsCoralRealSpeechObserve(
            $private,$id,$job,$realTtsSettings,$feed,$canon,$guides);
        if(($state['status']??null)!=='succeeded'||!is_array($state['manifest']??null))
            throw new RuntimeException('ASTRO_REVIEW_AUDIO');
        $profile=cmsCoralAstroReviewCurrent(
            $private,$record,$state['manifest'],$feed,$canon,$guides);
        if($profile===null)throw new RuntimeException('ASTRO_REVIEW_NOT_APPROVED');
        $json=json_encode($profile,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
        header('Content-Type: application/json; charset=UTF-8');
        header('Content-Disposition: attachment; filename="coral-astro-review-'.substr($job,0,12).'.json"');
        header('Cache-Control: no-store, private, max-age=0');
        header('X-Content-Type-Options: nosniff');
        echo $json;exit;
    }catch(Throwable $e){http_response_code(404);exit('Profil Astro privé indisponible.');}
}
// Authenticated binary reads must not rerun editor/AI intent initialization.
if($method==='GET'&&$auth&&isset($_GET['visual_file'])){
    try{
        $assetId=cmsCreationId($_GET['cid']??null);
        $assetVersion=filter_var($_GET['visual_version']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>9999]]);
        if($assetId===null||$assetVersion===false||!is_string($_GET['visual_file'])
            ||!is_file($private.'/editorial-drafts/new-content/'.$assetId.'.0001.json')
            ||!is_dir($private.'/editorial-visuals/'.$assetId))throw new RuntimeException('VISUAL_ASSET');
        if(cmsCreationRead(cmsCreationDir($private),$assetId)===null)throw new RuntimeException('VISUAL_ASSET');
        $asset=cmsVisualAsset(cmsVisualDirectory($private,$assetId),$assetId,$assetVersion,$_GET['visual_file']);
        header('Content-Type: '.$asset['mime']);echo $asset['bytes'];exit;
    }catch(Throwable $e){http_response_code(404);exit('Visuel privé indisponible.');}
}

if($method==='POST'){
    // A download request must never fall through to the HTML login/editor.
    // In particular, an expired login can still have a valid session CSRF.
    if(isset($_POST['export_narrations'])){
        header('Content-Type: text/plain; charset=UTF-8');
        if(!$auth){http_response_code(403);exit('Connexion privée requise. Rechargez le Studio et reconnectez-vous.');}
    }
    if(isset($_POST['calendar_confirm'])&&(!$auth||!isset($_GET['calendar'])
        ||isset($_GET['new'])||isset($_GET['publications'])
        ||count($_POST)!==4||array_diff(array_keys($_POST),
            ['calendar_confirm','calendar_token','calendar_consent','csrf']))){
        http_response_code($auth?422:403);exit('Action calendrier invalide.');
    }
    // Export is intentionally READ ONLY: accept no other form action or fields.
    if(isset($_POST['export_narrations']) &&
        (count($_POST)!==4 || array_diff(array_keys($_POST),
            ['csrf','export_narrations','creation_id','expected_version']))) {
        http_response_code(422);exit('Action invalide.');
    }
    if(isset($_POST['astro_review_action'])&&count(array_intersect(['astro_review_action','tts_action','culture_research','calendar_confirm','create_save','visual_action','review_action','culinary_action','final_review_action','correction_action','save','studio_transition','login','logout'],array_keys($_POST)))!==1){http_response_code(422);exit('Action invalide.');}
    if(isset($_POST['tts_action'])&&count(array_intersect(['tts_action','astro_review_action','culture_research','calendar_confirm','create_save','ai_brief_generate','ai_content_generate',
        'ai_content_discard','review_action','culinary_action','save','studio_transition','export_review','visual_action','coral_prepare','prepare_next_workshop','final_review_action','correction_action','login','logout'],array_keys($_POST)))!==1){
        http_response_code(422);exit('Action invalide.');
    }
    if(isset($_POST['culture_research']) && (count($_POST)!==7||array_diff(array_keys($_POST),
        ['csrf','culture_research','creation_id','expected_version','research_query','research_consent','research_token']))){
        http_response_code(422);exit('Action documentaire invalide.');
    }
    if(isset($_POST['visual_action']) && count(array_intersect(['visual_action','create_save','ai_brief_generate','ai_content_generate','ai_content_discard','review_action','culinary_action','final_review_action','correction_action','save','studio_transition','export_review','login','logout'],array_keys($_POST)))!==1){http_response_code(422);exit('Action invalide.');}
    if(!is_string($_POST['csrf']??null)
        || !hash_equals((string)$_SESSION['csrf'],$_POST['csrf'])){
        // Only booleans in logs: NEVER session IDs, CSRF values or form content.
        if(isset($_POST['review_action'])){
            error_log('CDC_STUDIO_VISA_CSRF_REJECT '.json_encode([
                'authenticated'=>$auth,'session_cookie_present'=>isset($_COOKIE[session_name()]),
                'csrf_field_present'=>isset($_POST['csrf'])
            ],JSON_THROW_ON_ERROR));
        }
        http_response_code(403);exit('Session non synchronisée. Rechargez et reconnectez-vous avant de réessayer.');
    }
    if(isset($_POST['logout']) && $auth){
        $_SESSION=[];session_regenerate_id(true);
        $_SESSION['csrf']=bin2hex(random_bytes(24));
        $sessionExpiresAt=0;$auth=false;
    }elseif(isset($_POST['login']) && !$auth){
        if(!is_writable($private))cmsUnavailable();
        $ip=(string)($_SERVER['REMOTE_ADDR']??'unknown');
        if(cmsLoginAttempt($private,$ip)){
            http_response_code(429);$error='Trop de tentatives. Réessayez dans 15 minutes.';
        }elseif(is_string($_POST['username']??null)
            && is_string($_POST['password']??null)
            && hash_equals($cfg['admin_user'],$_POST['username'])
            && password_verify($_POST['password'],$cfg['password_hash'])){
            session_regenerate_id(true);
            $_SESSION['authenticated_at']=time();
            $_SESSION['auth_last_activity_at']=$_SESSION['authenticated_at'];
            $sessionExpiresAt=min($_SESSION['authenticated_at']+$sessionIdleSeconds,
                $_SESSION['authenticated_at']+$sessionAbsoluteSeconds);
            $auth=true;
            // Render the requested audit in this same response. Existing Studio
            // login clients rely on HTTP 200 (no POST redirect).
        }else{
            cmsLoginAttempt($private,$ip,true);$error='Identifiants incorrects.';
        }
    }
}
$catalog=[];$canonicalById=[];$selectedCanonical=null;$guidedSelected=null;$guidedEditable=false;$guidedValues=[];$editorMode='json';$dir='';$selected=null;$latest=null;$versions=[];$display=null;$latestById=[];$staleDraft=false;$guidedContractError=false;
$kind=(string)($_GET['kind']??'all');
if(!in_array($kind,['all','recette','culture','atelier','ingredient','technique'],true))$kind='all';
$q=is_string($_GET['q']??null)?trim($_GET['q']):'';
$status=(string)($_GET['status']??'all');
if(!in_array($status,['all','without','draft','review','stale'],true))$status='all';
$filters=['library'=>'1','kind'=>$kind,'q'=>$q,'status'=>$status];
$filtersUrl=http_build_query($filters,'','&',PHP_QUERY_RFC3986);
// A new editorial idea is deliberately distinct from a published source ID.
// Both paths still use the SAME authenticated Studio and shared field renderer.
$newMode=isset($_GET['new']) || ($method==='POST'
    && (isset($_POST['tts_action']) || isset($_POST['astro_review_action']) || isset($_POST['visual_action']) || isset($_POST['create_save']) || isset($_POST['ai_brief_generate'])
        || isset($_POST['ai_content_generate']) || isset($_POST['ai_content_discard'])
        || isset($_POST['review_action']) || isset($_POST['culinary_action']) || isset($_POST['final_review_action']) || isset($_POST['correction_action']) || isset($_POST['export_narrations']) || isset($_POST['culture_research'])));
$createKind=is_string($_POST['kind']??null)?$_POST['kind']:
    (is_string($_GET['kind']??null)?$_GET['kind']:'recette');
if(!isset(cmsCreationKinds()[$createKind]))$createKind='recette';
$createForm=[];$creation=null;$creations=[];$createVersion=null;
$studioLinked=null;$studioSourceCurrent=true;$studioBoundSource=null;
$aiSettings=null;$aiInputForm=[];
$aiContentSettings=null;$aiContentInputForm=[];$pendingContent=null;$aiJob=null;$aiJobToken='';
$coralSettings=null;$coralPending=null;$coralJob=null;$coralJobToken='';
$publicationsMode=!$newMode && isset($_GET['publications']);
$calendarMode=!$newMode && !$publicationsMode && isset($_GET['calendar']);
// Keep old filtered library URLs valid; the bare home route only shows navigation.
$libraryMode=!$newMode && !$calendarMode && !$publicationsMode && (isset($_GET['library'])
    || isset($_GET['kind']) || isset($_GET['q']) || isset($_GET['status']));
$calendarMonth=gmdate('Y-m');$calendarKind='all';$calendarStatus='all';
$calendarPlan=null;$calendarPrev='';$calendarNext='';$calendarError='';
$calendarRuntimeInfo='';$calendarFileHashes=[];
$calendarWorkshopSettings=null;$calendarWorkshop=null;
if($calendarMode){
    try{
        $calendarMonth=cmsCalendarMonth($_GET['month']??gmdate('Y-m'));
    }catch(InvalidArgumentException $e){
        http_response_code(422);$error='Mois invalide : utilisez AAAA-MM.';
        $calendarMonth=gmdate('Y-m');
    }
    $calendarKind=is_string($_GET['calendar_kind']??null)
        && isset(cmsCreationKinds()[$_GET['calendar_kind']])
        ? $_GET['calendar_kind']:'all';
    $calendarStatus=cmsCalendarStatus($_GET['calendar_status']??'all');
    $cursor=new DateTimeImmutable($calendarMonth.'-01',new DateTimeZone('UTC'));
    $calendarPrev=$cursor->modify('-1 month')->format('Y-m');
    $calendarNext=$cursor->modify('+1 month')->format('Y-m');
}
if(mbLen($q)>80 || preg_match('/[\x00-\x1f\x7f]/',$q) || !preg_match('//u',$q))$q='';
if($auth){
    try{
        $data=cmsGetFeed();
        if($data===null)throw new RuntimeException('CATALOG_UNAVAILABLE');
        $catalog=cmsSourceList($data);
        // A missing or malformed canonical index disables structured edits,
        // not legacy text-only draft preparation.
        try {
            $fullIndex=cmsGetEditorialIndex();
            if(is_array($fullIndex))$canonicalById=cmsCanonicalSourceList($fullIndex,$catalog);
        }catch(Throwable $e){ $canonicalById=[]; }
        $dir=cmsDraftDir($private);
    }catch(Throwable $e){cmsUnavailable();}
    // Separate append-only namespace for NEW pages; never mix with edits of
    // an already published source (which are SHA-locked to the canonical feed).
    try{
        $creationDir=cmsCreationDir($private);
        $creations=cmsCreationList($creationDir);
    }catch(Throwable $e){cmsUnavailable();}
    // Calendar GET is read-only. A failure in its projection must not
    // hide the whole CMS or masquerade as an expired login. Fail closed for the
    // affected view, preserve all private drafts and report a safe diagnostic.
    if($calendarMode){
        $calendarTopics=null;$calendarTopicsError='';
        if($method==='GET'&&($_GET['topic_preview']??null)==='1'){
            try{
                $topicGuides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canonicalById);
                $calendarTopics=cmsCalendarTopicSuggestions($catalog,$canonicalById,$topicGuides,$creations);
            }catch(Throwable $e){$calendarTopicsError='Catalogue éditorial indisponible ou incohérent. Aucun sujet proposé.';}
        }
        if($method==='POST'&&isset($_POST['calendar_confirm'])){
            try{
                $pending=$_SESSION['calendar_confirmation']??null;
                if($_POST['calendar_confirm']!=='1'||($_POST['calendar_consent']??null)!=='1'
                    ||!is_array($pending)||!is_string($_POST['calendar_token']??null)
                    ||!hash_equals($pending['token'],$_POST['calendar_token'])
                    ||$pending['expires']<time()
                    ||$pending['start']!==(new DateTimeImmutable('next monday',new DateTimeZone('Europe/Paris')))->format('Y-m-d'))
                    throw new RuntimeException('CALENDAR_CONFIRM_STALE');
                unset($_SESSION['calendar_confirmation']);
                $saved=cmsCalendarApply($private,$catalog,$pending['selected'],$pending['start'],
                    $pending['weeks'],$pending['cadence'],$pending['proposals']);
                $_SESSION['calendar_saved_count']=count($saved);
                header('Location: ?calendar=1&month='.substr($saved[0]['target_date'],0,7),true,303);exit;
            }catch(Throwable $e){
                http_response_code(409);
                $error='Dates non confirmées ou stockage occupé. Vérifiez le calendrier actuel, puis préparez une nouvelle proposition. Aucune publication lancée.';
            }
        }
        if(isset($_SESSION['calendar_saved_count'])){
            $notice=(int)$_SESSION['calendar_saved_count'].' date(s) enregistrée(s) dans les brouillons privés. Aucune publication autorisée.';
            unset($_SESSION['calendar_saved_count']);
        }
        try{
            $s=cmsCoralSettings($cfg);
            if(($s['workshop_complete_qualified']??false)===true){
                $calendarWorkshopSettings=$s;$calendarWorkshop=cmsCoralNextWorkshop($creations,$catalog,$s);
            }
        }catch(Throwable $ignored){$calendarWorkshopSettings=null;$calendarWorkshop=null;}
        if($method==='POST'&&isset($_POST['prepare_next_workshop'])){
            try{
                if($calendarWorkshopSettings===null||$calendarWorkshop===null
                    ||($calendarWorkshopSettings['workshop_permanent']??false)||count($_SESSION['coral_jobs']??[])>=2)
                    throw new RuntimeException('CORAL_WORKSHOP_SCOPE');
                $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canonicalById);cmsAssertGuidedCoverage($guides,$canonicalById);
                $job=cmsCoralStart($calendarWorkshop,$catalog,$canonicalById,$guides,$private,$calendarWorkshopSettings);
                $_SESSION['coral_jobs'][$job['token']]=$job;
                header('Location: ?new=1&cid='.rawurlencode($calendarWorkshop['id']).'&coral_job='.$job['token'].'#cms-audio',true,303);exit;
            }catch(Throwable $e){http_response_code(409);$error='Préparation non lancée ou accusé incertain. Vérifiez l’atelier autorisé et son suivi. Aucun nouvel essai automatique ni publication.';}
        }
        try{
            if(!function_exists('cmsCalendarPlan'))
                throw new RuntimeException('CALENDAR_HELPER_MISSING');
            $calendarPlan=cmsCalendarPlan(
                $creations,$calendarMonth,$calendarKind,$calendarStatus);
        }catch(Throwable $e){
            // Only fixed, non-sensitive codes may reach the UI or the PHP log.
            // The exception message itself can contain private information and
            // must never be printed or logged; unmapped errors stay generic.
            $calendarErrors=[
                'CALENDAR_HELPER_MISSING'=>'CALENDAR_CODE_MISMATCH',
                'CALENDAR_CORRUPT_DRAFT'=>'CALENDAR_DRAFT_INVALID',
                'CALENDAR_CORRUPT_DATE'=>'CALENDAR_DATE_INVALID',
                'CALENDAR_MONTH_INVALID'=>'CALENDAR_FILTER_INVALID',
                'CALENDAR_KIND'=>'CALENDAR_FILTER_INVALID',
                'CALENDAR_STATUS'=>'CALENDAR_FILTER_INVALID'
            ];
            $calendarError=$calendarErrors[$e->getMessage()]??(
                $e instanceof Error?'CALENDAR_RUNTIME_ERROR':'CALENDAR_DATA_UNAVAILABLE');
            if($calendarError==='CALENDAR_RUNTIME_ERROR'){
                // Read-only control on empty input. Distinguishes a runtime
                // failure inherent to the calendar helper from one triggered
                // by records in the private catalogue. Never log raw errors.
                try{
                    cmsCalendarPlan([],$calendarMonth,$calendarKind,$calendarStatus);
                    $calendarError='CALENDAR_RECORD_RUNTIME_ERROR';
                }catch(Throwable $ignored){
                    $calendarError='CALENDAR_ENGINE_RUNTIME_ERROR';
                    try{
                        $calendarRuntimeInfo=function_exists('cmsCalendarRuntimeDiagnostic')
                            ?cmsCalendarRuntimeDiagnostic($ignored):'DIAGNOSTIC_HELPER_MISSING';
                    }catch(Throwable $diagnosticError){
                        $calendarRuntimeInfo='DIAGNOSTIC_UNAVAILABLE';
                    }
                }
            }
            // Disk fingerprints identify the two deployed public-code files,
            // not the private config or drafts, and do not certify OPcache.
            foreach(['index.php','lib.php'] as $calendarCodeFile){
                $digest=function_exists('hash_file')
                    ?@hash_file('sha256',__DIR__.'/'.$calendarCodeFile):false;
                $calendarFileHashes[$calendarCodeFile]=is_string($digest)
                    && preg_match('/^[a-f0-9]{64}$/D',$digest)?$digest:'UNAVAILABLE';
            }
            error_log('[CDC_CMS_CALENDAR] '.$calendarError.' '
                .($e instanceof UnexpectedValueException?'unexpected_value':
                  ($e instanceof Error?'php_error':'calendar_error'))
                .' '.$calendarRuntimeInfo);
            http_response_code(503);
        }
    }
    if($newMode){
        $cid=cmsCreationId($_POST['creation_id']??($_GET['cid']??null));
        if($cid!==null){
            if(!isset($creations[$cid])){http_response_code(404);$error='Brouillon de création introuvable.';}
            else{$creation=$creations[$cid];$createKind=$creation['kind'];}
        }
        if(isset($creation['source_binding'])){
            $studioSourceCurrent=cmsStudioBindingCurrent($creation['source_binding'],$catalog,$canonicalById);
            $studioBoundSource=$catalog[$creation['source_binding']['source_id']]??null;
        }
        $createForm=$creation??[];
        $createExpected=(int)($creation['version']??0);
        if($method==='POST'&&isset($_POST['export_narrations'])){
            try {
                if(!$auth||$creation===null||$createKind!=='atelier'
                   ||($_POST['export_narrations']??null)!=='1'
                   ||($_POST['creation_id']??null)!==$creation['id'])
                    throw new RuntimeException('NARRATIONS_EXPORT_FORBIDDEN');
                $version=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9999]]);
                // Re-read the actual latest saved revision: never export a browser draft
                // or silently substitute a different version after a concurrent edit.
                $latestSaved=cmsCreationRead($creationDir,$creation['id']);
                if($version===false||!is_array($latestSaved)
                   ||$latestSaved['version']!==$version||$latestSaved!==$creation)
                    throw new RuntimeException('NARRATIONS_EXPORT_STALE');
                $export=cmsAtelierNarrationsExport($latestSaved);
                header('Content-Type: text/plain; charset=UTF-8');
                header('Content-Disposition: attachment; filename="'.$export['filename'].'"');
                header('Content-Length: '.strlen($export['content']));
                header('Cache-Control: no-store, private, max-age=0');
                echo $export['content'];
                exit;
            }catch(Throwable $e){
                http_response_code(409);
                exit('Export des narrations refusé : version modifiée, textes incomplets ou session expirée. '
                    .'Actualisez la fiche puis réessayez. Aucun texte ni MP3 modifié.');
            }
        }
        if($method==='POST'&&isset($_POST['culture_research'])){
            try{
                if(($cfg['culture_research_enabled']??false)!==true||!$auth||$creation===null||$createKind!=='culture'||isset($creation['source_binding'])
                   ||($_POST['culture_research']??null)!=='1'||($_POST['research_consent']??null)!=='1'
                   ||($_POST['creation_id']??null)!==$creation['id']
                   ||(string)$creation['version']!==($_POST['expected_version']??null)
                   ||array_diff(array_keys($_GET),['new','cid'])
                   ||($_GET['cid']??null)!==$creation['id']
                   ||($_SESSION['culture_research_revision']??null)!==$creation['id'].':'.$creation['version']
                   ||!is_string($_POST['research_token']??null)
                   ||!is_string($_SESSION['culture_research_token']??null)
                   ||!hash_equals($_SESSION['culture_research_token'],$_POST['research_token']))
                    throw new RuntimeException('CULTURE_RESEARCH_STALE');
                unset($_SESSION['culture_research_token'],$_SESSION['culture_research_revision']);
                $query=cmsCultureResearchQuery($_POST['research_query']??null);
                if(time()-(int)($_SESSION['culture_research_last']??0)<30)
                    throw new RuntimeException('CULTURE_RESEARCH_COOLDOWN');
                if(count($creation['culture_evidence']['items']??[])>=12)
                    throw new RuntimeException('CULTURE_RESEARCH_FULL');
                $_SESSION['culture_research_last']=time();
                $candidates=cmsCultureResearchFetch($query);
                $latestSaved=cmsCreationRead($creationDir,$creation['id']);
                if($latestSaved!==$creation)throw new RuntimeException('CULTURE_RESEARCH_STALE');
                $merged=cmsCultureResearchMerge($creation['culture_evidence']??null,$candidates);
                $createForm['culture_evidence']=$merged['dossier'];
                $notice=$merged['added']>0
                    ?$merged['added'].' piste(s) documentaire(s) ajoutée(s) au formulaire, À VÉRIFIER. Relisez puis enregistrez la nouvelle version privée. Aucun fait n’est validé.'
                    :'Aucune nouvelle piste documentaire suffisamment pertinente. Le dossier enregistré reste inchangé.';
            }catch(Throwable $e){
                http_response_code(422);
                $error='Recherche documentaire indisponible, non autorisée, trop récente ou dossier obsolète/complet. Aucun brouillon modifié.';
            }
        }
        if($method==='GET'&&isset($_GET['topic'])&&$cid===null&&count($_GET)===2){
            try{
                if(!is_string($_GET['topic'])||!preg_match('/^[a-f0-9]{32}$/D',$_GET['topic']))throw new RuntimeException('TOPIC_STALE');
                $topicGuides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canonicalById);
                $topics=cmsCalendarTopicSuggestions($catalog,$canonicalById,$topicGuides,$creations);$topic=null;
                foreach($topics as $candidate)if($candidate['id']===$_GET['topic']){$topic=$candidate;break;}
                if($topic===null)throw new RuntimeException('TOPIC_STALE');
                $createKind=$topic['kind'];$createForm=['title'=>$topic['title'],'angle'=>$topic['angle'],
                    'research_note'=>"Pistes de catalogue (non vérifiées comme sources externes) :\n".implode("\n",array_column($topic['sources'],'url'))];
                $aiContentInputForm=['objective'=>$topic['angle'],'reference_id'=>$topic['sources'][0]['id']];
                if($createKind==='atelier')$createForm['atelier_reference']=cmsAtelierReferenceClean([
                    'version'=>1,'recipeSlug'=>explode(':',$topic['sources'][0]['id'],2)[1]],$catalog);
                $notice='Sujet proposé à partir du catalogue. Vérifiez les variantes et complétez le dossier documentaire ; aucun brouillon ni contenu généré.';
            }catch(Throwable $e){http_response_code(409);$error='Suggestion indisponible ou devenue obsolète. Retournez dans le calendrier pour actualiser les sujets.';}
        }

        if($method==='GET'&&($_GET['dossier_context']??null)==='1'&&count($_GET)===3
            &&($_GET['cid']??null)===$cid){
            try{
                if($creation===null||$createKind!=='culture'||isset($creation['source_binding']))
                    throw new RuntimeException('AI_CONTENT_EVIDENCE_REQUIRED');
                $aiContentInputForm=['objective'=>$creation['angle'],
                    'context'=>cmsCultureEvidenceContext($creation['culture_evidence']??null)];
                $notice='Contexte préparé à partir des faits vérifiés enregistrés. Relisez les seules informations proposées avant toute transmission.';
            }catch(Throwable $e){
                http_response_code(422);$error='Dossier insuffisant ou incompatible : enregistrez deux à quatre faits vérifiés (35 à 450 caractères chacun) et une à trois sources HTTPS publiques sans paramètres. Aucun appel IA.';
            }
        }
        if($method==='POST'&&isset($_POST['export_narrations'])){
            try {
                if(!$auth||$creation===null||$createKind!=='atelier'
                   ||($_POST['export_narrations']??null)!=='1'
                   ||($_POST['creation_id']??null)!==$creation['id'])
                    throw new RuntimeException('NARRATIONS_EXPORT_FORBIDDEN');
                $version=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9999]]);
                // Re-read the actual latest saved revision: never export a browser draft
                // or silently substitute a different version after a concurrent edit.
                $latestSaved=cmsCreationRead($creationDir,$creation['id']);
                if($version===false||!is_array($latestSaved)
                   ||$latestSaved['version']!==$version||$latestSaved!==$creation)
                    throw new RuntimeException('NARRATIONS_EXPORT_STALE');
                $export=cmsAtelierNarrationsExport($latestSaved);
                header('Content-Type: text/plain; charset=UTF-8');
                header('Content-Disposition: attachment; filename="'.$export['filename'].'"');
                header('Content-Length: '.strlen($export['content']));
                header('Cache-Control: no-store, private, max-age=0');
                echo $export['content'];
                exit;
            }catch(Throwable $e){
                http_response_code(409);
                exit('Export des narrations refusé : version modifiée, textes incomplets ou session expirée. '
                    .'Actualisez la fiche puis réessayez. Aucun texte ni MP3 modifié.');
            }
        }
        if($method==='POST'&&isset($_POST['astro_review_action'])){
            try{
                if(!$auth||$creation===null||$createKind!=='atelier'||!$studioSourceCurrent
                    ||$realTtsSettings===null)throw new RuntimeException('ASTRO_REVIEW_DISABLED');
                $version=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9999]]);
                if($version===false||$version!==$creation['version'])
                    throw new RuntimeException('ASTRO_REVIEW_STALE');
                $job=is_string($_POST['tts_job']??null)?$_POST['tts_job']:'';
                $action=is_string($_POST['astro_review_action']??null)
                    ?$_POST['astro_review_action']:'';
                $form=is_array($_POST['astro_review']??null)?$_POST['astro_review']:[];
                $note=is_string($_POST['astro_review_note']??null)
                    ?$_POST['astro_review_note']:'';
                $checked=($_POST['astro_review_confirm']??null)==='1';
                $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canonicalById);
                cmsAssertGuidedCoverage($guides,$canonicalById);
                cmsCoralAstroReviewAction($private,$creation,$job,$action,$form,$note,
                    $checked,$auth,$realTtsSettings,$catalog,$canonicalById,$guides);
                header('Location: ?new=1&cid='.rawurlencode($creation['id'])
                    .'&'.$filtersUrl.'#cms-astro-review',true,303);exit;
            }catch(Throwable $e){
                http_response_code(409);
                $error='Validation Astro refusée : contrôlez le visuel, les droits, les tests réels, le MP3 et la version du brouillon. Aucune publication.';
            }
        }
        if($method==='POST'&&isset($_POST['tts_action'])){
            try{
                $action=is_string($_POST['tts_action'])?$_POST['tts_action']:'';
                if($creation===null||(!$studioSourceCurrent&&$action!=='recover_real_publish'))
                    throw new RuntimeException('TTS_SOURCE');
                $version=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT);
                if($version===false||$version!==$creation['version'])throw new RuntimeException('TTS_VERSION_STALE');
                if($action!=='recover_real_publish'){
                    $guides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canonicalById);
                    cmsAssertGuidedCoverage($guides,$canonicalById);
                }
                $confirm=($_POST['tts_confirm']??null)==='1';
                $checks=is_array($_POST['tts_checks']??null)?$_POST['tts_checks']:[];
                $note=is_string($_POST['tts_note']??null)?$_POST['tts_note']:'';
                $job=is_string($_POST['tts_job']??null)?$_POST['tts_job']:'';
                if(in_array($action,['approve_voice_rights','revoke_voice_rights'],true)){
                    cmsCoralTtsDecision($private,$creation['id'],$version,'voice-rights',$action==='approve_voice_rights'?'approve':'revoke',
                        $checks,$note,$confirm,$auth,$catalog,$canonicalById,$guides);
                }elseif(in_array($action,['generate_real','approve_real_preview','approve_real_audio','revoke_real_audio'],true)){
                    if($realTtsSettings===null||!$auth||!$confirm||$createKind!=='atelier')throw new RuntimeException('REAL_TTS_DISABLED');
                    $sha=is_string($_POST['tts_sha']??null)?$_POST['tts_sha']:'';
                    if($action==='generate_real')cmsCoralRealSpeechStart($private,$creation,$realTtsSettings,$catalog,$canonicalById,$guides);
                    elseif($action==='approve_real_preview')cmsCoralRealSpeechApprovePreview($private,$creation,$job,$sha,$realTtsSettings,$catalog,$canonicalById,$guides);
                    else cmsCoralRealSpeechListeningAction($private,$creation,$job,$sha,
                        $action==='approve_real_audio'?'approve':'revoke',$checks,$note,$confirm,$auth,
                        $realTtsSettings,$catalog,$canonicalById,$guides);
                }elseif(in_array($action,['approve_real_publication','revoke_real_publication'],true)){
                    if($realTtsSettings===null||!$auth||!$confirm)throw new RuntimeException('CORAL_RELEASE_DISABLED');
                    cmsCoralRealSpeechPublicationAction($private,$creation,$job,
                        $action==='approve_real_publication'?'approve':'revoke',
                        $checks,$note,$confirm,$auth,
                        $realTtsSettings,$catalog,$canonicalById,$guides);
                    // The only network dispatch sends the approved no-text
                    // intent to the EXISTING private gateway; it cannot deploy.
                    if($action==='approve_real_publication')
                        cmsCoralRealSpeechStageRelease($private,$creation,$job,
                            $realTtsSettings,$catalog,$canonicalById,$guides);
                }elseif($action==='recover_real_publish'){
                    if(!$auth||!$confirm
                        ||($_POST['publish_restore_confirm']??null)!=='1')
                        throw new RuntimeException('CORAL_RECOVERY_NOT_CONFIRMED');
                    cmsCoralStudioRecover($private,dirname(__DIR__),$job,$creation['id'],
                        $auth,$confirm,$cfg);
                }elseif($action==='publish_real'){
                    if($realTtsSettings===null||!$auth||!$confirm
                        ||($_POST['publish_confirm']??null)!=='1')
                        throw new RuntimeException('CORAL_PUBLISH_NOT_CONFIRMED');
                    $receipt=cmsCoralStudioPublish(
                        $private,dirname(__DIR__),$creation,$job,$auth,$confirm,
                        $cfg,$realTtsSettings,$catalog,$canonicalById,$guides);
                    if(!in_array($receipt['fileCount']??null,[5,9,10],true))
                        throw new RuntimeException('CORAL_PUBLISH_RECEIPT');
                    $_SESSION['coral_published_local']=$job;
                }elseif($action==='stage_real_release'){
                    if($realTtsSettings===null||!$auth||!$confirm)
                        throw new RuntimeException('CORAL_RELEASE_DISABLED');
                    cmsCoralRealSpeechStageRelease($private,$creation,$job,
                        $realTtsSettings,$catalog,$canonicalById,$guides);
                }elseif(in_array($action,['approve_rights','revoke_rights'],true)){
                    cmsCoralTtsDecision($private,$creation['id'],$version,'rights',$action==='approve_rights'?'approve':'revoke',
                        $checks,$note,$confirm,$auth,$catalog,$canonicalById,$guides);
                }else{
                    if($ttsSettings===null)throw new RuntimeException('TTS_DISABLED');
                    if($action==='generate')cmsCoralTtsSubmit($private,$creation['id'],$version,$confirm,$auth,$ttsSettings,$catalog,$canonicalById,$guides);
                    elseif($action==='resume')cmsCoralTtsResume($private,$creation['id'],$version,$job,$confirm,$ttsSettings,$catalog,$canonicalById,$guides);
                    elseif(in_array($action,['approve_audio','revoke_audio'],true))cmsCoralTtsListeningAction($private,$creation['id'],$version,$job,
                        $action==='approve_audio'?'approve':'revoke',$checks,$note,$confirm,$auth,$ttsSettings,$catalog,$canonicalById,$guides);
                    else throw new RuntimeException('TTS_ACTION');
                }
                header('Location: ?new=1&cid='.rawurlencode($creation['id']).'&'.$filtersUrl
                    .(in_array($action,['approve_voice_rights','revoke_voice_rights','generate_real','approve_real_preview','approve_real_audio','revoke_real_audio','approve_real_publication','revoke_real_publication','stage_real_release','publish_real','recover_real_publish'],true)?'#cms-real-tts':'#cms-tts'),true,303);exit;
            }catch(Throwable $e){
                http_response_code(409);$error='Action audio refusée ou accusé incertain. Aucun renvoi automatique : vérifiez le suivi, la version, les droits et les validations. Les anciens MP3 sont conservés.';
            }
        }
        try{$aiSettings=cmsAiBriefSettings($cfg);}catch(Throwable $e){$aiSettings=null;}
        try{$aiContentSettings=cmsAiContentSettings($cfg);}catch(Throwable $e){$aiContentSettings=null;}
        try{$coralSettings=cmsCoralSettings($cfg);}catch(Throwable $e){$coralSettings=null;}
        if($method==='GET'&&isset($_GET['ai_job'])){
            try{
                $aiJobToken=is_string($_GET['ai_job'])?$_GET['ai_job']:'';
                if(!preg_match('/^[0-9a-f]{48}$/D',$aiJobToken)||!isset($_SESSION['ai_content_jobs'][$aiJobToken]))throw new RuntimeException('AI_CONTENT_SESSION');
                $aiJob=&$_SESSION['ai_content_jobs'][$aiJobToken];
                if($aiJob['creation_id']!==$cid||$aiJob['request']['brief']['kind']!==$createKind)throw new RuntimeException('AI_CONTENT_SESSION');
                $createForm=$aiJob['before_form'];
                $done=cmsAiContentAsyncPoll($private,$aiJob,$catalog,$cfg,$canonicalById);
                if($done!==null){
                    $done['before_form']=$aiJob['before_form'];
                    $_SESSION['ai_content_pending'][$done['token']]=$done;
                    unset($_SESSION['ai_content_jobs'][$aiJobToken]);unset($aiJob);
                    header('Location: ?new=1&kind='.rawurlencode($createKind).($cid!==null?'&cid='.rawurlencode($cid):'').'&candidate='.$done['token'],true,303);exit;
                }
            }catch(Throwable $e){
                http_response_code(503);$error='Génération indisponible ou proposition périmée. Aucune nouvelle génération automatique ; votre brouillon reste conservé.';
            }
        }
        // One-button Coral V2: polling only observes the existing C2 job.
        // A GET never resubmits or spends model quota.
        if($method==='GET' && isset($_GET['coral_job'])){
            try{
                $coralJobToken=is_string($_GET['coral_job'])?$_GET['coral_job']:'';
                if($creation===null||$coralSettings===null
                   ||!preg_match('/^[0-9a-f]{48}$/D',$coralJobToken))
                    throw new RuntimeException('CORAL_JOB_MISSING');
                [$coralJob,$proposal]=cmsCoralObserveSaved($private,$coralJobToken,$creation,$coralSettings,$canonicalById,$catalog);
                $_SESSION['coral_jobs'][$coralJobToken]=$coralJob;
                if($proposal!==null){
                    $token=bin2hex(random_bytes(24));
                    if(($coralJob['request']['contract']??null)==='cdc-coral-v2-workshop-request-v1'){
                        // The complete proposal uses the SAME temporary candidate,
                        // shared editable form and explicit append-only save as C2.
                        $_SESSION['ai_content_pending'][$token]=[
                            'token'=>$token,'expires_at'=>time()+1800,'creation_id'=>$creation['id'],
                            'expected_version'=>$creation['version'],'candidate'=>$proposal['candidate'],
                            'metadata'=>$proposal['metadata'],'similar_titles'=>[],
                            'async_job_token'=>$coralJob['token'],
                            'before_form'=>array_merge($creation,$proposal['supplement'])];
                        unset($_SESSION['coral_jobs'][$coralJobToken]);
                        header('Location: ?new=1&cid='.rawurlencode($creation['id']).'&candidate='.$token.'#cms-content',true,303);exit;
                    }
                    $_SESSION['coral_pending']=[$token=>[
                        'creation_id'=>$creation['id'],'creation_version'=>$creation['version'],
                        'expires_at'=>time()+1800,'scripts'=>$proposal
                    ]];
                    unset($_SESSION['coral_jobs'][$coralJobToken]);
                    header('Location: ?new=1&cid='.rawurlencode($creation['id'])
                        .'&coral_candidate='.$token.'#cms-audio',true,303);exit;
                }
            }catch(Throwable $e){
                http_response_code(503);
                $error='Suivi Coral indisponible ou version modifiée. Aucun nouvel appel automatique ; vos fichiers sont conservés.';
            }
        }
        if($method==='GET' && isset($_GET['coral_candidate'])){
            $t=is_string($_GET['coral_candidate'])?$_GET['coral_candidate']:'';
            $pending=$_SESSION['coral_pending'][$t]??null;
            if($creation!==null && $studioSourceCurrent && is_array($pending)
               &&preg_match('/^[a-f0-9]{48}$/D',$t)
               &&($pending['creation_id']??null)===$creation['id']
               &&($pending['creation_version']??null)===$creation['version']
               &&($pending['expires_at']??0)>=time()
               &&($pending['scripts']['bindingDigest']??null)===cmsAtelierScriptSourceDigest(
                 $creation['fields'],$creation['atelier_reference'],$creation['atelier_phase_details'])){
                $coralPending=$pending;
                $createForm['atelier_scripts']=$pending['scripts'];
                $notice='Sept narrations proposées : relisez-les et enregistrez votre nouvelle version privée. Aucun MP3 généré.';
            }else{
                http_response_code(409);
                $error='La proposition a expiré ou sa recette a changé. Aucun ancien texte n’a été modifié.';
            }
        }
        $candidateToken=$_POST['candidate_token']??($_GET['candidate']??'');
        if($candidateToken!==''){
            try{
                $pendingContent=cmsAiContentPending($_SESSION,$candidateToken);
                if($pendingContent['creation_id']!==$cid
                    || $pendingContent['candidate']['kind']!==$createKind)
                    throw new RuntimeException('AI_CONTENT_SESSION');
                if($method!=='POST'){
                    $candidate=$pendingContent['candidate'];
                    foreach(['title','angle','summary','research_note','fields'] as $field)
                        $createForm[$field]=$candidate[$field];
                    $createForm['state']='draft';
                    // The human-only Astro recipe profile belongs to the form snapshot,
                    // never to the model response; preserve it across PRG.
                    if($createKind==='recette')
                        $createForm['recipe_astro']=$pendingContent['before_form']['recipe_astro']??null;
                    if($createKind==='recette')
                        $createForm['recipe_astro_details']=$pendingContent['before_form']['recipe_astro_details']??null;
                    if($createKind==='culture')
                        $createForm['culture_evidence']=$pendingContent['before_form']['culture_evidence']??null;
                    if($createKind==='technique')
                        $createForm['technique_links']=$pendingContent['before_form']['technique_links']??null;
                    if($createKind==='atelier')
                        $createForm['atelier_reference']=$pendingContent['before_form']['atelier_reference']??null;
                    if($createKind==='atelier')
                        $createForm['atelier_phase_details']=$pendingContent['before_form']['atelier_phase_details']??null;
                    if($createKind==='atelier')
                        $createForm['atelier_scripts']=$pendingContent['before_form']['atelier_scripts']??null;
                    $createForm['visual_references']=$pendingContent['before_form']['visual_references']??null;
                    // Keep an explicit human planning date; the model cannot set one.
                    $createForm['target_date']=$pendingContent['before_form']['target_date']??'';
                }
            }catch(Throwable $e){
                $pendingContent=null;http_response_code(409);
                $error='Proposition temporaire indisponible ou expirée. Le brouillon enregistré reste conservé.';
            }
        }
        if($method==='POST' && isset($_POST['coral_prepare'])){
            try{
                // Only the sole explicitly submitted action is allowed to call the
                // model. The browser's unsaved fields are NEVER transmitted.
                $competing=['coral_prepare','create_save','review_action','culinary_action',
                    'ai_brief_generate','ai_content_generate','ai_content_discard',
                    'visual_action','studio_transition','save'];
                if(count(array_intersect($competing,array_keys($_POST)))!==1
                   ||$creation===null||$createKind!=='atelier'
                   ||!$studioSourceCurrent||$coralSettings===null)
                    throw new RuntimeException('CORAL_DISABLED');
                $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9998]]);
                if($expected===false||$expected!==$creation['version'])
                    throw new RuntimeException('CORAL_STALE');
                $intent=$_POST['coral_intent']??null;
                if(!is_string($intent)||!is_string($_SESSION['coral_intent']??null)
                  ||!hash_equals($_SESSION['coral_intent'],$intent))
                    throw new RuntimeException('CORAL_INTENT');
                unset($_SESSION['coral_intent']); // consumed even on model failure
                foreach(($_SESSION['coral_jobs']??[]) as $jobToken=>$pastJob)
                    if(!is_array($pastJob)||($pastJob['expires_at']??0)<time()
                        ||($pastJob['status']??'')==='failed')
                        unset($_SESSION['coral_jobs'][$jobToken]);
                if(count($_SESSION['coral_jobs']??[])>=2)
                    throw new RuntimeException('CORAL_BUSY');
                $feed=cmsGetGuidedFields();
                if(!is_array($feed))throw new RuntimeException('CORAL_REFERENCE');
                $guides=cmsGuidedSourceList($feed,$canonicalById);
                cmsAssertGuidedCoverage($guides,$canonicalById);
                $job=cmsCoralStart($creation,$catalog,$canonicalById,$guides,
                    $private,$coralSettings,is_array($_POST['coral_sources']??null)?$_POST['coral_sources']:null);
                $_SESSION['coral_jobs'][$job['token']]=$job;
                header('Location: ?new=1&cid='.rawurlencode($creation['id'])
                    .'&coral_job='.$job['token'].'#cms-audio',true,303);exit;
            }catch(Throwable $e){
                http_response_code(in_array($e->getMessage(),
                    ['CORAL_STALE','CORAL_SCRIPT_EXISTS','CORAL_INTENT'],true)?409:503);
                $error='Préparation des narrations non lancée : enregistrez l’atelier et ses six phases, vérifiez sa recette et le moteur. Les scripts et MP3 existants sont conservés.';
            }
        }
        if($method==='POST' && isset($_POST['culinary_action'])){
            try{
                if(!$studioSourceCurrent)throw new RuntimeException('STUDIO_SOURCE_STALE');
                if($creation===null || $createKind!=='atelier'
                    || count(array_intersect(['culinary_action','review_action',
                        'create_save','ai_brief_generate','ai_content_generate',
                        'ai_content_discard'],array_keys($_POST)))!==1)
                    throw new InvalidArgumentException('ATELIER_CULINARY_INPUT');
                $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9998]]);
                if($expected===false || $canonicalById===[])
                    throw new InvalidArgumentException('ATELIER_CULINARY_INPUT');
                $guidedPayload=cmsGetGuidedFields();
                if(!is_array($guidedPayload))
                    throw new RuntimeException('ATELIER_CULINARY_UNAVAILABLE');
                $guidedCulinary=cmsGuidedSourceList($guidedPayload,$canonicalById);
                cmsAssertGuidedCoverage($guidedCulinary,$canonicalById);
                $action=is_string($_POST['culinary_action']??null)
                    ?$_POST['culinary_action']:'';
                cmsAtelierCulinaryAction($private,$creation['id'],$expected,
                    $action,$_POST['culinary_checks']??[],
                    $_POST['culinary_note']??null,
                    ($_POST['culinary_confirm']??null)==='1',
                    $auth,$catalog,$canonicalById,$guidedCulinary);
                header('Location: ?new=1&cid='.rawurlencode($creation['id'])
                    .'&'.$filtersUrl.'&recipe_audit=1&culinary_saved=1#canonical-review',true,303);
                exit;
            }catch(Throwable $e){
                $conflict=in_array($e->getMessage(),[
                    'ATELIER_CULINARY_CONFLICT','ATELIER_CULINARY_ALREADY_SET','STUDIO_SOURCE_STALE'],true);
                http_response_code($conflict?409:422);
                $error=$conflict
                    ?'La recette ou la version du brouillon a changé : rechargez la comparaison.'
                    :'Décision culinaire non enregistrée. Vérifiez la recette complète, les quatre confirmations et votre note.';
            }
        }
        if($method==='POST' && isset($_POST['final_review_action'])){
            try{
                if(!$studioSourceCurrent||$creation===null||$createKind!=='atelier'
                    ||count(array_intersect(['final_review_action','culinary_action','review_action',
                        'create_save','ai_content_generate','ai_content_discard','tts_action','visual_action'],
                        array_keys($_POST)))!==1)
                    throw new InvalidArgumentException('CORAL_FINAL_INPUT');
                $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9998]]);
                if($expected===false||$canonicalById===[])
                    throw new RuntimeException('CORAL_FINAL_SOURCE');
                $feed=cmsGetGuidedFields();
                if(!is_array($feed))throw new RuntimeException('CORAL_FINAL_SOURCE');
                $guides=cmsGuidedSourceList($feed,$canonicalById);
                cmsAssertGuidedCoverage($guides,$canonicalById);
                $action=is_string($_POST['final_review_action']??null)?$_POST['final_review_action']:'';
                $sources=[];
                if($action==='approve')foreach([0,1] as $i)$sources[]=[
                    'title'=>$_POST['final_source'][$i]['title']??null,
                    'url'=>$_POST['final_source'][$i]['url']??null,
                    'note'=>$_POST['final_source'][$i]['note']??null];
                cmsCoralFinalAction($private,$creation['id'],$expected,$action,$sources,
                    $_POST['final_note']??null,($_POST['final_confirm']??null)==='1',
                    $auth,$catalog,$canonicalById,$guides,
                    PHP_SAPI==='cli-server' && getenv('CORAL_FINAL_SOURCE_FIXTURE')==='1'
                        && is_callable($cfg['editorial_final_source_fetch']??null)
                        ?$cfg['editorial_final_source_fetch']:null);
                header('Location: ?new=1&cid='.rawurlencode($creation['id'])
                    .'&'.$filtersUrl.'&final_audit=1&final_saved=1#final-review',true,303);exit;
            }catch(Throwable $e){
                http_response_code(in_array($e->getMessage(),['CORAL_FINAL_VERSION_STALE','CORAL_FINAL_ALREADY_SET'],true)?409:422);
                $error='Visa final refusé : corrigez les incohérences, confirmez les deux sources externes distinctes et vérifiez les sept textes ainsi que la revue culinaire. Aucun MP3 lancé.';
            }
        }
        if($method==='POST' && isset($_POST['correction_action'])){
            try{
                if(!$studioSourceCurrent||$creation===null||$createKind!=='atelier'
                    ||count(array_intersect(['correction_action','final_review_action','culinary_action',
                        'review_action','create_save','ai_content_generate','tts_action','visual_action'],
                        array_keys($_POST)))!==1)throw new InvalidArgumentException('CORAL_CORRECTION_INPUT');
                $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9998]]);
                if($expected===false||$canonicalById===[])throw new RuntimeException('CORAL_CORRECTION_SOURCE');
                $feed=cmsGetGuidedFields();if(!is_array($feed))throw new RuntimeException('CORAL_CORRECTION_SOURCE');
                $guides=cmsGuidedSourceList($feed,$canonicalById);
                cmsAssertGuidedCoverage($guides,$canonicalById);
                cmsCoralFinalCorrection($private,$creation['id'],$expected,
                    (string)($_POST['correction_code']??''),
                    ($_POST['correction_chapter']??'')===''?null:(string)$_POST['correction_chapter'],
                    (string)($_POST['correction_passage']??''),
                    (string)($_POST['correction_action']??''),
                    $_POST['correction_replacement']??null,$_POST['correction_note']??null,
                    ($_POST['correction_confirm']??null)==='1',$auth,$catalog,$canonicalById,$guides);
                header('Location: ?new=1&cid='.rawurlencode($creation['id'])
                    .'&'.$filtersUrl.'&final_audit=1&correction_saved=1#final-review',true,303);exit;
            }catch(Throwable $e){
                http_response_code(in_array($e->getMessage(),['CORAL_CORRECTION_STALE','CREATION_CONFLICT'],true)?409:422);
                $error='Correction refusée : rechargez la version, comparez le passage et vérifiez votre décision. Aucun contenu publié.';
            }
        }
        if($method==='POST' && isset($_POST['review_action'])){
            try{
                if(!$studioSourceCurrent)throw new RuntimeException('STUDIO_SOURCE_STALE');
                if($creation===null||$createKind!=='atelier'
                    ||count(array_intersect(['review_action','create_save',
                        'ai_brief_generate','ai_content_generate','ai_content_discard',
                        'culinary_action'],
                        array_keys($_POST)))!==1)
                    throw new InvalidArgumentException('ATELIER_VISA_INPUT');
                $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                    ['options'=>['min_range'=>1,'max_range'=>9998]]);
                if($expected===false)throw new InvalidArgumentException('ATELIER_VISA_INPUT');
                cmsAtelierVisaAction($private,$creation['id'],$expected,
                    is_string($_POST['review_chapter']??null)?$_POST['review_chapter']:'',
                    is_string($_POST['review_action']??null)?$_POST['review_action']:'',
                    ($_POST['review_confirm']??null)==='1',$auth,$catalog);
                header('Location: ?new=1&cid='.rawurlencode($creation['id'])
                    .'&'.$filtersUrl.'&visa_saved=1&visa_chapter='.rawurlencode((string)$_POST['review_chapter']).'#cms-human-visas',true,303);
                exit;
            }catch(Throwable $e){
                $conflict=in_array($e->getMessage(),
                    ['ATELIER_VISA_CONFLICT','ATELIER_VISA_ALREADY_SET','STUDIO_SOURCE_STALE'],true);
                http_response_code($conflict?409:422);
                $error=$conflict
                    ?'La version ou le visa a changé. Rechargez la fiche pour vérifier l’état actuel.'
                    :'Visa non enregistré. Vérifiez la confirmation et la complétude des sept scripts enregistrés.';
            }
        }
        if($method==='POST' && !isset($_POST['review_action'])
            && !isset($_POST['culinary_action'])
            && (isset($_POST['ai_content_generate'])||isset($_POST['ai_content_discard']))){
            $contentPosted=cmsCreationPosted($_POST);
            $createForm=$contentPosted;
            foreach(['objective','context','reference_id'] as $field)
                $aiContentInputForm[$field]=is_string($_POST[$field]??null)
                    && strlen($_POST[$field])<=8000?$_POST[$field]:'';
            try{
                $actions=array_intersect(['ai_content_generate','ai_content_discard','ai_brief_generate','create_save'],array_keys($_POST));
                if(isset($creation['source_binding']))throw new RuntimeException('AI_CONTENT_UNAVAILABLE');
                if(count($actions)!==1)throw new InvalidArgumentException('AI_CONTENT_INPUT');
                if(isset($_POST['ai_content_discard'])){
                    $pending=cmsAiContentPending($_SESSION,$candidateToken);
                    if($pending['creation_id']!==$cid)throw new RuntimeException('AI_CONTENT_SESSION');
                    $createForm=$pending['before_form'];
                    unset($_SESSION['ai_content_pending'][$pending['token']]);
                    $pendingContent=null;$candidateToken='';
                    $notice='Proposition écartée ; votre saisie précédente est restaurée.';
                }else{
                    if($candidateToken!=='' || (($_POST['creation_id']??'')!==''&&$creation===null))
                        throw new InvalidArgumentException('AI_CONTENT_INPUT');
                    cmsAiContentIntent($_SESSION,$_POST['ai_content_request_token']??null);
                    cmsAiContentSessionRoom($_SESSION);
                    if($aiContentSettings===null)throw new RuntimeException('AI_CONTENT_UNAVAILABLE');
                    $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                        ['options'=>['min_range'=>0,'max_range'=>9998]]);
                    if($expected===false)throw new InvalidArgumentException('AI_CONTENT_INPUT');
                    $createExpected=$expected;
                    // Validate the local form snapshot before calling; it is NOT sent.
                    cmsCreationCleanFields($createKind,$contentPosted['fields']);
                    if(strlen(json_encode($contentPosted,JSON_THROW_ON_ERROR))>100000)
                        throw new InvalidArgumentException('AI_CONTENT_INPUT');
                    $guidedFeed=cmsGetGuidedFields();
                    if(!is_array($guidedFeed))throw new RuntimeException('AI_CONTENT_REFERENCE');
                    $contentGuides=cmsGuidedSourceList($guidedFeed,$canonicalById);
                    cmsAssertGuidedCoverage($contentGuides,$canonicalById);
                    $raw=[];
                    foreach(['kind','title','angle','objective','context','reference_id','semantic_review','transmission_review'] as $field)
                        $raw[$field]=$_POST[$field]??'';
                    if(($aiContentSettings['mode']??'sync')==='async'){
                        $job=cmsAiContentAsyncStart($private,$raw,$catalog,$cfg,$canonicalById,$contentGuides,$cid,$expected);
                        $job['before_form']=$contentPosted;$_SESSION['ai_content_jobs'][$job['token']]=$job;
                        header('Location: ?new=1&kind='.rawurlencode($createKind).($cid!==null?'&cid='.rawurlencode($cid):'').'&ai_job='.$job['token'],true,303);exit;
                    }
                    $pending=cmsAiContentGenerate($private,$raw,$catalog,$cfg,
                        $canonicalById,$contentGuides,$cid,$expected);
                    $pending['before_form']=$contentPosted;
                    $_SESSION['ai_content_pending'][$pending['token']]=$pending;
                    // Post/Redirect/Get prevents refresh from repeating a paid request.
                    header('Location: ?new=1&kind='.rawurlencode($createKind)
                        .($cid!==null?'&cid='.rawurlencode($cid):'')
                        .'&candidate='.$pending['token'],true,303);exit;
                }
            }catch(Throwable $e){
                $code=$e->getMessage();
                http_response_code($code==='AI_BRIEF_LIMIT'?429:
                    ($e instanceof InvalidArgumentException?422:503));
                $error=match($code){
                    'CREATION_DUPLICATE'=>'Ce sujet existe déjà : choisissez un autre angle ou enrichissez la fiche existante.',
                    'AI_BRIEF_LIMIT'=>'Limite de demandes atteinte. Votre saisie est conservée ; aucun nouvel appel automatique.',
                    'CREATION_CONFLICT'=>'Le brief a changé pendant la préparation. Votre saisie est conservée ; comparez les versions.',
                    'AI_CONTENT_RIGHTS_REQUIRED'=>'Confirmez le droit de transmettre les seules informations du brief.',
                    'AI_CONTENT_EVIDENCE_REQUIRED'=>'Pour ce Carnet, renseignez les lignes Sources : et Faits autorisés : dans le contexte avant de générer.',
                    'AI_BRIEF_REVIEW_REQUIRED'=>'Vérifiez les doublons, variantes et intentions avant la génération.',
                    'AI_CONTENT_SESSION_FULL'=>'Trois propositions sont déjà en attente. Enregistrez ou écartez-en une avant de générer.',
                    default=>'Proposition indisponible ou demande invalide. Votre saisie est conservée. Aucun nouvel appel automatique ; la création manuelle reste disponible.'
                };
            }
        }
        if($method==='POST' && isset($_POST['ai_brief_generate'])
            && !isset($_POST['review_action']) && !isset($_POST['culinary_action'])){
            $aiPosted=[];
            foreach(['kind','title','angle','objective','context','reference_id','semantic_review'] as $field)
                $aiPosted[$field]=$_POST[$field]??'';
            foreach(['title'=>180,'angle'=>700,'objective'=>700,'context'=>2000,
                'reference_id'=>115] as $field=>$max)
                $aiInputForm[$field]=is_string($aiPosted[$field])
                    && strlen($aiPosted[$field])<=$max*4?$aiPosted[$field]:'';
            try{
                if($creation!==null || ($_POST['creation_id']??'')!==''
                    || isset($_POST['create_save'])||isset($_POST['ai_content_generate'])||isset($_POST['ai_content_discard']))
                    throw new InvalidArgumentException('AI_BRIEF_INPUT');
                $saved=cmsAiBriefGenerate($private,$aiPosted,$catalog,$cfg);
                header('Location: ?new=1&cid='.rawurlencode($saved['id'])
                    .'&saved_new=1',true,303);
                exit;
            }catch(InvalidArgumentException $e){
                http_response_code(422);
                $error=match($e->getMessage()){
                    'CREATION_DUPLICATE'=>'Ce sujet existe déjà dans cette catégorie. Enrichissez la fiche existante ou choisissez un autre sujet.',
                    'AI_BRIEF_REVIEW_REQUIRED'=>'Vérifiez les sujets existants, les variantes et l’angle éditorial avant de demander un brief.',
                    'AI_BRIEF_REFERENCE'=>'Choisissez une référence publiée valide ; un atelier doit partir d’une recette.',
                    default=>'Brief invalide : vérifiez le sujet, l’angle et l’objectif.'
                };
            }catch(Throwable $e){
                $limited=$e->getMessage()==='AI_BRIEF_LIMIT';
                http_response_code($limited?429:503);
                $error=$limited?'Limite de demandes atteinte. Réessayez plus tard.'
                    :'Le brief IA n’a pas été enregistré. Vérifiez les projets avant toute nouvelle tentative ; la création manuelle reste disponible.';
            }
        }
        if($method==='POST' && isset($_POST['create_save']) && !isset($_POST['ai_brief_generate'])
            && !isset($_POST['ai_content_generate']) && !isset($_POST['ai_content_discard'])
            && !isset($_POST['review_action']) && !isset($_POST['culinary_action'])){
            $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                ['options'=>['min_range'=>0,'max_range'=>9998]]);
            if($expected===false){http_response_code(422);$error='Version invalide.';}
            else{
                $createExpected=$expected;
                try{
                    $posted=[
                        'kind'=>$_POST['kind']??null,
                        'title'=>$_POST['title']??null,
                        'angle'=>$_POST['angle']??null,
                        'summary'=>$_POST['summary']??null,
                        'research_note'=>$_POST['research_note']??null,
                        'target_date'=>$_POST['target_date']??null,
                        'state'=>$_POST['state']??null,
                        'fields'=>$_POST['fields']??null,
                        'recipe_astro'=>$_POST['recipe_astro']??null,
                        'recipe_astro_details'=>$_POST['recipe_astro_details']??null,
                        'culture_evidence'=>$_POST['culture_evidence']??null,
                        'visual_references'=>$_POST['visual_references']??null,
                        'technique_links'=>$_POST['technique_links']??null,
                        'atelier_reference'=>$_POST['atelier_reference']??null,
                        'atelier_phase_details'=>$_POST['atelier_phase_details']??null,
                        'atelier_scripts'=>$_POST['atelier_scripts']??null
                    ];
                    if(array_key_exists('source_binding',$_POST))
                        throw new InvalidArgumentException('STUDIO_BINDING_SERVER_ONLY');
                    if($candidateToken!==''){
                        $pending=cmsAiContentPending($_SESSION,$candidateToken);
                        $saved=cmsAiContentSave($private,$posted,$catalog,$expected,$cid,$pending,$canonicalById);
                        unset($_SESSION['ai_content_pending'][$pending['token']]);
                    }else $saved=cmsCreationSave($private,$posted,$catalog,$expected,$cid,
                        null,null,null,$canonicalById);
                    unset($_SESSION['coral_pending']); // the reviewed proposal was saved, or another draft superseded it
                    header('Location: ?new=1&cid='.rawurlencode($saved['id'])
                        .'&'.$filtersUrl.'&saved_new=1',true,303);
                    exit;
                }catch(InvalidArgumentException $e){
                    http_response_code(422);
                    $error=$e->getMessage()==='CREATION_DUPLICATE'
                        ?'Cette catégorie possède déjà une fiche ou un projet avec le même titre ou identifiant.'
                        :($e->getMessage()==='CREATION_INCOMPLETE'
                            ?'Complétez les champs et les sections avant de demander la relecture.'
                            :'Saisie invalide : vérifiez le titre, la date et les champs.');
                    $createForm=$posted;
                }catch(Throwable $e){
                    http_response_code(409);
                    $error='Brouillon non enregistré : proposition expirée, référence modifiée, version dépassée ou stockage indisponible. Votre saisie est conservée ; comparez la dernière version avant de recharger.';
                    $createForm=$posted;
                }
            }
        }
        $_SESSION['ai_content_intent']=bin2hex(random_bytes(24));
        $_SESSION['coral_intent']=bin2hex(random_bytes(24));
        if($creation){
            $requested=filter_var($_GET['revision']??null,FILTER_VALIDATE_INT,
                ['options'=>['min_range'=>1,'max_range'=>9999]]);
            if($requested!==false)
                $createVersion=cmsCreationRead($creationDir,$creation['id'],$requested);
        }
    }
    // Source identity -> last private proposal, never the social status.
    try{
        foreach($catalog as $src){
            $revisions=cmsVersions($dir,$src['id']);
            if($revisions)$latestById[$src['id']]=cmsReadVersion($dir,$src['id'],$revisions[0]);
        }
    }catch(Throwable $e){cmsUnavailable();}
    // The feed is authoritative; unknown or removed IDs cannot be edited.
    $id=cmsId($_POST['source_id']??($_GET['id']??null));
    if($id!==null && isset($catalog[$id]))$selected=$catalog[$id];
    if($selected)$selectedCanonical=$canonicalById[$selected['id']]??null;
    if($selected && in_array($selected['kind'],['atelier','culture'],true)){
        try{$studioLinked=cmsStudioLinkedDraft($creations,$selected['id']);}
        catch(Throwable $e){cmsUnavailable();}
        if($studioLinked!==null && !$newMode && $method==='GET'
            && !isset($_GET['history'])){
            header('Location: ?new=1&cid='.rawurlencode($studioLinked['id']).'&'.$filtersUrl,true,303);exit;
        }
    }
    if($selected && $selectedCanonical){
        try{
            $feed=cmsGetGuidedFields();
            if(is_array($feed)){
                $guides=cmsGuidedSourceList($feed,$canonicalById);
                cmsAssertGuidedCoverage($guides,$canonicalById);
                $guidedSelected=$guides[$selected['id']]??null;
            }
        }catch(Throwable $e){$guidedSelected=null;$guidedContractError=true;}
    }

    $guidedEditable=$guidedSelected!==null && ($guidedSelected['editable']??false)===true;
    if($guidedEditable){
        $guidedValues=$guidedSelected['fields'];
        if(isset($latestById[$selected['id']]['structure'])
           && is_array($latestById[$selected['id']]['structure'])){
            $patch=$latestById[$selected['id']]['structure'];
            $compatible=true;
            foreach($guidedValues as $key=>$value){
                if(!array_key_exists($key,$patch)
                   || (is_array($value) && (!is_array($patch[$key])
                   || count($patch[$key])!==count($value)))){$compatible=false;break;}
            }
            if($compatible)$guidedValues=array_replace($guidedValues,$patch);
            else $guidedEditable=false; // legacy partial JSON stays editable in advanced mode.
        }
    }
    $editorMode=$guidedEditable && ($_GET['mode']??'')!=='json'?'guided':'json';
    if($method==='POST' && isset($_POST['studio_transition'])){
        try{
            $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                ['options'=>['min_range'=>0,'max_range'=>9998]]);
            if(!$selected||!$selectedCanonical||!$guidedSelected||$expected===false
                ||$studioLinked!==null||($_POST['transition_confirm']??null)!=='1'
                ||($_POST['source_fingerprint']??null)!==$selected['fingerprint']
                ||($_POST['canonical_fingerprint']??null)!==$selectedCanonical['fingerprint'])
                throw new RuntimeException('STUDIO_TRANSITION_BLOCKED');
            $saved=cmsStudioTransition($private,$selected,$catalog,$canonicalById,$guidedSelected,$expected);
            header('Location: ?new=1&cid='.rawurlencode($saved['id']).'&'.$filtersUrl.'&saved_new=1',true,303);exit;
        }catch(Throwable $e){
            http_response_code(409);
            $error='Transition non enregistrée : vérifiez la confirmation, la version et les sources actuelles. Les versions historiques sont conservées.';
        }
    }
    // Protected export of an already reviewed, immutable draft. No mutation.
    if($method==='POST' && isset($_POST['export_review'])){
        try {
            if(!$selected || !$selectedCanonical
                || !is_string($_POST['source_fingerprint']??null)
                || !hash_equals($selected['fingerprint'],$_POST['source_fingerprint'])
                || !is_string($_POST['canonical_fingerprint']??null)
                || !hash_equals($selectedCanonical['fingerprint'],$_POST['canonical_fingerprint']))
                throw new RuntimeException('REVIEW_EXPORT_BLOCKED');
            $versionsNow=cmsVersions($dir,$selected['id']);
            $latestVersion=$versionsNow[0]??0;
            $requestedVersion=filter_var($_POST['export_version']??null,FILTER_VALIDATE_INT,
                ['options'=>['min_range'=>1,'max_range'=>9999]]);
            if($requestedVersion===false || $requestedVersion!==$latestVersion)
                throw new RuntimeException('REVIEW_VERSION_STALE');
            $approvedDraft=cmsReadVersion($dir,$selected['id'],$latestVersion);
            if(!is_array($approvedDraft))throw new RuntimeException('REVIEW_MISSING');
            $request=cmsBuildReviewedRecipeRequest(
                $selected,$selectedCanonical,$approvedDraft,$latestVersion);
            $json=json_encode($request,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES
                |JSON_PRETTY_PRINT|JSON_THROW_ON_ERROR)."\n";
            $slug=substr($selected['id'],strlen('recette:'));
            header('Content-Type: application/json; charset=UTF-8');
            header('Content-Disposition: attachment; filename="cms-recipe-'
                .$slug.'-v'.$latestVersion.'.json"');
            header('Cache-Control: no-store, private, max-age=0');
            echo $json;
            exit;
        }catch(Throwable $e){
            http_response_code(409);
            $error='Export refusé : version non validée, ancienne ou différente de la recette actuelle.';
        }
    }
    if($method==='POST' && isset($_POST['save'])){
        if(!$selected){http_response_code(422);$error='Contenu inexistant dans le catalogue.';}
        else {
            $expected=filter_var($_POST['expected_version']??null,FILTER_VALIDATE_INT,
                ['options'=>['min_range'=>0,'max_range'=>9998]]);
            if($expected===false){http_response_code(422);$error='Version du brouillon invalide.';}
            else {
                try{
                    $incomingStructure=($_POST['editor_mode']??'json')==='guided'
                        ?cmsBuildGuidedPatch($guidedSelected??[],$_POST['guided']??null)
                        :($_POST['structure_json']??'');
                    cmsSave($private,$selected,[
                        'title'=>$_POST['title']??null,
                        'summary'=>$_POST['summary']??null,
                        'editorial_text'=>$_POST['editorial_text']??null,
                        'editor_note'=>$_POST['editor_note']??null,
                        'state'=>$_POST['state']??null,
                        'structure_json'=>$incomingStructure
                    ],$expected,(string)($_POST['source_fingerprint']??''),$selectedCanonical,
                       is_string($_POST['canonical_fingerprint']??null)
                         ?$_POST['canonical_fingerprint']:null);
                    header('Location: ?id='.rawurlencode($id).'&'.$filtersUrl.'&saved=1',true,303);exit;
                }catch(InvalidArgumentException $e){
                    http_response_code(422);$error=str_starts_with($e->getMessage(),'STRUCTURE_')
                        ?'Structure invalide : vérifiez le JSON, le schéma 1 et les champs autorisés pour cette catégorie.'
                        :'Champs manquants ou trop longs.';
                    if(($_POST['editor_mode']??'')==='guided'
                       && isset($_POST['guided']) && is_array($_POST['guided']))
                        $guidedValues=$_POST['guided'];
                }catch(RuntimeException $e){
                    http_response_code(409);$error='Brouillon non enregistré : version dépassée, contenu source modifié ou stockage indisponible. Rechargez la page.';
                }
            }
        }
    }
    if($selected){
        try{
            $versions=cmsVersions($dir,$selected['id']);
            $latest=$versions ? cmsReadVersion($dir,$selected['id'],$versions[0]):null;
            $staleDraft=$latest && !hash_equals(
                $latest['source_fingerprint'],$selected['fingerprint']);
            if($latest && is_array($latest['structure']??null)
                && ($latest['canonical_fingerprint']??null)!==($selectedCanonical['fingerprint']??null))
                $staleDraft=true;
            $requested=filter_var($_GET['revision']??null,FILTER_VALIDATE_INT,
                ['options'=>['min_range'=>1,'max_range'=>9999]]);
            $display=($requested!==false && in_array($requested,$versions,true))
                ? cmsReadVersion($dir,$selected['id'],$requested):$latest;
        }catch(Throwable $e){cmsUnavailable();}
    }
}
$kindLabels=['recette'=>'Recette','culture'=>'Carnet','atelier'=>'Atelier',
    'ingredient'=>'Ingrédient','technique'=>'Technique'];
if($auth){
    try{$latestById=cmsStudioCatalogDrafts($latestById,$creations,$catalog,$canonicalById);}
    catch(Throwable $e){cmsUnavailable();}
}
$visualSettings=null;$visualLatest=null;$visualDisplay=null;$visualApproved=false;$visualInput=[];$visualSelected=null;
if($auth&&$newMode){
    try{$visualSettings=cmsVisualSettings($cfg);}catch(Throwable $e){$visualSettings=null;}
    $visualInput=['description'=>is_string($_POST['visual_description']??null)?$_POST['visual_description']:'',
        'rights'=>is_string($_POST['visual_rights']??null)?$_POST['visual_rights']:'',
        'medium'=>is_string($_POST['visual_medium']??null)?$_POST['visual_medium']:'ai_illustration'];
    if($method!=='POST')$visualInput=[];
    if($creation!==null){
        try{
            $visualDir=$private.'/editorial-visuals/'.$creation['id'];
            if(is_dir($visualDir)){
                $visualDir=cmsVisualDirectory($private,$creation['id']);
                $visualLatest=cmsVisualLatest($visualDir,$creation['id']);$visualDisplay=$visualLatest;
                if($visualDisplay!==null)$visualApproved=cmsVisualApproved($visualDir,$visualDisplay,$creation);
            }
            if($method==='POST'&&isset($_POST['visual_action'])){
                if(!$studioSourceCurrent||(string)($_POST['expected_version']??'')!==(string)$creation['version'])throw new RuntimeException('VISUAL_DRAFT_STALE');
                $version=filter_var($_POST['visual_expected']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>9999]]);
                if($version===false)throw new InvalidArgumentException('VISUAL_ID');
                if($_POST['visual_action']==='generate'){
                    if($visualSettings===null)throw new RuntimeException('VISUAL_UNAVAILABLE');
                    cmsVisualIntent($_SESSION,$_POST['visual_request_token']??null);
                    cmsVisualGenerate($private,$creation,['description'=>$visualInput['description'],'rights'=>$visualInput['rights'],
                        'medium'=>$visualInput['medium'],'transmit_confirm'=>$_POST['visual_transmit_confirm']??null],$visualSettings,$version);
                }elseif($_POST['visual_action']==='approve'){
                    $chosen=filter_var($_POST['visual_version']??$version,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>9999]]);
                    if($chosen===false)throw new InvalidArgumentException('VISUAL_ID');
                    cmsVisualApprove($private,$creation,$chosen,$visualInput['rights'],($_POST['visual_review_confirm']??null)==='1',$version);
                }elseif($_POST['visual_action']==='select'){
                    $chosen=filter_var($_POST['visual_version']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>9999]]);
                    if($chosen===false)throw new InvalidArgumentException('VISUAL_ID');
                    cmsVisualSelect($private,$creation,$chosen,$version);
                }else throw new InvalidArgumentException('VISUAL_ACTION');
                header('Location: ?new=1&cid='.rawurlencode($creation['id']).'&'.$filtersUrl.'&visual_saved=1#cms-media',true,303);exit;
            }
            if(is_dir($visualDir)){
                $visualDir=cmsVisualDirectory($private,$creation['id']);
                $visualLatest=cmsVisualLatest($visualDir,$creation['id']);$visualDisplay=$visualLatest;
                if(isset($_GET['visual_version'])){
                    $version=filter_var($_GET['visual_version'],FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>9999]]);
                    if($version===false)throw new InvalidArgumentException('VISUAL_ID');
                    $visualDisplay=cmsVisualRead($visualDir,$creation['id'],$version);
                }
                if($visualDisplay!==null)$visualApproved=cmsVisualApproved($visualDir,$visualDisplay,$creation);
                $visualSelected=cmsVisualSelected($visualDir,$creation);
            }
        }catch(Throwable $e){
            if(isset($_GET['visual_file'])){http_response_code(404);exit('Visuel privé indisponible.');}
            http_response_code($method==='POST'?422:503);
            $error='Visuel non enregistré : vérifiez le fournisseur, le quota, la demande et la version du brouillon. Aucune relance automatique.';
        }
    }elseif($method==='POST'&&isset($_POST['visual_action'])){http_response_code(422);$error='Enregistrez d’abord le contenu avant de préparer son visuel.';}
}
if($auth&&$newMode&&!isset($_SESSION['visual_intent']))$_SESSION['visual_intent']=bin2hex(random_bytes(24));
$shown=$auth?cmsFilterCatalog($catalog,$latestById,$kind,$q,$status):[];
// Build a read-only preview ONLY from a saved draft and verified public model.
// A missing schema, stale source, or unsupported identity never degrades to a fake page.
$visualPreview=null;$visualReason='';
if($auth && $newMode && $creation!==null){
    $visualReason='Cette nouvelle page n’a pas encore de gabarit public. Son aperçu de contenu reste disponible ci-dessous ; une conversion Astro vérifiée est nécessaire.';
    if(isset($creation['source_binding']) && $creation['kind']==='atelier'){
        $visualReason='Aperçu dans le gabarit public indisponible : identité, empreinte ou modèle à vérifier.';
        if($studioSourceCurrent && $studioBoundSource){
            try{
                $allGuided=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canonicalById);
                $reference=$allGuided[$studioBoundSource['id']]??null;
                $route=cmsStudioVisualRoute($studioBoundSource);
                if(!$reference || $reference['model']!=='cookingWorkshopGuides'
                    || $route===null)throw new RuntimeException('VISUAL_LINK');
                $patch=cmsStudioVisualLinkedFields($reference['fields'],$creation['fields']??[]);
                $changes=cmsStudioVisualChanges($reference['fields'],$patch);
                if($creation['title']!==$studioBoundSource['title'])
                    $changes[]=['path'=>'title','from'=>$studioBoundSource['title'],'to'=>$creation['title']];
                $visualPreview=['route'=>$route,'changes'=>$changes];
                $visualReason='';
            }catch(Throwable $e){$visualReason='Aperçu fidèle indisponible : des champs ne correspondent pas au modèle public. Aucun changement n’est appliqué à la page.';}
        }
    }
}elseif($auth && $selected!==null && $display!==null){
    $visualReason='Aperçu public indisponible : aucune structure enregistrée et vérifiable pour cette version.';
    if(!$staleDraft && $guidedSelected && $selectedCanonical && is_array($display['structure']??null)){
        try{
            if(($display['source_fingerprint']??null)!==$selected['fingerprint']
                ||($display['canonical_fingerprint']??null)!==$selectedCanonical['fingerprint']
                ||($guidedSelected['fingerprint']??null)!==$selectedCanonical['fingerprint'])
                throw new RuntimeException('VISUAL_SOURCE');
            $route=cmsStudioVisualRoute($selected);
            if($route===null)throw new RuntimeException('VISUAL_ROUTE');
            $changes=cmsStudioVisualChanges($guidedSelected['fields'],$display['structure']);
            if($display['title']!==$selected['title'])
                $changes[]=['path'=>'title','from'=>$selected['title'],'to'=>$display['title']];
            $visualPreview=['route'=>$route,'changes'=>$changes];
            $visualReason='';
        }catch(Throwable $e){$visualReason='Aperçu fidèle indisponible : les champs du brouillon ne correspondent pas exactement à la source. Utilisez l’aperçu simplifié.';}
    }elseif($staleDraft)$visualReason='La version source a changé : l’aperçu sur la page publique est suspendu. Le brouillon historique reste consultable.';
}
?>
<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Studio éditorial — Cuisine du Cambodge</title>
<style nonce="<?= cmsEsc($nonce) ?>">
:root{font-family:system-ui,-apple-system,sans-serif;color:#203228;background:#f6f4ec}
*{box-sizing:border-box}body{margin:0}main{max-width:1040px;margin:auto;padding:16px}
header{display:flex;justify-content:space-between;gap:14px;align-items:center;flex-wrap:wrap}
h1{font-size:clamp(1.4rem,3.8vw,2rem);margin:20px 0 8px}h2{font-size:1.13rem;margin:10px 0}
a{color:#17663b}button,.btn{background:#17663b;color:white;border:0;border-radius:8px;
padding:11px 16px;font:inherit;cursor:pointer}.btn{text-decoration:none;display:inline-block}
button.secondary{background:#eef3eb;color:#203228;border:1px solid #d1dbcd}
input,select,textarea{font:inherit;padding:10px;border:1px solid #a7b3a6;
border-radius:7px;width:100%;background:white;color:#203228}
input[type=checkbox]{width:1.25rem;height:1.25rem;padding:0;vertical-align:middle;margin-right:8px}
textarea{resize:vertical;min-height:110px}
.create-collection{border:1px solid #d9ddd5;border-radius:10px;padding:12px;min-width:0}
.create-collection legend{font-weight:700;padding:0 5px}
.create-rows{display:grid;gap:12px;margin:12px 0}
.create-row{display:grid;gap:9px;border:1px solid #e0e5dc;border-radius:10px;
 padding:12px;background:#fcfcf8;min-width:0}
.create-row strong{color:#17663b}
.create-row button{justify-self:start}
.new-actions{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}
.create-meta{border-left:3px solid #d8a038;padding:10px 12px;background:#fff9e8}
.create-card{border:1px solid #d9ddd5;border-radius:10px;padding:12px;margin-bottom:10px}
/* A full seven-column month is shown even when no draft has a target date. */
.calendar-month{margin:18px 0 20px;min-width:0}
.calendar-weekdays,.calendar-month-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
.calendar-weekdays{margin-bottom:5px;text-align:center;font-size:.85rem;font-weight:700;color:#31503c}
.calendar-weekdays span{padding:7px 0}
.calendar-month-cell{min-width:0;min-height:112px;padding:7px;border:1px solid #d9ddd5;border-radius:8px;background:#fff;overflow-wrap:anywhere}
.calendar-month-cell time{display:inline-flex;align-items:center;justify-content:center;min-width:29px;height:29px;font-weight:700;font-size:.88rem}
.calendar-month-cell--outside{background:#f6f7f3;color:#8e988e}
.calendar-month-cell--today{border-color:#17663b;box-shadow:inset 0 0 0 1px #17663b}
.calendar-month-cell--today time{border-radius:50%;background:#17663b;color:#fff}
.calendar-count{margin-left:3px;font-size:.78rem;font-weight:700;color:#17663b}
.calendar-month-events{display:grid;gap:4px;margin-top:6px}
.calendar-event{display:block;min-width:0;border-radius:5px;padding:5px 6px;background:#e7f2e5;color:#175632;font-size:.78rem;line-height:1.25;font-weight:600;text-decoration:none}
.calendar-event:hover,.calendar-event:focus-visible{outline:2px solid #17663b;outline-offset:1px}
.calendar-event-title{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.calendar-event-dot{display:none}
.calendar-agenda{margin:12px 0 20px}
.calendar-agenda p{margin:8px 0;overflow-wrap:anywhere}
@media(max-width:650px){
.calendar-weekdays,.calendar-month-grid{gap:3px}
.calendar-weekdays{font-size:.72rem}
.calendar-weekdays span{padding:5px 0}
.calendar-month-cell{min-height:65px;padding:3px;border-radius:5px}
.calendar-month-cell time{height:25px;min-width:25px;font-size:.76rem}
.calendar-count{font-size:.7rem;margin-left:1px}
.calendar-month-events{display:flex;flex-wrap:wrap;gap:3px;margin-top:3px}
.calendar-event{display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;padding:0;border-radius:50%}
.calendar-event-title{display:none}
.calendar-event-dot{display:block;width:6px;height:6px;border-radius:50%;background:#17663b}
}
.calendar-undated{border-left:3px solid #d8a038;padding:8px 12px}
.calendar-pagination{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.calendar-summary{display:flex;flex-wrap:wrap;gap:14px;padding:12px 0}
.guided-text textarea{min-height:75px;line-height:1.5}
.guided-group summary{line-height:1.4;overflow-wrap:anywhere}
.preview-fields{display:grid;gap:8px}
.preview-entry{padding:8px 0;border-bottom:1px solid #e5e9e1;min-width:0}
.preview-entry h4{font-size:.89rem;margin:4px 0;color:#31503c}
.preview-entry p{margin:5px 0}
.preview-list{padding-left:24px;display:grid;gap:10px}
.preview-list li{padding:4px 0;overflow-wrap:anywhere}
.preview-list .preview-entry{padding:2px 0;border-bottom:0}
.preview-list .preview-entry h4{font-size:.8rem;margin:2px 0}
.preview-list .preview-fields{gap:3px}
.editor-shortcuts{display:flex;flex-wrap:wrap;gap:12px;margin:14px 0;font-size:.91rem}
#cms-preview,#cms-save,#cms-fields{scroll-margin-top:18px}
label{display:block;font-size:.9rem;font-weight:650}
label input,label textarea,label select{margin-top:5px;font-weight:400}
section,.panel{background:white;border:1px solid #d9ddd5;border-radius:13px;
padding:17px;margin:15px 0}
.notice{background:#fff5db;padding:13px;border-radius:8px}.muted{color:#56655c}
.small{font-size:.82rem}.toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:end}
.toolbar label{flex:1 1 180px}.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.card{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid #e0e5dc;
border-radius:9px;min-width:0}.card img{width:82px;height:82px;border-radius:8px;object-fit:cover}
.card-text{min-width:0;overflow-wrap:anywhere}
.badge{display:inline-block;background:#eff3e9;border-radius:16px;padding:4px 9px;font-size:.75rem}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}
.stack{display:grid;gap:12px}.preview-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6}
nav.versions{display:flex;flex-wrap:wrap;gap:9px}
nav.versions a{padding:6px 9px;background:#edf4ea;border-radius:6px}
.summary{max-width:72ch}.actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.note{border-left:3px solid #d8a038;padding:9px 12px;background:#fff9e8}
.work-resume{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:16px;
 background:linear-gradient(115deg,#f0f7ec,#fffefa);border:1px solid #b9d2bc;
 border-left:5px solid #247448;border-radius:14px;padding:18px 20px;margin:16px 0 20px;
 box-shadow:0 5px 18px rgba(21,54,33,.06);scroll-margin-top:16px}
.work-resume h2{font-size:1.16rem;margin:4px 0 8px}.work-resume p{margin:4px 0;line-height:1.5;overflow-wrap:anywhere}
.work-resume__eyebrow{font-size:.78rem;font-weight:750;letter-spacing:.035em;color:#286347;text-transform:uppercase}
.work-resume__actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.work-resume__actions .btn,.work-resume__form button{min-height:44px;text-align:center;font-weight:650}
.work-resume__actions a:not(.btn){padding:10px 0}
.work-resume__form{display:grid;gap:10px;max-width:400px}
.work-resume__form label{font-size:.87rem;font-weight:500;line-height:1.5}
.work-resume__form input[type=checkbox]{margin-top:0}
.work-resume--warning{background:#fff9ed;border-color:#e6ce94;border-left-color:#ad7a18}
.work-resume--warning .work-resume__eyebrow{color:#765219}
.visual-preview{margin:14px 0;border:1px solid #d4dfd3;border-radius:12px;padding:12px;background:#fafcf8}
.visual-preview__head{padding:4px 3px 8px}.visual-preview__head p{margin:6px 0}
.visual-preview iframe{display:block;width:100%;height:min(760px,75vh);min-height:420px;border:1px solid #dae0d7;border-radius:10px;background:#fff}
.visual-preview [data-visual-status]{margin:6px 0 12px;line-height:1.5}
.visual-preview__head strong{font-size:1.04rem}
.studio-preview-layout{grid-template-columns:minmax(0,1fr)}
@media(max-width:650px){.work-resume{grid-template-columns:1fr;padding:16px;gap:12px}
 .work-resume__actions,.work-resume__form{width:100%;max-width:none}
 .work-resume__actions .btn,.work-resume__form button{width:100%}}
.guided-group{border:1px solid #d9ddd5;border-radius:10px;padding:12px;margin:10px 0;background:#fcfcf9}
.guided-group summary{font-weight:700;cursor:pointer;padding:5px 0;color:#17663b}.guided-group[open] summary{margin-bottom:12px}
.guided-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.guided-wide{grid-column:1/-1}
.guided-row textarea{min-height:85px}.title-editor{min-height:74px}
.editorial-note{margin:0}.editorial-note summary{font-size:.93rem}
.preview-text{white-space:pre-wrap;overflow-wrap:anywhere}.guided-collection{padding:8px 0}.guided-row-fields{padding:6px}.guided-collection .guided-collection{padding-left:10px;border-left:2px solid #e3e8dc}
.guided-nav{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.coral-script-text{white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto;padding:12px;border:1px solid #e3e8dc;border-radius:8px}
.studio-quality{scroll-margin-top:18px} .create-row summary{cursor:pointer;padding:12px 0;overflow-wrap:anywhere} .create-row[open] summary{margin-bottom:12px} #cms-preview{max-width:850px;line-height:1.7} #cms-preview h3,#cms-preview h4{margin-top:1.5em} details input,details textarea,details select{max-width:100%;box-sizing:border-box} .editor-shortcuts{flex-wrap:wrap}.studio-save{position:sticky;bottom:0;background:#fcfcf9;padding:12px 0;border-top:1px solid #d9ddd5;z-index:2}
#final-review,#final-review p,#final-review code,#final-review strong{min-width:0;overflow-wrap:anywhere;word-break:break-word}
section,fieldset,.stack,.grid>*{min-width:0}code,pre{overflow-wrap:anywhere;white-space:pre-wrap}.editor-shortcuts a{min-height:44px;display:inline-flex;align-items:center}
@media(max-width:650px){.guided-row{grid-template-columns:1fr}.guided-wide{grid-column:1}}

@media(max-width:650px){.cards,.grid{grid-template-columns:1fr}.card img{width:72px;height:72px}}
.ux-home{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:20px 0}
.ux-tile{display:flex;flex-direction:column;justify-content:center;gap:8px;min-height:122px;padding:20px;border:2px solid #d4dfd3;border-radius:15px;background:#fff;color:#203228;text-decoration:none}
.ux-tile strong{font-size:1.3rem}.ux-tile span{line-height:1.45;color:#43584a}
.ux-tile:hover,.ux-tile:focus-visible{border-color:#17663b;background:#f0f8f0}
.ux-tile:focus-visible{outline:3px solid #17663b;outline-offset:3px}
@media(max-width:650px){.ux-home{grid-template-columns:1fr;gap:10px}.ux-tile{min-height:92px;padding:15px}}
.private-visual-preview{display:block;width:min(100%,540px);height:auto;border-radius:10px}.private-visual-preview--social{width:min(100%,300px)}
#cms-tts audio{width:100%;max-width:100%}
</style></head><body><main>
<header><div><strong>Cuisine du Cambodge</strong> · Studio éditorial privé</div>
<?php if($auth): ?><form method="post"><input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<button class="secondary" name="logout" value="1">Déconnexion</button></form><?php endif; ?></header>
<h1>Studio éditorial</h1>
<p class="note">Version de préparation : <strong>les brouillons ne modifient pas le site publié</strong>.
Aucun déclenchement n8n, Facebook, Instagram ou e-mail depuis cet espace.</p>
<?php if($auth): ?>
<section id="cms-session-warning" class="notice" role="status" hidden
 data-session-remaining="<?= max(0,$sessionExpiresAt-time()) ?>">
<span data-session-message>Votre connexion va expirer après 30 minutes sans activité.</span>
<button type="button" data-session-continue>Continuer ma session</button>
<a data-session-login href="<?= cmsEsc($studioReturnUrl) ?>" hidden>Me reconnecter sur cette page</a>
</section>
<?php endif; ?>
<?php if($error!==''): ?><p class="notice" role="alert"><?= cmsEsc($error) ?></p><?php endif; ?>
<?php if($notice!==''): ?><p class="notice" role="status"><?= cmsEsc($notice) ?></p><?php endif; ?>
<?php if(!$auth): ?>
<section><h2>Connexion administrateur</h2>
<form method="post" class="stack" action="<?= cmsEsc($studioReturnUrl) ?>">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<label>Identifiant<input name="username" autocomplete="username" required maxlength="100"></label>
<label>Mot de passe<input type="password" name="password" autocomplete="current-password" required></label>
<button name="login" value="1">Accéder au studio</button>
</form></section>
<?php else: ?>
<nav class="ux-home" aria-label="Navigation principale du studio">
<a class="ux-tile" href="?new=1"><strong>Créer</strong><span>Recette, atelier, carnet et autres contenus</span></a>
<a class="ux-tile" href="?library=1"><strong>Mes contenus</strong><span>Bibliothèque, brouillons et modifications</span></a>
<a class="ux-tile" href="<?= $publicationsReady?'../gestion-social/':'?publications=1' ?>"><strong>Publications</strong><span>Suivi social et validations existantes</span></a>
<a class="ux-tile" href="?calendar=1"><strong>Calendrier</strong><span>Planning éditorial et média</span></a>
</nav>
<p class="small muted">Les publications sociales disposent d'une connexion privée distincte. Ce raccourci ne publie rien.</p>
<?php if($libraryMode): ?>
<section aria-label="Filtres de la bibliothèque">
<form method="get" action="" class="toolbar">
<input type="hidden" name="library" value="1">
<label>Catégorie<select name="kind">
<?php foreach(['all'=>'Toutes les catégories','recette'=>'Recettes','culture'=>'Carnets',
'atelier'=>'Ateliers','ingredient'=>'Ingrédients','technique'=>'Techniques'] as $value=>$label): ?>
<option value="<?= cmsEsc($value) ?>"<?= $kind===$value?' selected':'' ?>><?= cmsEsc($label) ?></option>
<?php endforeach; ?></select></label>
<label>Rechercher<input type="search" name="q" maxlength="80" value="<?= cmsEsc($q) ?>"
 placeholder="Titre, ingrédient, sujet…" autocomplete="off"></label>
<label>Suivi des brouillons<select name="status">
<?php foreach(['all'=>'Tous','without'=>'Sans brouillon','draft'=>'Brouillons',
'review'=>'Prêts pour relecture','stale'=>'Source actualisée'] as $value=>$label): ?>
<option value="<?= cmsEsc($value) ?>"<?= $status===$value?' selected':'' ?>><?= cmsEsc($label) ?></option>
<?php endforeach; ?></select></label>
<button type="submit">Appliquer les filtres</button>
<a href="?library=1">Tout afficher</a></form>
<p class="small muted" role="status"><?= count($shown) ?> résultat(s) sur <?= count($catalog) ?> contenus
 · Recherche et filtres côté serveur, sans JavaScript.</p>
</section>
<?php endif; ?>
<?php if($publicationsMode): ?>
<section id="cms-publications-status" aria-labelledby="publications-heading">
<h2 id="publications-heading">Publications indisponibles</h2>
<p>L’espace privé des publications doit encore être installé et vérifié.
La création de contenus et le calendrier restent disponibles.</p>
<p>Aucune publication ni validation sociale n’est déclenchée depuis cette page.</p>
<a href="?">Revenir à l’accueil du Studio</a>
</section>
<?php elseif($calendarMode): ?>
<section id="editorial-calendar" aria-label="Calendrier éditorial privé">
<span class="badge">Planification privée · aucune publication automatique</span>
<h2>Calendrier éditorial — <?= cmsEsc($calendarMonth) ?></h2>
<p class="small muted">Dates cibles des projets de nouvelles pages.
Elles ne déclenchent aucune publication sur le site, Facebook ou Instagram.</p>
<?php if(($calendarWorkshopSettings['workshop_permanent']??false)&&$calendarWorkshop!==null): ?>
<p>Prochain atelier à préparer : <a href="?new=1&amp;cid=<?= cmsEsc($calendarWorkshop['id']) ?>#atelier-audio-draft"><?= cmsEsc($calendarWorkshop['title']) ?></a>.</p>
<?php elseif($calendarWorkshopSettings!==null&&$calendarWorkshop!==null): ?>
<form method="post" class="stack">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<p>Prochain atelier éligible : <strong><?= cmsEsc($calendarWorkshop['title']) ?></strong>.
Cette action prépare une proposition privée à relire ; elle ne valide aucun texte et ne produit aucun MP3.</p>
<button name="prepare_next_workshop" value="1">Préparer le prochain atelier</button>
</form>
<?php endif; ?>
<?php if($calendarError!==''): ?>
<p class="notice" role="alert">Impossible de charger ce calendrier :
<strong><?= cmsEsc($calendarError) ?></strong>. Les projets privés et leurs versions
restent conservés. Revenez à la <a href="?library=1">bibliothèque</a> ; vérifiez
que les fichiers <code>index.php</code> et <code>lib.php</code> proviennent
de la même livraison. Le journal d'erreurs PHP conserve uniquement le code
de diagnostic, sans contenu privé.</p>
<details><summary>Référence technique pour le diagnostic</summary>
<?php if($calendarRuntimeInfo!==''): ?>
<p class="small preview-text"><code><?= cmsEsc($calendarRuntimeInfo) ?></code></p>
<?php endif; ?>
<p class="small">Empreintes des fichiers présents sur le serveur.
Elles ne prouvent pas que le cache PHP a été renouvelé.</p>
<?php foreach($calendarFileHashes as $calendarCodeFile=>$digest): ?>
<p class="small preview-text"><strong><?= cmsEsc($calendarCodeFile) ?></strong><br>
<code><?= cmsEsc($digest) ?></code></p>
<?php endforeach; ?>
</details>
<?php else: ?>
<form method="get" class="toolbar">
<input type="hidden" name="calendar" value="1">
<label>Mois<input type="month" name="month" min="2020-01" max="2099-12"
 value="<?= cmsEsc($calendarMonth) ?>"></label>
<label>Catégorie<select name="calendar_kind">
<option value="all">Toutes</option>
<?php foreach(cmsCreationKinds() as $value=>$label): ?>
<option value="<?= cmsEsc($value) ?>"<?= $calendarKind===$value?' selected':'' ?>><?= cmsEsc($label) ?></option>
<?php endforeach; ?>
</select></label>
<label>État<select name="calendar_status">
<option value="all"<?= $calendarStatus==='all'?' selected':'' ?>>Tous les brouillons</option>
<option value="draft"<?= $calendarStatus==='draft'?' selected':'' ?>>En rédaction</option>
<option value="review"<?= $calendarStatus==='review'?' selected':'' ?>>À relire</option>
</select></label>
<button type="submit">Filtrer le planning</button>
</form>
<div class="calendar-pagination">
<a href="?calendar=1&amp;month=<?= cmsEsc($calendarPrev) ?>&amp;calendar_kind=<?= cmsEsc($calendarKind) ?>&amp;calendar_status=<?= cmsEsc($calendarStatus) ?>">Mois précédent</a>
<a href="?calendar=1&amp;month=<?= cmsEsc($calendarNext) ?>&amp;calendar_kind=<?= cmsEsc($calendarKind) ?>&amp;calendar_status=<?= cmsEsc($calendarStatus) ?>">Mois suivant</a>
</div>
<div class="calendar-summary small" role="status">
<strong><?= (int)$calendarPlan['month_count'] ?> projet(s) ce mois</strong>
<span><?= (int)$calendarPlan['undated_count'] ?> sans date</span>
<span><?= (int)count($calendarPlan['other']) ?> hors du mois affiché</span>
</div>
<?php
// Month layout is derived only from the existing filtered, read-only calendar plan.
// Monday-first; include the adjacent days needed to complete the last week.
$monthFirst=new DateTimeImmutable($calendarMonth.'-01',new DateTimeZone('UTC'));
$monthOffset=(int)$monthFirst->format('N')-1;
$monthGridStart=$monthFirst->modify('-'.$monthOffset.' days');
$monthCellCount=(int)(ceil(($monthOffset+(int)$monthFirst->format('t'))/7)*7);
$monthToday=(new DateTimeImmutable('now',new DateTimeZone('Europe/Paris')))->format('Y-m-d');
?>
<?php
// Explicit preview: no revision saved. The confirmation receipt is session-only.
$calendarPreview=null;$calendarPreviewError='';$calendarPreviewWeeks=4;$calendarPreviewCadence=2;$calendarPreviewIds=[];
$calendarPreviewStart=(new DateTimeImmutable('next monday',new DateTimeZone('Europe/Paris')))->format('Y-m-d');
$calendarPreviewEligible=array_filter($creations,'cmsCalendarBatchEligible');
$calendarConfirmToken=null;
if($method==='GET'&&($_GET['plan_preview']??null)==='1'){
    unset($_SESSION['calendar_confirmation']);
    try{
        $weeksRaw=$_GET['plan_weeks']??'4';$cadenceRaw=$_GET['plan_cadence']??'2';
        $idsRaw=$_GET['plan_ids']??[];
        if(!is_string($weeksRaw)||!preg_match('/^[1-6]$/D',$weeksRaw)
            ||!is_string($cadenceRaw)||!preg_match('/^[12]$/D',$cadenceRaw)
            ||!is_array($idsRaw)||!array_is_list($idsRaw)||count($idsRaw)>250)
            throw new InvalidArgumentException('CALENDAR_PREVIEW_INPUT');
        $calendarPreviewWeeks=(int)$weeksRaw;$calendarPreviewCadence=(int)$cadenceRaw;
        $calendarPreview=cmsCalendarSuggest($creations,$catalog,$idsRaw,
            $calendarPreviewStart,$calendarPreviewWeeks,$calendarPreviewCadence);
        $calendarPreviewIds=$idsRaw;
        if($calendarPreview['proposals']){
            $calendarConfirmToken=bin2hex(random_bytes(24));
            $_SESSION['calendar_confirmation']=['token'=>$calendarConfirmToken,'expires'=>time()+900,
                'selected'=>$idsRaw,'start'=>$calendarPreviewStart,'weeks'=>$calendarPreviewWeeks,
                'cadence'=>$calendarPreviewCadence,'proposals'=>$calendarPreview['proposals']];
        }
    }catch(Throwable $ignored){
        $calendarPreviewError='Impossible de préparer cette proposition. Rouvrez le calendrier et sélectionnez des projets actuels.';
    }
}
?>
<details class="guided-group"<?= isset($_GET['topic_preview'])?' open':'' ?>>
<summary>Découvrir de nouveaux sujets</summary>
<p class="small muted">Suggestions fondées sur le catalogue et les projets privés, non sur des faits inventés. Aucun appel IA, enregistrement ou publication. Une proposition n'est pas une preuve d'originalité.</p>
<form method="get" class="stack">
<input type="hidden" name="calendar" value="1">
<input type="hidden" name="month" value="<?= cmsEsc($calendarMonth) ?>">
<button name="topic_preview" value="1">Proposer des sujets inédits</button>
</form>
<?php if($calendarTopicsError!==''): ?><p class="notice" role="alert"><?= cmsEsc($calendarTopicsError) ?></p>
<?php elseif($calendarTopics!==null): ?>
<?php if(!$calendarTopics): ?><p>Aucune lacune suffisamment distincte détectée.</p><?php endif; ?>
<?php foreach($calendarTopics as $topic): ?>
<article class="panel">
<strong><?= cmsEsc(cmsCreationKinds()[$topic['kind']]) ?> — <?= cmsEsc($topic['title']) ?></strong>
<p class="small"><?= cmsEsc($topic['angle']) ?></p>
<p class="small muted">Références du catalogue à examiner :</p>
<ul><?php foreach($topic['sources'] as $source): ?><li><a href="<?= cmsEsc($source['url']) ?>" target="_blank" rel="noopener noreferrer"><?= cmsEsc($source['title']) ?></a></li><?php endforeach; ?></ul>
<a href="?new=1&amp;topic=<?= cmsEsc($topic['id']) ?>">Ouvrir le formulaire de ce sujet</a>
</article>
<?php endforeach; ?>
<?php endif; ?>
</details>
<details class="guided-group"<?= isset($_GET['plan_preview'])?' open':'' ?>>
<summary>Proposer un programme éditorial</summary>
<p class="small muted">Répartir les brouillons sélectionnés entre les catégories, à partir du lundi
<?= cmsEsc($calendarPreviewStart) ?>. Les dates existantes restent intactes.
La prévisualisation ne modifie aucune date. Les dates d’atelier se règlent dans leur fiche pour protéger le suivi Coral. Aucune génération IA ou publication.</p>
<?php if(!$calendarPreviewEligible): ?>
<p class="small muted">Aucun brouillon non daté à sélectionner. Créez un projet depuis le Studio.</p>
<?php else: ?>
<form method="get" class="stack">
<input type="hidden" name="calendar" value="1">
<input type="hidden" name="month" value="<?= cmsEsc($calendarMonth) ?>">
<input type="hidden" name="calendar_kind" value="<?= cmsEsc($calendarKind) ?>">
<input type="hidden" name="calendar_status" value="<?= cmsEsc($calendarStatus) ?>">
<input type="hidden" name="plan_preview" value="1">
<label>Nombre de semaines<select name="plan_weeks">
<?php for($n=1;$n<=6;$n++): ?>
<option value="<?= $n ?>"<?= $calendarPreviewWeeks===$n?' selected':'' ?>><?= $n ?></option>
<?php endfor; ?>
</select></label>
<label>Projets maximum par semaine<select name="plan_cadence">
<?php foreach([1,2] as $n): ?>
<option value="<?= $n ?>"<?= $calendarPreviewCadence===$n?' selected':'' ?>><?= $n ?></option>
<?php endforeach; ?>
</select></label>
<fieldset><legend>Choisir les brouillons à planifier</legend>
<?php foreach($calendarPreviewEligible as $item): ?>
<p><label><input type="checkbox" name="plan_ids[]" value="<?= cmsEsc($item['id']) ?>"
<?= in_array($item['id'],$calendarPreviewIds,true)?' checked':'' ?>>
<?= cmsEsc($item['title']) ?> · <?= cmsEsc(cmsCreationKinds()[$item['kind']]) ?></label></p>
<?php endforeach; ?>
</fieldset>
<button type="submit">Prévisualiser les dates</button>
</form>
<?php endif; ?>
<?php if($calendarPreviewError!==''): ?>
<p role="alert" class="notice"><?= cmsEsc($calendarPreviewError) ?></p>
<?php elseif($calendarPreview!==null): ?>
<h3>Proposition à valider</h3>
<?php if(!$calendarPreview['proposals']): ?><p>Aucune date proposée.</p><?php endif; ?>
<?php foreach($calendarPreview['proposals'] as $proposal): ?>
<p><time datetime="<?= cmsEsc($proposal['target_date']) ?>"><?= cmsEsc($proposal['target_date']) ?></time> —
<a href="?new=1&amp;cid=<?= cmsEsc($proposal['id']) ?>"><?= cmsEsc($proposal['title']) ?></a>
· <?= cmsEsc(cmsCreationKinds()[$proposal['kind']]) ?></p>
<?php endforeach; ?>
<?php $previewReasons=['already_dated'=>'Date déjà renseignée','published_binding'=>'Fiche publique liée',
'duplicate'=>'Doublon détecté','similar_title'=>'Titre proche : vérification nécessaire',
'workshop_individual'=>'Atelier : dates à gérer dans la fiche',
'version_unavailable'=>'Version non disponible']; ?>
<?php foreach($calendarPreview['blocked'] as $blocked): ?>
<p class="small muted"><?= cmsEsc($blocked['title']) ?> — <?= cmsEsc($previewReasons[$blocked['reason']]) ?></p>
<?php endforeach; ?>
<p class="small muted"><?= (int)$calendarPreview['remaining'] ?> projet(s) sans créneau disponible.
Les dates déjà enregistrées et les projets écartés ne seront pas modifiés.</p>
<p class="small muted">Aucune date n’a été enregistrée par cet aperçu.</p>
<?php if($calendarConfirmToken!==null): ?>
<form method="post" action="?calendar=1&amp;month=<?= cmsEsc($calendarMonth) ?>" class="stack">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="calendar_token" value="<?= cmsEsc($calendarConfirmToken) ?>">
<input type="hidden" name="calendar_confirm" value="1">
<label><input type="checkbox" name="calendar_consent" value="1" required>
Confirmer uniquement les dates proposées, dans les brouillons privés.</label>
<button type="submit">Enregistrer les dates proposées</button>
</form>
<?php endif; ?>
<?php endif; ?>
</details>
<div class="calendar-month" aria-label="Grille mensuelle <?= cmsEsc($calendarMonth) ?>">
<div class="calendar-weekdays">
<?php foreach(['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'] as $weekday): ?>
<span><?= cmsEsc($weekday) ?></span>
<?php endforeach; ?>
</div>
<div class="calendar-month-grid">
<?php for($slot=0;$slot<$monthCellCount;$slot++):
$cellDate=$monthGridStart->modify('+'.$slot.' days');
$date=$cellDate->format('Y-m-d');
$inMonth=substr($date,0,7)===$calendarMonth;
$items=$inMonth?($calendarPlan['days'][$date]??[]):[];
?>
<div class="calendar-month-cell<?= !$inMonth?' calendar-month-cell--outside':'' ?><?= $date===$monthToday?' calendar-month-cell--today':'' ?>"
 data-calendar-date="<?= cmsEsc($date) ?>">
<time datetime="<?= cmsEsc($date) ?>" title="<?= cmsEsc($date) ?>"<?= $date===$monthToday?' aria-current="date"':'' ?>><?= (int)$cellDate->format('j') ?></time>
<?php if($items): ?>
<span class="calendar-count" aria-label="<?= count($items) ?> projet(s)"><?= count($items) ?></span>
<div class="calendar-month-events">
<?php foreach($items as $item): ?>
<a class="calendar-event" href="?new=1&amp;cid=<?= cmsEsc($item['id']) ?>"
 title="<?= cmsEsc($item['title']) ?>" aria-label="Ouvrir le projet <?= cmsEsc($item['title']) ?> — <?= cmsEsc($date) ?>">
<span class="calendar-event-title"><?= cmsEsc($item['title']) ?></span><span class="calendar-event-dot" aria-hidden="true"></span>
</a>
<?php endforeach; ?>
</div>
<?php endif; ?>
</div>
<?php endfor; ?>
</div>
</div>
<?php if(!$calendarPlan['days']): ?>
<p class="small muted">Aucun projet daté ce mois. Le calendrier reste visible ; affectez une date cible depuis la fiche d’un brouillon ci-dessous.</p>
<?php else: ?>
<details class="calendar-agenda"><summary>Liste détaillée des projets datés ce mois (<?= (int)$calendarPlan['month_count'] ?>)</summary>
<?php foreach($calendarPlan['days'] as $date=>$items): ?>
<?php foreach($items as $item): ?>
<p><time datetime="<?= cmsEsc($date) ?>"><?= cmsEsc($date) ?></time> —
<a href="?new=1&amp;cid=<?= cmsEsc($item['id']) ?>"><?= cmsEsc($item['title']) ?></a>
 · <?= cmsEsc(cmsCreationKinds()[$item['kind']]) ?>
 · <?= $item['state']==='review'?'À relire':'En rédaction' ?></p>
<?php endforeach; ?>
<?php endforeach; ?>
</details>
<?php endif; ?>
<?php if($calendarPlan['undated']): ?>
<div class="calendar-undated">
<h3>À planifier — sans date cible</h3>
<p class="small muted">Ouvrez un brouillon, renseignez « Notes et calendrier » puis enregistrez une date cible pour l’afficher dans la grille mensuelle.</p>
<?php foreach($calendarPlan['undated'] as $item): ?>
<p><a href="?new=1&amp;cid=<?= cmsEsc($item['id']) ?>"><?= cmsEsc($item['title']) ?></a>
 · <?= cmsEsc(cmsCreationKinds()[$item['kind']]) ?>
 · <?= $item['state']==='review'?'À relire':'En rédaction' ?></p>
<?php endforeach; ?>
</div>
<?php endif; ?>
<?php if($calendarPlan['other']): ?>
<details class="guided-group"><summary>Voir les projets datés hors du mois affiché
 (<?= count($calendarPlan['other']) ?>)</summary>
<?php foreach($calendarPlan['other'] as $item): ?>
<p><?= cmsEsc((string)$item['target_date']) ?> —
<a href="?new=1&amp;cid=<?= cmsEsc($item['id']) ?>"><?= cmsEsc($item['title']) ?></a>
</p>
<?php endforeach; ?>
</details>
<?php endif; ?>
<p class="note">Ce calendrier est un outil de planification éditoriale.
Aucune date, même pour une fiche à relire, n'autorise la mise en ligne.
L'IA, les créneaux Facebook/Instagram et les statistiques viendront dans des étapes ultérieures.</p>
<?php endif; ?>
</section>
<?php elseif($newMode): ?>
<p><a href="?<?= cmsEsc($filtersUrl) ?>">Retour à la bibliothèque (filtres conservés)</a></p>
<?php if($creation): ?>
<section id="cms-work-resume" class="work-resume<?= !$studioSourceCurrent?' work-resume--warning':'' ?>" data-work-resume>
<div>
<p class="work-resume__eyebrow"><?= !$studioSourceCurrent?'Source à vérifier':'Travail enregistré' ?> · version <?= (int)$creation['version'] ?></p>
<h2><?= !$studioSourceCurrent?'Brouillon conservé — modification suspendue':'Modifications en cours' ?></h2>
<p><strong><?= cmsEsc($creation['title']) ?></strong> · <?= $creation['state']==='review'?'À relire':'Brouillon de travail' ?>.
<?= !$studioSourceCurrent?'La fiche publiée a changé : la sauvegarde reste bloquée jusqu’à vérification.':'Reprenez votre travail là où vous l’avez enregistré, sans modifier le site publié.' ?></p>
</div>
<div class="work-resume__actions">
<?php if($studioSourceCurrent): ?>
<a class="btn" data-work-resume-action href="#cms-new-content">Reprendre les modifications</a>
<?php else: ?>
<a class="btn" data-work-resume-action href="#cms-preview">Consulter le brouillon conservé</a>
<?php endif; ?>
<a href="#cms-history">Voir l’historique</a>
</div></section>
<?php endif; ?>
<section>
<span class="badge"><?= isset($creation['source_binding'])?'Révision privée d’une fiche publiée':'Création privée' ?> · aucune publication</span>
<h2 id="cms-general"><?= isset($creation['source_binding'])?'Modifier la fiche publiée':($creation?'Modifier le brouillon de nouvelle page':'Créer un nouveau contenu') ?></h2>
<?= cmsStudioNavigationHtml(true,$createKind==='atelier') ?>
<?php if(isset($creation['source_binding'])): ?>
<p class="note">Ce brouillon reste lié à <strong><?= cmsEsc($studioBoundSource['title']??$creation['source_binding']['source_id']) ?></strong>.
Il prépare une révision de la même fiche ; aucune nouvelle page publique n’est créée.</p>
<p><a href="?id=<?= rawurlencode($creation['source_binding']['source_id']) ?>&amp;history=1&amp;<?= cmsEsc($filtersUrl) ?>#cms-history">Consulter les versions historiques de la fiche</a>
<?php if($studioBoundSource): ?> · <a href="<?= cmsEsc($studioBoundSource['url']) ?>" target="_blank" rel="noopener noreferrer">Consulter la page publiée</a><?php endif; ?></p>
<?php if(!$studioSourceCurrent): ?><p class="note" role="alert">La source publiée a changé ou son empreinte n’est plus vérifiable.
Sauvegardes et visas bloqués ; comparer les versions avant une nouvelle décision de reprise. Le brouillon privé reste conservé.</p><?php endif; ?>
<?php endif; ?>
<p class="small muted">Même Studio pour les cinq familles, sans JSON. Choisissez les champs
propres à la rubrique et sauvegardez : rien ne sera publié sur le site ni sur les réseaux.
Un brief IA prépare le sujet ; une proposition structurée remplit les champs de travail,
qui restent à vérifier avant tout enregistrement.</p>
<?php foreach(($_SESSION['ai_content_pending']??[]) as $waiting): ?>
<?php if($waiting['expires_at']<time())continue; ?>
<p class="small">Proposition temporaire :
<a href="?new=1&amp;kind=<?= cmsEsc($waiting['candidate']['kind']) ?>&amp;candidate=<?= cmsEsc($waiting['token']) ?><?= $waiting['creation_id']!==null?'&amp;cid='.cmsEsc($waiting['creation_id']):'' ?>"><?= cmsEsc($waiting['candidate']['title']) ?></a></p>
<?php endforeach; ?>
<?php foreach(($_SESSION['ai_content_jobs']??[]) as $waiting): ?>
<?php if(($waiting['expires_at']??0)<time())continue; ?>
<p class="small">Génération en cours de suivi : <a href="?new=1&amp;kind=<?= cmsEsc($waiting['request']['brief']['kind']) ?>&amp;ai_job=<?= cmsEsc($waiting['token']) ?><?= $waiting['creation_id']!==null?'&amp;cid='.cmsEsc($waiting['creation_id']):'' ?>">Reprendre <?= cmsEsc($waiting['request']['brief']['title']) ?></a></p>
<?php endforeach; ?>
<?php if(is_array($aiJob)): ?>
<div class="note" role="status" data-ai-job-status="<?= cmsEsc($aiJob['status']) ?>">
<strong><?= ($aiJob['status']??'')==='failed'?'Génération arrêtée':'Préparation de la proposition' ?></strong>
<p><?= ($aiJob['status']??'')==='running'?'Rédaction en cours.':(($aiJob['status']??'')==='failed'?'La proposition n’a pas abouti. Aucun nouvel essai automatique.':'Demande transmise ; attente de son état confirmé.') ?></p>
<p><a class="btn secondary" href="?new=1&amp;kind=<?= cmsEsc($createKind) ?>&amp;ai_job=<?= cmsEsc($aiJobToken) ?><?= $cid!==null?'&amp;cid='.cmsEsc($cid):'' ?>">Actualiser le suivi</a></p>
<p class="small">Actualiser consulte uniquement la tâche existante. Votre saisie est conservée ; aucun brouillon n’est enregistré automatiquement.</p></div>
<?php endif; ?>
<?php if($pendingContent!==null): ?>
<div class="note" role="status"><strong>Proposition générée — non enregistrée.</strong>
<p>Relisez et corrigez les champs ci-dessous, puis enregistrez explicitement un brouillon.
Cette proposition temporaire est valable au plus 30 minutes, tant que cette session reste ouverte.
Elle reste à compléter et à vérifier avant toute publication.</p>
<?php if(($pendingContent['candidate']['kind']??'')==='culture'
    && count($pendingContent['candidate']['fields']['sections']??[])<5): ?>
<p class="small" role="note"><strong>Trame documentaire courte — pas un Carnet complet.</strong>
La proposition contient <?= count($pendingContent['candidate']['fields']['sections']??[]) ?> sections.
Le référentiel Carnets recommande généralement 5 à 7 sections utiles, lorsque les sources le permettent.
Enrichissez le texte et utilisez le dossier documentaire privé du formulaire pour contrôler les faits
et leurs sources. L'enregistrement reste un brouillon, sans validation ni publication.</p>
<?php endif; ?>
<p class="small"><?= cmsEsc($pendingContent['metadata']['provider_label']) ?> ·
<?= cmsEsc($pendingContent['metadata']['model_label']) ?> ·
<?= cmsEsc($pendingContent['metadata']['generated_at']) ?></p>
<?php foreach($pendingContent['similar_titles'] as $match): ?>
<p class="small">Sujet proche à examiner : <?= cmsEsc($match['title']) ?></p>
<?php endforeach; ?>
<details class="guided-group"><summary>Relire la proposition avant correction</summary>
<h3><?= cmsEsc($pendingContent['candidate']['title']) ?></h3>
<p class="preview-text"><?= cmsEsc($pendingContent['candidate']['summary']) ?></p>
<?= cmsGuidedPreviewHtml('fiche',$pendingContent['candidate']['fields']) ?>
</details></div>
<?php endif; ?>
<?php if(!$creation): ?>
<nav class="new-actions" aria-label="Catégorie de la nouvelle page">
<?php foreach(cmsCreationKinds() as $value=>$label): ?>
<a href="?new=1&amp;kind=<?= cmsEsc($value) ?>"
 <?= $createKind===$value?'aria-current="page"':'' ?>><?= cmsEsc($label) ?></a>
<?php endforeach; ?>
</nav>
<details class="guided-group"<?= $aiInputForm?' open':'' ?>>
<summary>Préparer un brief avec l’IA</summary>
<?php if($aiSettings!==null): ?>
<p class="small">La proposition sera enregistrée en brouillon privé dans le même formulaire.
Elle restera à vérifier et ne constituera pas un contenu complet ou approuvé.</p>
<form method="post" class="stack">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="kind" value="<?= cmsEsc($createKind) ?>">
<?php foreach(['title'=>['Sujet ou titre',180],'angle'=>['Angle éditorial',700],
 'objective'=>['Besoin du lecteur et objectif',700],
 'context'=>['Informations complémentaires à transmettre à l’IA',2000]] as $field=>$spec): ?>
<label><?= cmsEsc($spec[0]) ?><textarea name="<?= cmsEsc($field) ?>" rows="3"
 maxlength="<?= (int)$spec[1] ?>"<?= $field==='context'?'':' required' ?>><?= cmsEsc($aiInputForm[$field]??'') ?></textarea></label>
<?php endforeach; ?>
<label>Contenu publié de référence<?= $createKind==='atelier'?' (recette obligatoire)':' (facultatif)' ?>
<select name="reference_id"<?= $createKind==='atelier'?' required':'' ?>>
<option value="">Choisir une référence</option>
<?php foreach($catalog as $reference): ?>
<?php if($createKind==='atelier' && $reference['kind']!=='recette')continue; ?>
<option value="<?= cmsEsc($reference['id']) ?>"<?= ($aiInputForm['reference_id']??'')===$reference['id']?' selected':'' ?>><?= cmsEsc($reference['title']) ?></option>
<?php endforeach; ?>
</select></label>
<label><input type="checkbox" name="semantic_review" value="1" required>
J’ai vérifié la bibliothèque et les projets privés, les variantes de noms et l’intention
du sujet. L’angle proposé apporte une différence utile.</label>
<p class="small muted">Seuls ce brief et la référence publique choisie seront transmis.
Une demande échouée peut compter dans la limite ; vérifiez les projets avant de relancer.</p>
<button name="ai_brief_generate" value="1">Générer un brief privé</button>
</form>
<?php else: ?>
<p class="small muted">L’assistance IA n’est pas disponible pour le moment.
Vous pouvez créer le contenu manuellement ci-dessous.</p>
<?php endif; ?>
</details>
<?php endif; ?>
<?php if(($cfg['culture_research_enabled']??false)===true&&$creation!==null&&$createKind==='culture'&&!isset($creation['source_binding'])&&$pendingContent===null&&$candidateToken===''): ?>
<details class="guided-group" id="cms-research"<?= isset($_POST['culture_research'])?' open':'' ?>>
<summary>Rechercher automatiquement des sources documentaires</summary>
<p class="small muted">Recherche bibliographique gratuite dans Crossref, avec DOI et résumés déposés. Les extraits et pistes sont proposés dans le dossier privé, jamais marqués vérifiés. Vérifiez leur pertinence, les sources originales et reformulez les faits en français. Enregistrez vos modifications avant cette recherche.</p>
<form method="post" class="stack" action="?new=1&amp;cid=<?= cmsEsc($creation['id']) ?>#cms-research">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="creation_id" value="<?= cmsEsc($creation['id']) ?>">
<input type="hidden" name="expected_version" value="<?= (int)$creation['version'] ?>">
<?php $currentResearchRevision=$creation['id'].':'.$creation['version'];
if(($_SESSION['culture_research_revision']??null)!==$currentResearchRevision){
    $_SESSION['culture_research_token']=bin2hex(random_bytes(24));
    $_SESSION['culture_research_revision']=$currentResearchRevision;
} ?>
<input type="hidden" name="research_token" value="<?= cmsEsc($_SESSION['culture_research_token']) ?>">
<label>Mots-clés publics (en français ou anglais ; « Cambodia Khmer » est ajouté à la requête)
<input type="text" name="research_query" maxlength="180" required></label>
<label><input type="checkbox" name="research_consent" value="1" required> J’autorise l’envoi de ces seuls mots-clés publics à Crossref. Aucune note ni brouillon privé transmis.</label>
<button name="culture_research" value="1">Rechercher les sources</button>
</form>
</details>
<?php endif; ?>
<form method="post" class="stack" id="cms-new-editor" data-studio-edit>
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="creation_id" value="<?= cmsEsc($creation['id']??'') ?>">
<input type="hidden" name="expected_version" value="<?= (int)($pendingContent['expected_version']??$createExpected) ?>">
<input type="hidden" name="kind" value="<?= cmsEsc($createKind) ?>">
<?php if($pendingContent!==null): ?>
<input type="hidden" name="candidate_token" value="<?= cmsEsc($pendingContent['token']) ?>">
<?php elseif($candidateToken!==''): ?>
<input type="hidden" name="candidate_token" value="<?= cmsEsc(is_string($candidateToken)?$candidateToken:'invalid') ?>">
<?php endif; ?>
<label>Catégorie<input value="<?= cmsEsc(cmsCreationKinds()[$createKind]) ?>" disabled></label>
<label>Titre proposé<textarea name="title" rows="2" maxlength="180" required><?= cmsEsc((string)($createForm['title']??'')) ?></textarea></label>
<label>Angle éditorial — en quoi ce contenu est-il différent ?
<textarea name="angle" rows="3" maxlength="700" required><?= cmsEsc((string)($createForm['angle']??'')) ?></textarea></label>
<label>Résumé<textarea name="summary" rows="3" maxlength="2000"><?= cmsEsc((string)($createForm['summary']??'')) ?></textarea></label>
<div class="create-meta small">Les sujets identiques aux pages ou brouillons existants
de la même catégorie sont refusés. Les sujets proches sont signalés pour relecture.
Un Carnet culturel peut traiter l'histoire d'un plat sans répéter sa recette.</div>
<?php if($pendingContent===null && $candidateToken==='' && !isset($creation['source_binding'])): ?>
<details class="guided-group"<?= $aiContentInputForm?' open':'' ?>>
<summary>Générer une proposition structurée avec l’IA</summary>
<?php if($aiContentSettings!==null
    && in_array($createKind,$aiContentSettings['allowed_kinds'],true)): ?>
<p class="small">Le titre et l’angle ci-dessus servent de brief. Les champs déjà saisis et
les notes privées ne sont pas transmis. Le résultat restera à relire et à enregistrer.</p>
<input type="hidden" name="ai_content_request_token" value="<?= cmsEsc($_SESSION['ai_content_intent']) ?>">
<label>Objectif pour le lecteur<textarea name="objective" maxlength="700" rows="3"><?= cmsEsc($aiContentInputForm['objective']??'') ?></textarea></label>
<label>Contexte à transmettre pour cette demande uniquement<textarea name="context" maxlength="2000" rows="3"><?= cmsEsc($aiContentInputForm['context']??'') ?></textarea></label>
<?php if($createKind==='culture'): ?>
<?php if($creation!==null&&($aiContentSettings['mode']??null)==='async'): ?>
<p class="small"><a href="?new=1&amp;cid=<?= cmsEsc($creation['id']) ?>&amp;dossier_context=1#cms-general">Préparer le contexte à partir du dossier vérifié</a> — utilise seulement les faits vérifiés et les liens du dossier enregistré ; relisez-les avant toute transmission. Enregistrez vos corrections au préalable.</p>
<?php endif; ?>
<p class="small muted">Pour le mode Carnet progressif, indiquez dans ce contexte deux lignes :
<strong>Sources :</strong> des URL HTTPS publiques séparées par « ; », puis
<strong>Faits autorisés :</strong> de deux à quatre faits précis, également séparés par « ; ».
Les liens ne sont pas consultés automatiquement par l’IA : vérifiez vous-même les faits et les droits de transmission.
Sans ce dossier structuré, la génération progressive n’est pas qualifiée.</p>
<?php endif; ?>
<label>Référence publique<?= $createKind==='atelier'?' : recette structurée obligatoire':' (facultative)' ?>
<select name="reference_id"><option value="">Choisir une référence</option>
<?php foreach($catalog as $reference): ?>
<?php if($createKind==='atelier'&&($canonicalById[$reference['id']]['model']??null)!=='recipes')continue; ?>
<option value="<?= cmsEsc($reference['id']) ?>"<?= ($aiContentInputForm['reference_id']??'')===$reference['id']?' selected':'' ?>><?= cmsEsc($reference['title']) ?></option>
<?php endforeach; ?></select></label>
<label><input type="checkbox" name="semantic_review" value="1">
J’ai contrôlé les doublons, variantes de noms et intentions dans les pages et projets privés.</label>
<label><input type="checkbox" name="transmission_review" value="1">
J’ai le droit de transmettre les seules informations de ce brief et la référence publique choisie.</label>
<p class="small muted">Un échec compte dans le quota commun aux briefs. Aucune relance automatique.
Un atelier reçoit ici un plan de six phases ; la narration Coral reste une étape distincte.</p>
<button name="ai_content_generate" value="1"><?= $createKind==='culture'?'Préparer une trame de Carnet à relire':'Générer une proposition à relire' ?></button>
<p class="small" data-ai-content-status role="status" aria-live="polite"></p>
<?php else: ?>
<p class="small muted">La génération structurée est indisponible. Vous pouvez rédiger et enregistrer manuellement.</p>
<?php endif; ?></details>
<?php endif; ?>
<h3 id="cms-new-content">Modifier le contenu — <?= cmsEsc(cmsCreationKinds()[$createKind]) ?></h3>
<?= cmsCreationFormHtml($createKind,
    is_array($createForm['fields']??null)?$createForm['fields']:[]) ?>
<?php if($createKind==='recette'): ?>
<?= cmsRecipeAstroProfileHtml($createForm['recipe_astro']??null) ?>
<?= cmsRecipeAstroDetailsHtml($createForm['recipe_astro_details']??null,
    is_array($createForm['fields']??null)?$createForm['fields']:[]) ?>
<?php endif; ?>
<?php if($createKind==='culture'): ?>
<?= cmsCultureEvidenceHtml($createForm['culture_evidence']??null) ?>
<?php endif; ?>
<?php if($createKind==='technique'): ?>
<?= cmsTechniqueLinksHtml($createForm['technique_links']??null) ?>
<?php endif; ?>
<?php if($createKind==='atelier'): ?>

<?= cmsAtelierReferenceHtml($createForm['atelier_reference']??null,$catalog) ?>
<?= cmsAtelierPhaseDetailsHtml($createForm['atelier_phase_details']??null,
    is_array($createForm['fields']??null)?$createForm['fields']:[],
    $createForm['atelier_reference']??null) ?>
<section id="atelier-audio-draft" aria-label="Préparer les textes audio de l'atelier">
<h3>Guide vocal de l’atelier — après validation du contenu</h3>
<p class="small muted">Parcours : <strong>1. Enregistrer et vérifier la recette et les six phases</strong>
→ <strong>2. Préparer et relire les sept narrations</strong>
→ <strong>3. Générer le MP3 Coral après les validations humaines</strong>.
Le bouton ci-dessous produit uniquement des textes privés : il ne lance aucune synthèse vocale.</p>
<?php if($creation!==null && $studioSourceCurrent): ?>
<input type="hidden" name="coral_intent" value="<?= cmsEsc($_SESSION['coral_intent']??'') ?>">
<?php if($coralSettings!==null): ?>
<?php $prepareComplete=($coralSettings['workshop_complete_qualified']??false)===true
    &&!cmsAtelierPhaseDetailsComplete($creation['atelier_phase_details']??null); ?>
<?php
$permanentJob=null;
if($prepareComplete&&($coralSettings['workshop_permanent']??false)){
    try{$permanentJob=cmsCoralPermanentJobSummary($private,$creation);}
    catch(Throwable $ignored){}
}
?>
<?php if($permanentJob!==null): ?>
<p role="status"><?= cmsEsc($permanentJob['status']) ?> ·
<a href="?new=1&amp;cid=<?= cmsEsc($creation['id']) ?>&amp;coral_job=<?= cmsEsc($permanentJob['token']) ?>#atelier-audio-draft">Reprendre le suivi de cette version</a></p>
<?php else: ?>
<?php if($prepareComplete&&($coralSettings['workshop_permanent']??false)): ?>
<fieldset><legend>Deux sources culinaires consultées pour cette recette</legend>
<?php for($sourceNumber=0;$sourceNumber<2;$sourceNumber++): ?>
<div class="stack">
<label>Titre <input name="coral_sources[<?= $sourceNumber ?>][title]" maxlength="180"></label>
<label>Lien HTTPS <input type="url" name="coral_sources[<?= $sourceNumber ?>][url]" maxlength="500"></label>
<label>Points vérifiés <textarea name="coral_sources[<?= $sourceNumber ?>][note]" maxlength="2000"></textarea></label>
</div>
<?php endfor; ?>
</fieldset>
<?php endif; ?>
<button name="coral_prepare" value="1" formnovalidate data-coral-prepare><?= $prepareComplete?'Préparer l’atelier et ses 7 textes':'Préparer le MP3' ?></button>
<?php endif; ?>
<?php if($prepareComplete): ?><p class="small muted">Proposition complète depuis la recette choisie : contenu, six phases détaillées et sept textes à relire. Vérifiez puis enregistrez explicitement le brouillon privé. Aucun visa, MP3 ou publication.</p><?php endif; ?>
<p class="small muted">Un seul clic prépare sept propositions de textes parlés depuis l’atelier enregistré,
sa recette de référence et les deux référentiels Coral V2. Relisez les textes,
corrigez-les et enregistrez leur nouvelle version privée avant tout visa.
Aucune synthèse audio ni publication n’est lancée.</p>
<?php else: ?>
<button type="button" disabled aria-disabled="true">Préparer le MP3</button>
<p class="small muted">La génération est désactivée : le fournisseur éditorial privé
doit d'abord être qualifié pour Coral V2. Aucun texte artificiel n'est proposé.</p>
<?php endif; ?>
<?php if(is_array($coralJob)): ?>
<p class="small" role="status">Demande Coral : <?= cmsEsc((string)$coralJob['status']) ?>.
Un rafraîchissement ne relance pas le modèle.
<a href="?new=1&amp;cid=<?= cmsEsc($creation['id']) ?>&amp;coral_job=<?= cmsEsc($coralJob['token']) ?>#cms-audio">Actualiser le suivi</a></p>
<?php endif; ?>
<?php elseif($creation===null): ?>
<p class="small muted">Enregistrez d'abord l'atelier et les six phases liées à
une recette pour préparer automatiquement les narrations.</p>
<?php endif; ?>
<p class="small muted">Les MP3 existants sont conservés. Aucun audio n'est généré depuis cet écran. Sept textes approuvés ne
suffisent pas à autoriser une synthèse vocale : les validations Coral restent obligatoires.</p>
</section>
<?php
$publishedCoral=$creation!==null && $studioSourceCurrent
    && isset($creation['source_binding'])
    ?cmsStudioExistingCoralNarrations($creation['source_binding'],$canonicalById):null;
?>
<?= cmsStudioExistingCoralNarrationsHtml($publishedCoral) ?>
<?php if($publishedCoral!==null): ?>
<details class="guided-group" data-private-new-coral-version>
<summary>Préparer une autre version des textes — facultatif</summary>
<p class="small muted">Les narrations et les MP3 déjà réalisés restent intacts.
Cette zone n'est utile que pour préparer une nouvelle version privée après
vérification de sa recette et de ses six phases. Aucun visa n'est repris.</p>
<?php else: ?>
<p class="small muted">Les sept champs ci-dessous sont les textes privés
à corriger après « Préparer les 7 narrations ». Ils ne sont jamais approuvés automatiquement.</p>
<?php endif; ?>
<?= cmsAtelierScriptsHtml($createForm['atelier_scripts']??null,
    is_array($createForm['fields']??null)?$createForm['fields']:[],
    $createForm['atelier_reference']??null,
    $createForm['atelier_phase_details']??null,
    false) ?>
<?php if($publishedCoral!==null): ?></details><?php endif; ?>
<?php endif; ?>
<details class="guided-group"><summary>Notes et calendrier — facultatifs</summary>
<?= cmsVisualReferencesHtml($createForm['visual_references']??null,$createKind,(string)($createForm['title']??'')) ?>
<label>Notes de recherche privées (jamais publiées)
<textarea name="research_note" rows="3" maxlength="3000"><?= cmsEsc((string)($createForm['research_note']??'')) ?></textarea></label>
<label>Date cible du calendrier éditorial (facultative)
<input type="date" name="target_date" value="<?= cmsEsc((string)($createForm['target_date']??'')) ?>"></label>
</details>
<label>Statut<select name="state">
<option value="draft"<?= ($createForm['state']??'draft')==='draft'?' selected':'' ?>>Brouillon de travail</option>
<?php if($pendingContent===null): ?>
<option value="review"<?= ($createForm['state']??'draft')==='review'?' selected':'' ?>>Soumettre à relecture (non publié)</option>
<?php endif; ?>
</select></label>
<div class="studio-save" id="cms-new-save"><button name="create_save" value="1"<?= !$studioSourceCurrent?' disabled':'' ?>>Enregistrer une nouvelle version privée</button></div>
<?php if($pendingContent!==null): ?>
<button name="ai_content_discard" value="1" class="secondary" formnovalidate>Écarter la proposition et restaurer ma saisie</button>
<?php endif; ?>
</form></section>
<?php if($creation!==null&&$creation['kind']==='atelier'): ?>
<?php $narrationsExportReady=false;
try{cmsAtelierNarrationsExport($creation);$narrationsExportReady=true;}
catch(Throwable $ignored){} ?>
<section id="cms-narrations-export" data-coral-narrations-export>
<h2>Exporter les narrations enregistrées</h2>
<p class="small muted">Télécharge les sept textes exacts de la version
<strong><?= (int)$creation['version'] ?></strong> dans un fichier texte UTF-8.
Cela ne régénère rien, ne valide aucun texte et ne modifie ni les MP3 ni les brouillons.</p>
<form method="post" action="?new=1&amp;cid=<?= cmsEsc($creation['id']) ?>" class="stack">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="creation_id" value="<?= cmsEsc($creation['id']) ?>">
<input type="hidden" name="expected_version" value="<?= (int)$creation['version'] ?>">
<button type="submit" name="export_narrations" value="1"
 <?= $narrationsExportReady?'':'disabled aria-disabled="true"' ?>>
Exporter les 7 narrations (.txt)</button>
</form>
<?php if(!$narrationsExportReady): ?>
<p class="small muted">Le téléchargement sera disponible après l'enregistrement
des sept textes complets dans cette fiche.</p>
<?php endif; ?>
</section>
<?php endif; ?>
<?php if($creation!==null&&$creation['kind']==='atelier'): ?>
<?php try{$ttsGuides=cmsGuidedSourceList(cmsGetGuidedFields()??[],$canonicalById);
echo cmsCoralTtsPanel($private,$creation,$catalog,$canonicalById,$ttsGuides,(string)$_SESSION['csrf'],$ttsSettings,$filtersUrl,$realTtsSettings);
echo cmsCoralStudioPublishPanel($private,$creation,(string)$_SESSION['csrf'],$cfg,
    $realTtsSettings,$catalog,$canonicalById,$ttsGuides);
}catch(Throwable $e){echo '<p>Audio privé indisponible : aucune génération autorisée.</p>';} ?>
<?php endif; ?>
<?= cmsVisualPanel($creation,$visualLatest,$visualDisplay,$visualInput,$visualSettings!==null,
    (string)$_SESSION['csrf'],$filtersUrl,(string)($_SESSION['visual_intent']??''),$visualApproved,$studioSourceCurrent,$visualSelected) ?>
<?php if($creation): ?>
<section id="cms-preview">
<h2>Aperçu du brouillon enregistré</h2>
<?= cmsStudioVisualPreviewHtml($visualPreview,$visualReason) ?>
<h3>Champs enregistrés — lecture détaillée</h3>
<p class="small muted">Cette lecture expose les données privées du brouillon et ne vaut pas publication.</p>
<?php if(isset($_GET['saved_new'])): ?>
<p role="status" class="notice">Nouvelle version privée enregistrée.</p>
<?php endif; ?>
<p class="small muted">Version <?= (int)$creation['version'] ?> ·
<?= cmsEsc($creation['recorded_at']) ?> ·
<?= $creation['state']==='review'?'Prêt pour relecture':'Brouillon' ?>
· <?= cmsEsc($creation['origin']) ?> · cible : <?= cmsEsc((string)($creation['target_date']??'non définie')) ?></p>
<?php if(isset($creation['ai_content'])): ?>
<p class="small muted">Proposition IA : <?= cmsEsc($creation['ai_content']['provider_label']) ?> ·
<?= cmsEsc($creation['ai_content']['model_label']) ?> · <?= cmsEsc($creation['ai_content']['generated_at']) ?>.
<?= count($creation['ai_content_edits']??[]) ?> champ(s) modifié(s) depuis la proposition. Validation humaine requise.</p>
<?php endif; ?>
<h3><?= cmsEsc($creation['title']) ?></h3>
<p><?= cmsEsc($creation['summary']) ?></p>
<p><strong>Angle :</strong> <?= cmsEsc($creation['angle']) ?></p>
<?= cmsGuidedPreviewHtml('fiche',$creation['fields']) ?>
</section><section id="cms-quality" class="studio-quality">
<h2>Ce qu’il reste à faire</h2>
<?php if($createKind==='recette')echo cmsCulinaryAutomaticHtml(cmsCulinaryAutomaticAudit(['kind'=>'recette','fields'=>$createForm['fields']??[]])); ?>
<p>Relisez le contenu et enregistrez vos changements. Retrouvez ensuite cette version dans la bibliothèque.</p>
<?php if($creation['kind']==='atelier'): ?>
<p>Le guide audio est facultatif. Ces préparatifs audio ne bloquent pas l’enregistrement d’un brouillon sans narration.</p>
<ul data-studio-next-actions>
<li><?= ($creation['atelier_reference']['recipeSlug']??'')!==''?'Recette associée choisie : vérifiez les ingrédients et les portions.':'Choisissez la recette associée si vous souhaitez détailler les gestes ou préparer le guide.' ?></li>
<li><?= count($creation['fields']['phases']??[]) ?> étape(s) enregistrée(s). <a href="#cms-steps">Relire les consignes</a>.</li>
<li><?= cmsAtelierPhaseDetailsComplete($creation['atelier_phase_details']??null)?'Les gestes et points de contrôle sont renseignés ; ils restent à relire.':'Avant de rédiger le guide, complétez les gestes et points de contrôle des six étapes.' ?></li>
<li><a href="#cms-audio">Ouvrir les sept chapitres audio</a> pour voir les textes à rédiger ou à relire. Leur présence ne vaut pas approbation.</li>
</ul>
<?php endif; ?>
<?php if($creation['similar_titles']): ?><p class="note">Des sujets proches existent : examinez-les dans les contrôles ci-dessous avant de poursuivre.</p><?php endif; ?>
<details class="guided-group" data-studio-advanced <?= isset($_GET['final_audit'])||isset($_GET['visa_saved'])?'open':'' ?>><summary>Contrôles avancés — vérifications et validations complètes</summary>
<p class="small muted">Les contrôles concernent la version enregistrée. Enregistrez vos modifications avant de les évaluer.</p>
<?php if(!$studioSourceCurrent): ?>
<p class="note" role="alert">Contrôles et visas indisponibles : la source publiée ne correspond plus à ce brouillon.</p>
<?php elseif($creation['kind']==='atelier'): ?>
<?php $workshopCheck=null;
try{$workshopCheck=cmsAtelierBlueprintPreflight($creation,$catalog);}
catch(Throwable $ignored){$workshopCheck=null;} ?>
<details class="guided-group" data-atelier-blueprint-preflight>
<summary>Atelier Coral V2 — contrôles préalables privés</summary>
<?php if($workshopCheck!==null): ?>
<p class="small muted">Recette canonique reliée :
<strong><?= $workshopCheck['canonical_reference_checked']?'oui':'non' ?></strong>.
Six phases distinctes :
<strong><?= $workshopCheck['six_distinct_phases']?'oui':'non' ?></strong>.
Six phases détaillées :
<strong><?= $workshopCheck['phase_details_complete']?'oui':'non' ?></strong>.
Sept textes narratifs rédigés :
<strong><?= $workshopCheck['seven_scripts_drafted']?'oui':'non' ?></strong>.
Chapitres audio approuvés : <strong>non, visa humain requis</strong>.</p>
<?php else: ?>
<p class="small muted">Référence ou données incomplètes :
corriger le brouillon avant de préparer un blueprint.</p>
<?php endif; ?>
<p class="small muted">Aucun MP3, voix Coral, visuel ou droit
de publication n’est déduit de ce contrôle.</p>
</details>
<?php $visaStatus=null;
try{$visaStatus=cmsAtelierVisaStatus($creationDir,$creation,$catalog);}
catch(Throwable $ignored){$visaStatus=null;} ?>
<details class="guided-group" id="cms-human-visas" data-coral-human-visas <?= isset($_GET['visa_saved'])?'open':'' ?>>
<summary>Visa humain des sept textes — privé, sans génération audio</summary>
<p class="small muted">Validation explicite par chapitre et par version enregistrée.
Chaque visa est révocable. Toute nouvelle version de la fiche invalide les
visas précédents, même si les textes sont identiques. Un visa n’autorise
jamais à générer ou diffuser un MP3.</p>
<?php if(isset($_GET['visa_saved'])): ?>
<p class="notice" role="status">Décision humaine enregistrée dans le journal privé.</p>
<?php endif; ?>
<?php if($visaStatus===null): ?>
<p role="alert" class="small muted">Journal des visas indisponible.
Aucun visa ne peut être considéré comme valide.</p>
<?php else: ?>
<p class="small muted">Textes visés pour cette version :
<strong><?= (int)$visaStatus['approved_text_count'] ?>/7</strong>.
Autorisation audio : <strong>non</strong>. Publication : <strong>non</strong>.</p>
<?php $ready=$workshopCheck!==null
    &&($workshopCheck['ready_for_audio_review']??false)===true;
foreach(cmsAtelierScriptIds() as $i=>$chapterId):
$chapter=$creation['atelier_scripts']['chapters'][$i]??null;
$text=is_array($chapter)&&is_string($chapter['text']??null)?$chapter['text']:'';
$approved=($visaStatus['by_chapter'][$chapterId]??false)===true; ?>
<details class="guided-group" <?= ($_GET['visa_chapter']??'')===$chapterId?'open':'' ?>>
<summary><?= cmsEsc($i===0?'Introduction':('Phase '.$i.' · '.$chapterId)) ?>
 — <?= $approved?'texte visé':'visa absent ou périmé' ?></summary>
<div class="coral-script-text"><?= cmsEsc($text!==''?$text:'Texte non rédigé.') ?></div>
<?php if($ready && $text!==''): ?>
<form method="post" action="?new=1&amp;cid=<?= rawurlencode($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="creation_id" value="<?= cmsEsc($creation['id']) ?>">
<input type="hidden" name="expected_version" value="<?= (int)$creation['version'] ?>">
<input type="hidden" name="review_chapter" value="<?= cmsEsc($chapterId) ?>">
<label><input type="checkbox" name="review_confirm" value="1" required>
Je confirme avoir personnellement relu le texte affiché pour cette version
et compris que ce visa ne valide ni les doses, ni le MP3, ni la publication.</label>
<button type="submit" name="review_action"
 value="<?= $approved?'revoke':'approve' ?>">
<?= $approved?'Révoquer ce visa':'Valider ce texte uniquement' ?></button>
</form>
<?php else: ?>
<p class="small muted">Brouillon non prêt pour revue : enregistrer
les six phases complètes et les sept textes avant de viser ce chapitre.</p>
<?php endif; ?>
</details>
<?php endforeach; ?>
<?php endif; ?>
</details>
<?php $recipeAudit=null;$recipeAuditUnavailable=false;$culinaryStatus=null;
$coralPreflight=null;$coralPreflightUnavailable=false;
$culinaryStatusUnavailable=false;
if(isset($_GET['recipe_audit'])||isset($_GET['coral_preflight'])){
    try{
        if($canonicalById===[])throw new RuntimeException('CANONICAL_NOT_READY');
        $guidedPayload=cmsGetGuidedFields();
        if(!is_array($guidedPayload))throw new RuntimeException('GUIDED_NOT_READY');
        $guidedForAudit=cmsGuidedSourceList($guidedPayload,$canonicalById);
        cmsAssertGuidedCoverage($guidedForAudit,$canonicalById);
        $recipeAudit=cmsAtelierCanonicalRecipeAudit(
            $creation,$catalog,$canonicalById,$guidedForAudit);
        if(isset($_GET['coral_preflight'])){
            try{$coralPreflight=cmsAtelierCoralPrereception(
                $private,$creation,$catalog,$canonicalById,$guidedForAudit);}
            catch(Throwable $ignored){$coralPreflightUnavailable=true;}
        }
        if($recipeAudit['model_supported_for_quantity_review']){
            try{$culinaryStatus=cmsAtelierCulinaryStatus(
                $creationDir,$creation,$catalog,$canonicalById,$guidedForAudit);}
            catch(Throwable $ignored){$culinaryStatusUnavailable=true;}
        }
    }catch(Throwable $ignored){
        $recipeAuditUnavailable=true;
        if(isset($_GET['coral_preflight']))$coralPreflightUnavailable=true;
    }
} ?>
<details class="guided-group" id="canonical-review" data-atelier-recipe-audit
 <?= isset($_GET['recipe_audit'])?'open':'' ?>>
<summary>Comparer l’atelier à la recette canonique publiée — lecture seule</summary>
<p class="small muted">Cette comparaison récupère seulement à votre demande
les index publics déjà validés. Elle ne modifie ni l’atelier ni la recette,
et n'accorde aucun visa culinaire ou audio.</p>
<a href="?new=1&amp;cid=<?= rawurlencode($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>&amp;recipe_audit=1#canonical-review">
Afficher les ingrédients et portions de la recette de référence</a>
<?php if($recipeAuditUnavailable): ?>
<p class="notice" role="alert">Index source indisponible ou incohérent.
Aucun rapprochement n’est validé. Contrôlez les index publics et réessayez.</p>
<?php elseif($recipeAudit!==null): ?>
<p class="small muted">Source : <?= cmsEsc($recipeAudit['recipe_id']) ?>.
Empreinte SHA256 complète :
<code class="coral-script-text"><?= cmsEsc($recipeAudit['canonical_sha256']) ?></code>.</p>
<?php if($recipeAudit['model_supported_for_quantity_review']): ?>
<p class="small muted">Nombre de portions canonique :
<strong><?= (int)$recipeAudit['canonical_servings'] ?></strong>.
Les quantités ci-dessous correspondent à cette base, pas aux portions
personnalisées d’un participant.</p>
<ul>
<?php foreach($recipeAudit['canonical_ingredients'] as $item): ?>
<li><?= cmsEsc($item['name']) ?> —
<?= cmsEsc($item['quantity']===null?'quantité non précisée':(string)$item['quantity']) ?>
<?= cmsEsc($item['unit']) ?></li>
<?php endforeach; ?>
</ul>
<?php else: ?>
<p class="small muted">Modèle de recette historique : contrôle chiffré
non disponible dans cet adaptateur. Vérification humaine indispensable.</p>
<?php endif; ?>
<p class="small muted"><?= (int)$recipeAudit['phase_ingredient_mentions'] ?>
nom(s) d’ingrédients mentionné(s) dans les phases.
Correspondances uniquement <strong>textuelles et exactes</strong> ;
les synonymes et dénominations culinaires doivent être contrôlés.</p>
<?php if($recipeAudit['phase_ingredient_not_exact']!==[]): ?>
<p class="small muted">Noms à rapprocher manuellement de la recette :
<?= cmsEsc(implode(' · ',$recipeAudit['phase_ingredient_not_exact'])) ?>.</p>
<?php endif; ?>
<p class="small muted">Le rapprochement ci-dessus n’est jamais une validation
automatique de la cuisine. Seul un contrôle humain explicite peut documenter
la revue des quantités, allergènes et gestes.</p>
<?php if($culinaryStatusUnavailable): ?>
<p class="notice" role="alert">Visa culinaire indisponible ou données
pédagogiques incomplètes. Aucune validation ne peut être considérée active.</p>
<?php elseif($culinaryStatus!==null): ?>
<?php $culinaryReviewed=$culinaryStatus['human_culinary_review_recorded']; ?>
<p class="small muted">Relecture culinaire humaine pour cette version :
<strong><?= $culinaryReviewed?'consignée':'absente ou périmée' ?></strong>.
Nombre de décisions conservées :
<?= (int)$culinaryStatus['review_event_count'] ?>.
Autorisation audio et publication : <strong>non</strong>.</p>
<?php if(isset($_GET['culinary_saved'])): ?>
<p class="notice" role="status">Décision culinaire enregistrée dans
le journal privé. Aucun traitement audio n’a été déclenché.</p>
<?php endif; ?>
<form method="post" action="?new=1&amp;cid=<?= rawurlencode($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>&amp;recipe_audit=1#canonical-review"
 class="stack" data-culinary-human-visa>
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="creation_id" value="<?= cmsEsc($creation['id']) ?>">
<input type="hidden" name="expected_version" value="<?= (int)$creation['version'] ?>">
<?php if(!$culinaryReviewed): ?>
<p class="small muted">Cochez chaque point uniquement après
vérification réelle dans la recette publiée ET dans les six phases de
l’atelier. Les allergènes et températures ne sont pas certifiés par logiciel.</p>
<label><input type="checkbox" name="culinary_checks[servings]" value="1" required>
J’ai vérifié les portions et le rendement de la recette source.</label>
<label><input type="checkbox" name="culinary_checks[quantities]" value="1" required>
J’ai comparé ingrédients, quantités, unités et substitutions.</label>
<label><input type="checkbox" name="culinary_checks[allergens]" value="1" required>
J’ai contrôlé les allergènes et contaminations croisées possibles.</label>
<label><input type="checkbox" name="culinary_checks[gestures]" value="1" required>
J’ai relu les six phases, les gestes, les cuissons et la sécurité alimentaire.</label>
<?php endif; ?>
<label><?= $culinaryReviewed?'Motif de révocation':'Note de vérification (minimum 20 caractères)' ?>
<textarea name="culinary_note" rows="3" maxlength="900" minlength="20" required
 placeholder="Observations, contrôles effectués, points corrigés…"></textarea></label>
<label><input type="checkbox" name="culinary_confirm" value="1" required>
Je confirme personnellement cette décision, limitée à la version et
à l’empreinte de recette affichées ; elle ne déclenche aucun MP3.</label>
<button type="submit" name="culinary_action"
 value="<?= $culinaryReviewed?'revoke':'approve' ?>">
<?= $culinaryReviewed?'Révoquer la validation culinaire':'Consigner la revue culinaire' ?></button>
</form>
<?php else: ?>
<p class="small muted">La recette historique ne possède pas encore
l’adaptateur chiffré nécessaire à cette validation ; aucune
attestation culinaire ne peut être enregistrée automatiquement.</p>
<?php endif; ?>
<p class="small muted">Même avec les sept narrations visées et
la revue culinaire consignée, le TTS Coral, les MP3 et la publication
restent désactivés.</p>
<?php endif; ?>
</details>
<?php $finalStatus=null;$finalUnavailable=false;$finalSourcesPreview=[];$finalSourceError=false;
if($creation!==null){
    try{
        if($canonicalById===[])throw new RuntimeException('FINAL_SOURCE_UNAVAILABLE');
        $feed=cmsGetGuidedFields();
        if(!is_array($feed))throw new RuntimeException('FINAL_SOURCE_UNAVAILABLE');
        $finalGuides=cmsGuidedSourceList($feed,$canonicalById);
        cmsAssertGuidedCoverage($finalGuides,$canonicalById);
        $finalStatus=cmsCoralFinalStatus($private,$creation,$catalog,$canonicalById,$finalGuides);
        if(isset($_GET['final_audit'])&&!$finalStatus['approved']){
            $sourceCatalog=cmsCoralFinalSourceCatalog();$previewInput=[];
            foreach($sourceCatalog as $url=>$item)$previewInput[]=[
                'title'=>$item['title'],'url'=>$url,
                'note'=>'Référence sélectionnée pour le contrôle avant décision humaine.'];
            try{$finalSourcesPreview=cmsCoralFinalEvidence($previewInput,
                is_callable($cfg['editorial_final_source_fetch']??null)
                    ?$cfg['editorial_final_source_fetch']:null);
            }catch(Throwable $ignored){$finalSourceError=true;}
        }
    }catch(Throwable $ignored){$finalUnavailable=true;}
} ?>
<details class="guided-group" id="final-review" data-coral-final-audit
 <?= isset($_GET['final_audit'])?'open':'' ?>>
<summary>Contrôle final de l’atelier et de la recette</summary>
<p class="small muted">Après la préparation des sept textes, le Studio relève les incohérences
structurelles et les chiffres potentiellement liés aux portions. Le rapprochement avec
les sources externes et les variantes culinaires exige une vérification humaine explicite.
Aucune correction automatique de recette et aucun MP3 ne sont déclenchés.</p>
<a href="?new=1&amp;cid=<?= rawurlencode($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>&amp;final_audit=1#final-review">Calculer le contrôle final de cette version</a>
<?php if($finalUnavailable): ?>
<p role="alert">Contrôle indisponible : génération audio bloquée.</p>
<?php elseif($finalStatus!==null): ?>
<?php $finalReport=$finalStatus['report'];$finalApproved=$finalStatus['approved']; ?>
<?= cmsCulinaryAutomaticHtml($finalReport['automatic_details']) ?>
<p>Résultat : <strong><?= $finalApproved?'Visa final actif':($finalReport['automated_checks_pass']?'Contrôle technique sans blocage ; validation humaine nécessaire':'Incohérences bloquantes à corriger') ?></strong>.
Revue enregistrée : <?= (int)$finalStatus['review_event_count'] ?> décision(s).</p>
<?php if($finalReport['blocking']!==[]): ?>
<ul><?php foreach($finalReport['blocking'] as $issue): ?>
<li><strong><?= cmsEsc($issue['code']) ?></strong> — <?= cmsEsc($issue['location']) ?>
(<?= cmsEsc($issue['severity']) ?>) : <?= cmsEsc($issue['finding']) ?>.
Passage : <code><?= cmsEsc($issue['passage']) ?></code>.
Référence : <?= cmsEsc($issue['reference']) ?>.
Proposition : <?= cmsEsc($issue['suggestion']) ?>
<?php if($issue['proposed_correction']!==null): ?>
<p>Avant : <code><?= cmsEsc($issue['passage']) ?></code> → Après proposé :
<code><?= cmsEsc($issue['proposed_correction']) ?></code>. Vérifiez la phrase entière.</p>
<?php else: ?>
<p>Correction culinaire à faire dans le <a href="#cms-steps">formulaire commun</a>,
puis enregistrer un nouveau brouillon et relancer le contrôle.</p>
<?php endif; ?>
<form method="post" class="stack" action="?new=1&amp;cid=<?= rawurlencode($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>&amp;final_audit=1#final-review">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="creation_id" value="<?= cmsEsc($creation['id']) ?>">
<input type="hidden" name="expected_version" value="<?= (int)$creation['version'] ?>">
<input type="hidden" name="correction_code" value="<?= cmsEsc($issue['code']) ?>">
<input type="hidden" name="correction_chapter" value="<?= cmsEsc($issue['chapter']??'') ?>">
<input type="hidden" name="correction_passage" value="<?= cmsEsc($issue['passage']) ?>">
<?php if($issue['proposed_correction']!==null): ?>
<label>Texte corrigé proposé ou modifié<input name="correction_replacement" maxlength="300" value="<?= cmsEsc($issue['proposed_correction']) ?>"></label>
<?php endif; ?>
<label>Motif de votre décision<textarea name="correction_note" minlength="20" maxlength="600" required></textarea></label>
<label><input type="checkbox" name="correction_confirm" value="1" required> Je confirme cette décision sur la version affichée.</label>
<?php if($issue['proposed_correction']!==null): ?>
<button name="correction_action" value="accept">Accepter la correction proposée</button>
<button name="correction_action" value="modify">Appliquer ma formulation modifiée</button>
<?php endif; ?>
<button name="correction_action" value="reject">Rejeter cette proposition et conserver le blocage</button>
</form>
</li>
<?php endforeach; ?></ul>
<?php endif; ?>
<?php if($finalReport['warnings']!==[]): ?>
<p>Éléments à arbitrer (variantes ou synonymes possibles) :</p>
<ul><?php foreach($finalReport['warnings'] as $item): ?>
<li><?= cmsEsc($item['finding']) ?> — <?= cmsEsc($item['suggestion']) ?></li>
<?php endforeach; ?></ul>
<?php endif; ?>
<p>Recette canonique : <code><?= cmsEsc($finalReport['recipe_sha256']??'indisponible') ?></code>.
Atelier version <?= (int)$finalReport['creation_version'] ?> ; sept textes et six phases liés à l’empreinte
<code><?= cmsEsc($finalReport['digest']) ?></code>.</p>
<?php if($finalSourceError): ?>
<p role="alert">Une ou deux sources externes sont inaccessibles ou non vérifiables depuis ce serveur. Visa final et TTS bloqués.</p>
<?php endif; ?>
<?php foreach(($finalApproved?$finalStatus['sources']:$finalSourcesPreview) as $source): ?>
<p class="small">Source vérifiée : <strong><?= cmsEsc($source['title']) ?></strong> —
<a href="<?= cmsEsc($source['url']) ?>" rel="noopener noreferrer" target="_blank">consulter la page</a>.
Auteur : <?= cmsEsc($source['evidence']['author']) ?>.
Consultée le <?= cmsEsc($source['evidence']['retrieved_at']) ?>,
SHA256 <?= cmsEsc($source['evidence']['content_sha256']) ?>.
Méthode : <?= cmsEsc($source['evidence']['method']) ?>.
Différence culinaire à arbitrer : <?= cmsEsc($source['evidence']['variant']) ?>.</p>
<?php endforeach; ?>
<p class="small muted">Les pages sont récupérées par le serveur sur deux destinations fixées et contrôlées.
Leurs variantes ne remplacent pas la recette canonique. Notez les différences acceptées et tout point non résolu ;
la comparaison humaine reste indispensable.</p>
<?php if(isset($_GET['final_saved'])): ?>
<p role="status">Décision finale enregistrée. Aucun traitement audio déclenché.</p>
<?php endif; ?>
<?php if(isset($_GET['correction_saved'])): ?>
<p role="status">Décision de correction enregistrée. Le dossier a été recalculé ; aucun ancien MP3 n’a été modifié.</p>
<?php endif; ?>
<?php if($studioSourceCurrent): ?>
<form method="post" class="stack" action="?new=1&amp;cid=<?= rawurlencode($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>&amp;final_audit=1#final-review">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="creation_id" value="<?= cmsEsc($creation['id']) ?>">
<input type="hidden" name="expected_version" value="<?= (int)$creation['version'] ?>">
<?php if(!$finalApproved): ?>
<?php foreach(array_values(cmsCoralFinalSourceCatalog()) as $i=>$selected):
 $selectedUrl=array_keys(cmsCoralFinalSourceCatalog())[$i]; ?>
<fieldset><legend>Source culinaire externe <?= $i+1 ?></legend>
<label>Nom / auteur<input name="final_source[<?= $i ?>][title]" value="<?= cmsEsc($selected['title']) ?>" maxlength="180" readonly required></label>
<label>Lien HTTPS sélectionné<input name="final_source[<?= $i ?>][url]" value="<?= cmsEsc($selectedUrl) ?>" type="url" maxlength="500" readonly required></label>
<label>Comparaison réalisée, variantes et constats<textarea name="final_source[<?= $i ?>][note]" minlength="30" maxlength="900" required></textarea></label>
</fieldset>
<?php endforeach; ?>
<?php else: ?>
<p>Les deux références externes et leurs notes ont été conservées dans le visa privé de cette version.</p>
<?php endif; ?>
<label><?= $finalApproved?'Motif de révocation':'Bilan final : écarts, décisions et vérifications (minimum 50 caractères)' ?>
<textarea name="final_note" minlength="50" maxlength="900" required></textarea></label>
<label><input type="checkbox" name="final_confirm" value="1" required>
Je confirme avoir confronté les sept narrations à la recette, aux six phases
et à deux sources externes ; aucun risque ni incohérence importante ne reste non résolu.</label>
<button name="final_review_action" value="<?= $finalApproved?'revoke':'approve' ?>"
 <?= !$finalApproved&&(!$finalReport['automated_checks_pass']||$finalSourceError||count($finalSourcesPreview)!==2)?' disabled aria-disabled="true"':'' ?>>
<?= $finalApproved?'Révoquer le visa final':'Approuver le contrôle final de cette version' ?></button>
</form>
<?php endif; ?>
<?php endif; ?>
</details>
<details class="guided-group" id="coral-preflight" data-coral-prereception
 <?= isset($_GET['coral_preflight'])?'open':'' ?>>
<summary>Tableau Coral V2 — neuf contrôles avant toute production audio</summary>
<p class="small muted">Dossier privé et non publiant. Ce tableau réunit les
visas des sept textes, la relecture culinaire et les exigences média/audio.
Il ne lance aucun service, ne traite aucun fichier MP3 et ne délivre aucune
autorisation de génération.</p>
<a href="?new=1&amp;cid=<?= rawurlencode($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>&amp;coral_preflight=1#coral-preflight">
Calculer le tableau de pré-réception sur les données actuelles</a>
<?php if($coralPreflightUnavailable): ?>
<p class="notice" role="alert">Diagnostic indisponible : index public,
source de recette ou journal privé incohérent. Aucun accord audio possible.</p>
<?php elseif($coralPreflight!==null): ?>
<p class="small muted">Version <?= (int)$coralPreflight['creation_version'] ?>.
Contrôles documentés :
<strong><?= (int)$coralPreflight['completed_checks'] ?>/<?= (int)$coralPreflight['check_count'] ?></strong>.
Textes approuvés : <strong><?= (int)$coralPreflight['human_text_visas_count'] ?>/7</strong>.</p>
<ul>
<?php foreach($coralPreflight['checks'] as $item): ?>
<li><strong><?= $item['complete']?'Contrôlé':'Bloqué' ?></strong> —
<?= cmsEsc($item['label']) ?></li>
<?php endforeach; ?>
</ul>
<h3>Sept chapitres Coral — précontrôle, sans audio</h3>
<p class="small muted">Durée des activités prévues dans les six phases :
<?= (int)$coralPreflight['total_planned_activity_minutes'] ?> minute(s).
Ce n’est <strong>pas</strong> la durée réelle d’un MP3. L’introduction
ne possède pas de durée d’activité.</p>
<ol>
<?php foreach($coralPreflight['chapters'] as $chapter): ?>
<li><strong><?= cmsEsc($chapter['id']) ?></strong> :
<?= (int)$chapter['script_characters'] ?> caractère(s),
texte <?= $chapter['script_drafted']?'rédigé':'incomplet' ?>,
visa <?= $chapter['text_approved']?'actif':'absent' ?>,
<?php if($chapter['planned_activity_minutes']!==null): ?>
activité prévue <?= (int)$chapter['planned_activity_minutes'] ?> min ;
<?php else: ?>activité non minutée ;
<?php endif; ?>
MP3/écoute/pauses : <strong>non vérifiés</strong>.</li>
<?php endforeach; ?>
</ol>
<?php if($coralPreflight['blocking_notes']!==[]): ?>
<p class="small muted">Points de blocage :</p>
<ul><?php foreach($coralPreflight['blocking_notes'] as $note): ?>
<li><?= cmsEsc($note) ?></li><?php endforeach; ?></ul>
<?php endif; ?>
<?php $ttsGate=cmsCoralTtsPreproductionGate($coralPreflight); ?>
<?php if($ttsSettings===null): ?><div data-coral-tts-preproduction>
<h3>Valider et générer le MP3 — étape distincte</h3>
<p>Textes et revue culinaire :
<strong><?= $ttsGate['text_and_culinary_reviews_complete']?'complets':'à terminer' ?></strong>.
La synthèse exige encore les droits de voix, le fournisseur TTS, le budget,
l'idempotence et une confirmation humaine spécifique.</p>
<button type="button" disabled aria-disabled="true">Valider et générer le MP3</button>
<p class="small muted">Action verrouillée : aucun TTS, MP3 ou coût.
Écoute, durées réelles et navigation sont contrôlées après génération.</p>
</div>
<p class="notice">Génération TTS : <strong>non autorisée</strong>.
Droits voix et images, sept MP3 réels, durées réelles, synchronisation
des pauses et navigation mobile doivent être réceptionnés séparément.
Aucun fichier existant n'est modifié.</p>
<?php endif; ?>
<?php endif; ?>
</details>
<?php endif; ?>
<?php if($creation['kind']==='ingredient' || $creation['kind']==='technique'): ?>
<?php $nativeProjection=null;
try{
    $nativeProjection=$creation['kind']==='ingredient'
        ?cmsIngredientAstroDraftProjection($creation)
        :cmsTechniqueAstroDraftProjection($creation);
}catch(Throwable $ignored){$nativeProjection=null;} ?>
<details class="guided-group" data-native-draft-projection>
<summary>Structure Astro privée — <?= cmsEsc(cmsCreationKinds()[$creation['kind']]) ?></summary>
<p class="small muted"><?= $nativeProjection!==null
    ?'Les champs éditoriaux sont structurés ; médias, droits et validation restent requis.'
    :'Champs du brouillon incomplets. Complétez le formulaire avant vérification.' ?></p>
<?php if($nativeProjection!==null): ?>
<p class="small muted">Publication autorisée : non. Aucune création de page
 ni modification d’un contenu publié.</p>
<?php endif; ?>
</details>
<?php endif; ?>
<?php if($creation['kind']==='culture'): ?>
<?php $carnetProjection=null;
try{$carnetProjection=cmsCultureAstroDraftProjection($creation);}
catch(Throwable $ignored){$carnetProjection=null;}
$carnetDossier=cmsCultureEvidenceClean($creation['culture_evidence']??null);
$carnetCount=count($carnetDossier['items']??[]); ?>
<details class="guided-group" data-culture-private-review>
<summary>Carnet : dossier documentaire privé (<?= (int)$carnetCount ?> vérification(s))</summary>
<p class="small muted">Ce dossier est exclusivement interne au Studio :
aucune référence documentaire n'est incluse dans la projection de page
publique. Les mentions « vérifié » ne sont pas une autorisation de publier.</p>
<p class="small muted">Projection culturelle :
<?= $carnetProjection!==null
  ?'structure de lecture préparée ; médias, droits et validation à compléter'
  :'champs de lecture incomplets ; poursuivez la rédaction' ?>.</p>
</details>
<?php endif; ?>
<?php if($creation['kind']==='recette'): ?>
<?php $recipeProjection=null;
try{$recipeProjection=cmsRecipeAstroDraftProjection($creation);}
catch(Throwable $ignored){$recipeProjection=null;}
$recipeProfile=$creation['recipe_astro']??null; ?>
<p class="small muted">Profil Astro complémentaire : <strong><?=
 cmsRecipeAstroProfileComplete($recipeProfile)
    ?'difficulté, catégorie et mots-clés renseignés'
    :'difficulté, catégorie ou mots-clés encore à compléter' ?></strong>.
Cela ne vaut pas validation d’une recette publiable.</p>
<?php if($recipeProjection!==null): ?>
<details class="guided-group" data-recipe-astro-projection>
<summary>Projection typée Recipe — contrôle technique privé</summary>
<p class="small muted">Une conversion non publiée a pu structurer
<?= count($recipeProjection['draft']['ingredients']) ?> ingrédient(s),
<?= count($recipeProjection['draft']['steps']) ?> étape(s) et
<?= count($recipeProjection['draft']['tags']) ?> mot(s)-clé(s).
Aucun média ni droit de publication n’est associé à cette projection.</p>
<ul><?php foreach($recipeProjection['review_points'] as $point): ?>
<li><?= cmsEsc($point) ?></li>
<?php endforeach; ?></ul>
</details>
<?php elseif(cmsRecipeAstroProfileComplete($recipeProfile)): ?>
<p class="small muted">Projection Recipe bloquée : corrigez les quantités,
les champs ou la structure de la recette avant une future prévisualisation.</p>
<?php endif; ?>
<?php endif; ?>
<?php if($creation['similar_titles']): ?>
<div class="note"><strong>Sujets proches à examiner :</strong>
<?php foreach($creation['similar_titles'] as $match): ?>
<p><?= cmsEsc($match['title']) ?></p><?php endforeach; ?></div>
<?php endif; ?>
</details>
</section><section id="cms-history">
<h2>Historique et publication</h2>
<?php if($createVersion): ?>
<h3>Version historique <?= (int)$createVersion['version'] ?></h3>
<p><?= cmsEsc($createVersion['title']) ?> — <?= cmsEsc($createVersion['recorded_at']) ?></p>
<?= cmsGuidedPreviewHtml('fiche',$createVersion['fields']) ?>
<?php if($createVersion['kind']==='atelier'): ?>
<details class="guided-group"><summary>Narrations de cette version historique — lecture seule</summary>
<?php foreach(($createVersion['atelier_scripts']['chapters']??[]) as $chapter): ?>
<h4><?= cmsEsc($chapter['id']) ?></h4><p class="preview-text"><?= cmsEsc($chapter['text']) ?></p>
<?php endforeach; ?></details>
<?php endif; ?>
<?php endif; ?>
<h3>Historique privé</h3><nav class="versions">
<?php foreach(cmsCreationVersions($creationDir,$creation['id']) as $v): ?>
<a href="?new=1&amp;cid=<?= cmsEsc($creation['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>&amp;revision=<?= (int)$v ?>#cms-history">Version <?= (int)$v ?></a>
<?php endforeach; ?></nav>
<?php $astroGap=cmsAstroPublicationGapReport($creation); ?>
<details class="guided-group" data-astro-publication-gap>
<summary>Écarts avec le modèle Astro — publication bloquée</summary>
<p class="small muted">Modèle cible : <?= cmsEsc($astroGap['native_model']) ?>.
Le formulaire actuel <?= $astroGap['form_core_complete']
    ?'couvre ses champs de travail':'contient encore des champs de travail incomplets' ?>,
mais <strong>ce brouillon ne constitue pas une page Astro prête à publier</strong>.</p>
<h3>Compléments non couverts par le formulaire</h3>
<ul><?php foreach($astroGap['not_covered'] as $gap): ?>
<li><?= cmsEsc($gap) ?></li>
<?php endforeach; ?></ul>
<h3>Contrôles et autorisations restants</h3>
<ul><?php foreach($astroGap['pending_gates'] as $gate): ?>
<li><?= cmsEsc($gate) ?></li>
<?php endforeach; ?></ul>
<p class="small muted">Ce diagnostic est indicatif et n’accorde aucun droit de publication.</p>
</details>
<p class="small muted">Ce brouillon ne crée pas encore de page publique.
La génération Astro et la publication feront l'objet d'un circuit séparé,
avec validation humaine et tests.</p>
</section>
<?php endif; ?>
<?php elseif($selected): ?>
<p><a href="?<?= cmsEsc($filtersUrl) ?>">Retour à la bibliothèque (filtres conservés)</a> · <a href="<?= cmsEsc($selected['url']) ?>" target="_blank"
 rel="noopener noreferrer">Consulter la page actuellement publiée</a></p>
<section id="cms-work-resume" class="work-resume<?= $staleDraft?' work-resume--warning':'' ?>" data-work-resume>
<div>
<p class="work-resume__eyebrow"><?= $staleDraft?'Version source à vérifier':($studioLinked!==null||$latest?'Travail déjà enregistré':'Commencer la modification') ?></p>
<h2><?= $staleDraft?'Modifications conservées — relecture nécessaire':($studioLinked!==null||$latest?'Modifications en cours':'Modifier ce contenu') ?></h2>
<p><strong><?= cmsEsc($selected['title']) ?></strong>.
<?php if($staleDraft): ?>
La source a changé : comparez les versions avant de poursuivre, sans écraser le brouillon.
<?php elseif($studioLinked!==null): ?>
Un brouillon de travail existe déjà pour cette fiche. Retrouvez vos modifications<?= $selected['kind']==='atelier'?' et le guide audio facultatif':'' ?>.
<?php elseif($selected['kind']==='atelier'): ?>
Préparez le brouillon de travail de cet atelier ; vos anciennes versions restent accessibles.
<?php elseif($latest): ?>
Votre proposition privée v<?= (int)$latest['version'] ?> est disponible. Elle n’a pas modifié le site publié.
<?php else: ?>
Modifiez la fiche et enregistrez une première version privée, sans modifier la page publiée.
<?php endif; ?></p>
</div>
<?php if($studioLinked!==null): ?>
<div class="work-resume__actions">
<a class="btn" data-work-resume-action href="?new=1&amp;cid=<?= cmsEsc($studioLinked['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>#cms-new-content">Reprendre le brouillon de travail</a>
<a href="#cms-history">Historique</a>
</div>
<?php elseif($selected['kind']==='atelier' && !$staleDraft): ?>
<?php if($selectedCanonical && $guidedSelected && $guidedSelected['model']==='cookingWorkshopGuides'): ?>
<form method="post" class="work-resume__form" data-studio-transition>
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="source_id" value="<?= cmsEsc($selected['id']) ?>">
<input type="hidden" name="source_fingerprint" value="<?= cmsEsc($selected['fingerprint']) ?>">
<input type="hidden" name="canonical_fingerprint" value="<?= cmsEsc($selectedCanonical['fingerprint']) ?>">
<input type="hidden" name="expected_version" value="<?= (int)($latest['version']??0) ?>">
<label><input type="checkbox" name="transition_confirm" value="1" required>
Je confirme la reprise de cette fiche dans un brouillon lié, en conservant l’historique.</label>
<button name="studio_transition" value="1">Ouvrir le brouillon de travail</button>
</form>
<?php else: ?><p class="note" role="status">Brouillon lié indisponible : la source ou le modèle doit être vérifié.</p><?php endif; ?>
<?php elseif($staleDraft): ?>
<div class="work-resume__actions"><a class="btn" data-work-resume-action href="#cms-history">Comparer les versions</a></div>
<?php else: ?>
<div class="work-resume__actions"><a class="btn" data-work-resume-action href="#cms-content"><?= $latest?'Reprendre mes modifications':'Modifier ce contenu' ?></a>
<a href="#cms-preview">Consulter l’aperçu</a></div>
<?php endif; ?>
</section>
<section id="cms-general"><span class="badge"><?= cmsEsc($kindLabels[$selected['kind']]??'Contenu') ?></span>
<h2><?= cmsEsc($selected['title']) ?></h2>
<details class="guided-group"><summary>Informations techniques de la fiche</summary><p class="small muted">Identifiant stable : <?= cmsEsc($selected['id']) ?> · Empreinte de la source :
<code><?= cmsEsc($selected['fingerprint']) ?></code></p></details>
<p class="summary"><strong>Présentation actuellement utilisée par le catalogue social :</strong>
<?= cmsEsc($selected['summary']) ?></p></section>
<?= cmsStudioNavigationHtml() ?>
<div class="grid studio-preview-layout">
<section>
<?php if($studioLinked===null): ?>
<h2><?= $latest?'Modifier la proposition (version '.(int)$latest['version'].')':'Créer une proposition' ?></h2>
<p class="small muted">Modifiez les champs de cette fiche ci-dessous. Chaque enregistrement crée
un brouillon privé : il ne modifie pas la page publiée, les médias ni les MP3.</p>
<?php if(!$selectedCanonical): ?>
<p class="note" role="status">L'index des versions complètes Astro n'est pas disponible sur ce serveur.
Vous pouvez préparer le texte d'une proposition, mais les changements structurés restent
bloqués jusqu'à la mise en place et la vérification de cet index.</p>
<?php else: ?>
<details class="guided-group"><summary>Protection de la version publiée</summary><p class="small muted">Version complète Astro protégée :
<code><?= cmsEsc(substr($selectedCanonical['fingerprint'],0,16)) ?></code>
(<?= cmsEsc($selectedCanonical['model']) ?>).
Toute modification de la fiche d'origine exige une nouvelle revue.</p></details>
<?php endif; ?>
<?php if($guidedContractError): ?>
<p class="note" role="alert">Les champs guidés de cette fiche sont momentanément
indisponibles : le manifeste éditorial ne correspond pas à toutes les pages publiées.
Une correction du modèle et une nouvelle réception technique sont nécessaires.
Les brouillons déjà enregistrés restent conservés.</p>
<?php endif; ?>
<?php if($staleDraft): ?><p class="note" role="alert">
La page d'origine a changé depuis cette proposition. Nouvelle sauvegarde bloquée pour éviter
d'écraser une version récente. Comparer la source et reprendre le travail après relecture.
</p><?php endif; ?>
<form method="post" class="stack" id="cms-fields" data-studio-edit>
<h3 id="cms-content">Contenu de la fiche</h3>
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="source_id" value="<?= cmsEsc($selected['id']) ?>">
<input type="hidden" name="source_fingerprint" value="<?= cmsEsc($selected['fingerprint']) ?>">
<input type="hidden" name="canonical_fingerprint"
 value="<?= cmsEsc($selectedCanonical['fingerprint']??'') ?>">
<input type="hidden" name="expected_version" value="<?= $latest?(int)$latest['version']:0 ?>">
<input type="hidden" name="editor_mode" value="<?= cmsEsc($editorMode) ?>">
<label>Titre proposé<textarea name="title" required maxlength="180" rows="2"
 class="title-editor"><?= cmsEsc($latest['title']??$selected['title']) ?></textarea></label>
<label>Résumé du catalogue (proposition)<textarea name="summary" maxlength="1500"
 rows="4"><?= cmsEsc($latest['summary']??$selected['summary']) ?></textarea></label>
<p class="small muted">Ce résumé présente la fiche dans le catalogue.
Les informations détaillées propres à chaque rubrique se modifient dans les champs guidés.</p>
<details class="guided-group editorial-note">
<summary>Texte éditorial proposé — consignes générales (facultatif)</summary>
<p class="small muted">Utilisez ce champ pour une proposition globale.
Pour modifier une étape ou un paragraphe existant, utilisez directement l'éditeur guidé.</p>
<label>Consignes de réécriture<textarea name="editorial_text" maxlength="12000" rows="5"
 placeholder="Facultatif : instructions pour une future relecture."><?= cmsEsc($latest['editorial_text']??'') ?></textarea></label>
</details>
<?php
$structureCurrent=is_array($latest['structure']??null)
    ? (string)json_encode($latest['structure'],JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)
    : '';
$structureHints=[
 'recette'=>'Ingrédients (chaînes pour recettes historiques ou objets quantité/unité/nom), étapes titre/texte, temps et portions.',
 'culture'=>'Sections composées d’un titre et de paragraphes.',
 'atelier'=>'Étapes pédagogiques, phases avec actions et scripts proposés ; les MP3 en production restent inchangés.',
 'ingredient'=>'Paragraphes détaillés, usages et conseils.',
 'technique'=>'Fournitures, étapes et alternatives.'
];
?>
<?php if($guidedEditable && $editorMode==='guided'): ?>
<div class="guided-nav">
<strong>Éditeur guidé — <?= cmsEsc($kindLabels[$selected['kind']]??'Contenu') ?></strong>
<a href="?id=<?= rawurlencode($selected['id']) ?>&amp;mode=json">Mode avancé (JSON)</a>
</div>
<p class="small muted">Dépliez les sections pour modifier chaque paragraphe, étape ou conseil.
Les lignes existantes restent au même nombre et dans le même ordre, sans perte des métadonnées.
Les fiches canoniques et les médias ne changent pas tant que les propositions n'ont pas été approuvées.
Les narrations et MP3 Coral restent entièrement protégés.</p>
<?php foreach($guidedValues as $field=>$value): ?>
<?= cmsGuidedHtml('guided['.$field.']',$value,(string)$field) ?>
<?php endforeach; ?>
<?php else: ?>
<?php if($guidedEditable): ?>
<p class="small"><a href="?id=<?= rawurlencode($selected['id']) ?>">Utiliser l'éditeur guidé</a></p>
<?php elseif($guidedSelected && !$guidedSelected['editable']): ?>
<p class="note">Cet atelier utilise le parcours audio validé : les phases restent protégées.
Décrivez les changements souhaités dans le texte éditorial ou dans un brouillon avancé.
Aucune modification de script ou de MP3 n'est appliquée.</p>
<?php endif; ?>
<label>Mode expert — proposition structurée JSON (facultatif)
<textarea name="structure_json" maxlength="20000" rows="10"
 spellcheck="false"><?= cmsEsc($structureCurrent) ?></textarea></label>
<p class="small muted"><?= cmsEsc($structureHints[$selected['kind']]??'') ?>
Seuls les champs présents constituent une proposition de modification : les autres données de la fiche ne sont pas effacées.
La sauvegarde n'écrit aucun fichier Astro, média ou MP3. Pour une structure complète,
une relecture des modèles réels et une PR restent nécessaires.</p>
<?php endif; ?>
<label>Note pour la relecture<textarea name="editor_note" maxlength="2000" rows="3"><?= cmsEsc($latest['editor_note']??'') ?></textarea></label>
<label>État privé du brouillon
<select name="state">
<option value="draft"<?= ($latest['state']??'draft')==='draft'?' selected':'' ?>>Brouillon de travail</option>
<option value="review"<?= ($latest['state']??'draft')==='review'?' selected':'' ?>>Prêt pour relecture (non publié)</option>
</select></label>
<div id="cms-save" class="actions studio-save"><button name="save" value="1"<?= $staleDraft?' disabled':'' ?>>Enregistrer une nouvelle version</button></div>
</form>
<?php else: ?><h2 id="cms-content">Édition poursuivie dans le brouillon lié</h2>
<p id="cms-save"><a href="?new=1&amp;cid=<?= cmsEsc($studioLinked['id']) ?>">Ouvrir le formulaire et enregistrer une nouvelle version</a></p><?php endif; ?>
</section>
<section id="cms-preview"><h2>Aperçu du brouillon enregistré</h2>
<?= cmsStudioVisualPreviewHtml($visualPreview,$visualReason) ?>
<h3>Champs enregistrés — lecture détaillée</h3>
<p class="small muted">Cette vue détaillée constitue une lecture privée et non une autorisation de publication.</p>
<?php if(isset($_GET['saved'])): ?><p class="notice" role="status">Nouvelle version privée enregistrée.</p><?php endif; ?>
<?php if(!$display): ?><p class="muted">Aucune version enregistrée. Complète puis sauvegarde le formulaire.</p>
<?php else: ?>
<p class="small">Version <?= (int)$display['version'] ?> ·
<?= cmsEsc($display['recorded_at']) ?> ·
<?= $display['state']==='review'?'Prêt pour relecture':'Brouillon' ?></p>
<h3><?= cmsEsc($display['title']) ?></h3>
<p class="preview-text"><?= cmsEsc($display['summary']) ?></p>
<div class="preview-text"><?= cmsEsc($display['editorial_text']) ?></div>
<?php if(is_array($display['structure']??null)): ?>
<h3>Changements proposés dans la fiche</h3>
<?= cmsGuidedPreviewHtml('fiche',$display['structure']) ?>
<details class="guided-group">
<summary>Afficher le JSON technique (mode expert)</summary>
<pre class="preview-text"><?= cmsEsc((string)json_encode($display['structure'],
JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)) ?></pre>
</details>
<?php endif; ?>
<?php if($display['editor_note']!==''): ?>
<h3>Note de relecture</h3><p class="preview-text"><?= cmsEsc($display['editor_note']) ?></p>
<?php endif; ?>
<?php endif; ?>
<?php if($latest && $latest['state']==='review'
 && is_array($latest['structure']??null) && $selected['kind']==='recette'): ?>
<h3>Préparer une modification GitHub</h3>
<p class="small muted">Télécharge une demande de modification à partir de cette version
relue. Elle ne modifie ni GitHub ni le site : le fichier devra être contrôlé
contre la recette actuelle, puis appliqué sur une branche distincte avec
diff lisible et validation humaine. Un changement de fiche bloque l'export.</p>
<form method="post">
<input type="hidden" name="csrf" value="<?= cmsEsc($_SESSION['csrf']) ?>">
<input type="hidden" name="source_id" value="<?= cmsEsc($selected['id']) ?>">
<input type="hidden" name="source_fingerprint" value="<?= cmsEsc($selected['fingerprint']) ?>">
<input type="hidden" name="canonical_fingerprint"
 value="<?= cmsEsc($selectedCanonical['fingerprint']??'') ?>">
<input type="hidden" name="export_version" value="<?= (int)$latest['version'] ?>">
<button name="export_review" value="1"<?= $staleDraft || !$selectedCanonical?' disabled':'' ?>>
Télécharger la demande de modification (JSON)</button>
</form>
<?php endif; ?>
<div id="cms-history"><h3>Historique et publication</h3>
<?php if($versions): ?><h3>Historique immuable</h3><nav class="versions" aria-label="Versions du brouillon">
<?php foreach($versions as $v): ?>
<a href="?id=<?= rawurlencode($selected['id']) ?>&amp;history=1&amp;<?= cmsEsc($filtersUrl) ?>&amp;revision=<?= (int)$v ?>#cms-history">Version <?= (int)$v ?></a>
<?php endforeach; ?></nav>
<p class="small muted">Les anciennes versions restent consultables ; seule une nouvelle sauvegarde crée une version.</p><?php endif; ?>
</div>
</section>
</div>
<section id="cms-quality" class="studio-quality">
<h2>Ce qu’il reste à faire — <?= cmsEsc($kindLabels[$selected['kind']]) ?></h2>
<?php if($selected['kind']==='recette')echo cmsCulinaryAutomaticHtml(cmsCulinaryAutomaticAudit(['kind'=>'recette','fields'=>$guidedValues],$guidedSelected['fields']??[],$guidedSelected['portionContract']??null)); ?>
<?php if($selected['kind']==='atelier'): ?>
<?php if($studioLinked!==null): ?>
<p class="note">Les modifications et le guide audio facultatif sont réunis dans le brouillon lié. Cet écran conserve les versions antérieures en lecture seule.</p>
<a class="btn" href="?new=1&amp;cid=<?= cmsEsc($studioLinked['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>#atelier-audio-draft">Préparer les narrations — 7 textes à relire</a>
<a href="?new=1&amp;cid=<?= cmsEsc($studioLinked['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>#cms-quality">Contrôler l’atelier</a>
<?php else: ?>
<div data-coral-prereception>
<p class="note">Vous pouvez modifier le contenu de la fiche et enregistrer un brouillon privé. Pour détailler les étapes ou préparer un guide audio facultatif, ouvrez le brouillon de travail lié à cette fiche.</p>
<p>Les enregistrements audio déjà publiés sont conservés. Préparer un guide audio n’est pas nécessaire pour enregistrer vos modifications.</p>
<details class="guided-group"><summary>Contrôles avancés du guide audio — neuf vérifications</summary>
<ol><li>Recette canonique et empreinte SHA256</li><li>Six phases détaillées</li><li>Sept narrations complètes</li><li>Sept visas humains de texte</li><li>Validation culinaire humaine</li><li>Droits médias et voix</li><li>Écoute des sept MP3</li><li>Mesures des durées réelles</li><li>Navigation et synchronisation mobiles</li></ol>
<p>Textes attendus : <?= cmsEsc(implode(', ',cmsAtelierScriptIds())) ?>. Aucun visa ni état audio n’est repris automatiquement.</p>
</details></div>
<p class="small muted">La reprise du brouillon de travail se fait désormais en haut de cette fiche, sans créer plusieurs versions concurrentes.</p>
<a href="#cms-work-resume">Revenir aux modifications en cours</a>
<?php endif; ?>
<?php else: ?>
<ul><?php foreach(cmsAstroPublicationCoverage()[$selected['kind']]['gates'] as $gate): ?><li><?= cmsEsc($gate) ?></li><?php endforeach; ?></ul>
<p class="small muted">Comparer le brouillon enregistré à la fiche publiée et relire les modifications. Le statut « prêt pour relecture » ne constitue pas une validation humaine ni une autorisation de publication.</p>
<?php endif; ?></section>

<?php elseif($libraryMode): ?>
<section><h2>Autres créations privées</h2>
<?php if(!$creations): ?><p>Aucun projet pour le moment.</p><?php endif; ?>
<?php foreach($creations as $item): ?>
<div class="create-card"><span class="badge"><?= cmsEsc(cmsCreationKinds()[$item['kind']]) ?></span>
<strong><?= cmsEsc($item['title']) ?></strong> · v<?= (int)$item['version'] ?>
· <?= $item['state']==='review'?'À relire':'Brouillon' ?>
<p><a href="?new=1&amp;cid=<?= cmsEsc($item['id']) ?>&amp;<?= cmsEsc($filtersUrl) ?>">Ouvrir ce projet</a></p></div>
<?php endforeach; ?>
</section>
<section><h2>Contenus disponibles à la préparation</h2>
<p class="small muted"><?= count($catalog) ?> contenus reconnus dans le catalogue public actuel.
Cette liste n'est ni un calendrier ni une file de validation sociale.</p>
<div class="cards">
<?php foreach($shown as $src): ?>
<article class="card">
<?php if($src['image_url']): ?>
<img src="<?= cmsEsc($src['image_url']) ?>" width="82" height="82" loading="lazy" alt="">
<?php endif; ?>
<div class="card-text"><span class="badge"><?= cmsEsc($kindLabels[$src['kind']]??'Contenu') ?></span>
<h3><?= cmsEsc($src['title']) ?></h3>
<?php $prev=$latestById[$src['id']]??null; ?>
<?php if($prev): ?>
<p class="small"><span class="badge"><?= $prev['state']==='review'?'Prêt pour relecture':'Brouillon' ?>
· v<?= (int)$prev['version'] ?></span></p>
<?php if(!hash_equals($prev['source_fingerprint'],$src['fingerprint'])||($prev['studio_source_stale']??false)): ?>
<p class="small note">Source actualisée depuis le brouillon : relecture nécessaire.</p>
<?php endif; ?>
<?php endif; ?>
<?php $workLinked=in_array($src['kind'],['atelier','culture'],true)?cmsStudioLinkedDraft($creations,$src['id']):null; ?>
<a class="btn" data-library-resume href="<?= $workLinked?'?new=1&amp;cid='.cmsEsc($workLinked['id']).'&amp;'.cmsEsc($filtersUrl):'?id='.rawurlencode($src['id']).'&amp;'.cmsEsc($filtersUrl) ?>"><?= $workLinked?'Reprendre le brouillon':($prev?'Voir mes modifications':'Modifier ce contenu') ?></a>
</div></article>
<?php endforeach; ?>
</div>
<?php if(!$shown): ?><p>Aucun contenu trouvé.</p><?php endif; ?>
</section>
<?php endif; ?>
<?php endif; ?>
<script nonce="<?= cmsEsc($nonce) ?>">
// Anchors keep all fields in the current document. Warn before a real page
// change (quality calculations/history) when an edit has not been saved.
document.querySelectorAll('.editor-shortcuts a, [data-studio-next-actions] a').forEach(link=>link.addEventListener('click',()=>{
  const target=document.querySelector(link.getAttribute('href'));
  if(target?.matches('details'))target.open=true;
  for(let parent=target?.parentElement;parent;parent=parent.parentElement){
    if(parent.matches('details'))parent.open=true;
  }
}));
document.addEventListener('input',event=>{
  if(!event.target.matches('[data-create-row] textarea[name$="[title]"]'))return;
  event.target.closest('[data-create-row]').querySelector('summary strong').textContent=event.target.value.trim()||'Sans titre';
});
let studioDirty=false;
// Recheck the active PHP session immediately before a human visa submission.
// The browser may retain a pre-login tab with an obsolete hidden token.
// Never suppress the server's CSRF validation or silently retry a rejected POST.
document.querySelectorAll('[data-coral-human-visas] form').forEach(form=>{
  let pending=false;
  form.addEventListener('submit',async event=>{
    if(form.dataset.csrfFresh==='1'){delete form.dataset.csrfFresh;return;}
    event.preventDefault();
    if(pending)return;
    pending=true;
    const submitter=event.submitter;
    let status=form.querySelector('[data-visa-session-status]');
    if(!status){
      status=document.createElement('p');
      status.setAttribute('role','alert');
      status.setAttribute('data-visa-session-status','');
      form.append(status);
    }
    status.textContent='Vérification de la session…';
    try{
      const response=await fetch('?session_status=1',{
        credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}
      });
      if(!response.ok){
        status.textContent='Connexion non confirmée. Ouvrez le Studio dans un nouvel onglet et reconnectez-vous, puis réessayez.';
        return;
      }
      const fresh=await response.json();
      const field=form.querySelector('input[name="csrf"]');
      if(fresh.authenticated!==true||typeof fresh.csrf!=='string'
          ||!/^([a-f0-9]{48})$/i.test(fresh.csrf)||!field){
        status.textContent='Session indisponible. Rechargez le Studio avant de valider.';
        return;
      }
      field.value=fresh.csrf;
      status.textContent='';
      form.dataset.csrfFresh='1';
      form.requestSubmit(submitter||undefined);
    }catch{
      status.textContent='Impossible de vérifier la session. Aucun visa envoyé ; réessayez après reconnexion.';
    }finally{
      pending=false;
    }
  });
});
// Activity-based renewal only: user clicks, typing and scrolling can refresh
// a real authenticated server session. No background keepalive while idle.
const studioSessionWarning=document.querySelector('#cms-session-warning');
if(studioSessionWarning){
  const sessionMessage=studioSessionWarning.querySelector('[data-session-message]');
  const sessionContinue=studioSessionWarning.querySelector('[data-session-continue]');
  const sessionLogin=studioSessionWarning.querySelector('[data-session-login]');
  let sessionDeadline=Date.now()+Number(studioSessionWarning.dataset.sessionRemaining||0)*1000;
  let lastActivityProbe=Date.now();
  let activityProbePending=false;
  let sessionEnded=false;
  const sessionDisplay=()=>{
    const remaining=Math.ceil((sessionDeadline-Date.now())/1000);
    if(sessionEnded||remaining<=0){
      studioSessionWarning.hidden=false;
      sessionMessage.textContent='Votre session est terminée. Reconnectez-vous pour retrouver cet écran.';
      sessionContinue.hidden=true;sessionLogin.hidden=false;
    }else if(remaining<=120){
      studioSessionWarning.hidden=false;
      sessionMessage.textContent='Connexion bientôt expirée : '+Math.max(1,Math.ceil(remaining/60))+' min restante(s) sans activité.';
      sessionContinue.hidden=false;sessionLogin.hidden=true;
    }else{
      studioSessionWarning.hidden=true;
    }
  };
  const sessionRefresh=async force=>{
    if(sessionEnded||activityProbePending||document.hidden)return;
    if(!force&&Date.now()-lastActivityProbe<240000)return;
    activityProbePending=true;lastActivityProbe=Date.now();
    try{
      const response=await fetch('?session_status=1',{
        credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}
      });
      if(response.status===401){sessionEnded=true;return;}
      if(!response.ok)throw new Error('SESSION_PROBE_FAILED');
      const result=await response.json();
      if(result.authenticated!==true||!Number.isInteger(result.expires_in)
          ||result.expires_in<0||result.expires_in>1800)throw new Error('SESSION_PROBE_INVALID');
      sessionDeadline=Date.now()+result.expires_in*1000;
    }catch{
      studioSessionWarning.hidden=false;
      sessionMessage.textContent='Session non vérifiée. Reconnectez-vous si nécessaire ; aucune validation n’a été envoyée.';
      sessionLogin.hidden=false;
    }finally{
      activityProbePending=false;sessionDisplay();
    }
  };
  sessionContinue.addEventListener('click',()=>sessionRefresh(true));
  document.addEventListener('pointerdown',()=>sessionRefresh(false),{passive:true});
  document.addEventListener('keydown',()=>sessionRefresh(false));
  document.addEventListener('scroll',()=>sessionRefresh(false),{passive:true,capture:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sessionRefresh(false);});
  setInterval(sessionDisplay,15000);
  sessionDisplay();
}
document.querySelectorAll('[data-studio-edit]').forEach(form=>{
  form.addEventListener('input',()=>{studioDirty=true;});
  form.addEventListener('change',()=>{studioDirty=true;});
  form.addEventListener('submit',event=>{
    if(event.submitter?.name!=='coral_prepare')studioDirty=false;
  });
});
window.addEventListener('beforeunload',event=>{
  if(studioDirty){event.preventDefault();event.returnValue='';}
});
// Create a local, editable proposal only after the source-bound workshop has
// been saved. No API, TTS or writes occur here; the regular save owns versioning.
document.querySelector('[data-atelier-prefill]')?.addEventListener('click',event=>{
  const button=event.currentTarget;
  const section=button.closest('#cms-audio');
  const form=button.closest('form');
  const status=section?.querySelector('[data-atelier-prefill-status]');
  const say=message=>{if(status)status.textContent=message;};
  if(!section||!form||studioDirty){
    say('Enregistrez d’abord les modifications en cours, puis préparez les textes.');
    return;
  }
  const template=section.querySelector('template[data-atelier-prefill-template]');
  const rows=[...((template?.content.querySelectorAll('[data-audio-chapter]'))||[])];
  const noteRows=[...((template?.content.querySelectorAll('[data-audio-note]'))||[])];
  if(rows.length!==7||noteRows.length!==7
     ||noteRows.some((row,i)=>Number(row.dataset.audioNote)!==i)){
    say('Préparation indisponible : les sept chapitres ne sont pas complets.');
    return;
  }
  const inputs=rows.map((row,i)=>{
    if(Number(row.dataset.audioChapter)!==i)return null;
    return form.elements.namedItem('atelier_scripts[chapters]['+i+'][text]');
  });
  const notes=rows.map((_,i)=>form.elements.namedItem('atelier_scripts[chapters]['+i+'][editorNote]'));
  if(inputs.some(el=>!(el instanceof HTMLTextAreaElement))
     ||notes.some(el=>!(el instanceof HTMLTextAreaElement))
     ||inputs.some(el=>el.value.trim()!=='')
     ||notes.some(el=>el.value.trim()!=='')){
    say('Des textes ou des notes existent déjà : rien n’a été remplacé.');
    return;
  }
  rows.forEach((row,i)=>{
    inputs[i].value=row.textContent||'';
    notes[i].value=noteRows[i].textContent||'';
    inputs[i].dispatchEvent(new Event('input',{bubbles:true}));
    notes[i].dispatchEvent(new Event('input',{bubbles:true}));
  });
  section.open=true;
  button.disabled=true;
  say('Sept pré-brouillons remplis, sans validation ni audio. Relisez-les puis cliquez sur « Enregistrer une nouvelle version privée ».');
});
document.querySelector('[data-studio-transition]')?.addEventListener('submit',event=>{
  if(studioDirty){event.preventDefault();window.alert('Enregistrez les modifications de la fiche avant de préparer le brouillon lié.');}
});
document.querySelector('#cms-new-editor')?.addEventListener('submit',event=>{
  if(event.submitter?.name!=='coral_prepare')return;
  if(studioDirty){
    event.preventDefault();
    window.alert('Enregistrez d’abord l’atelier et ses six phases avant de préparer les sept narrations. Aucun texte n’a été transmis.');
    return;
  }
  if(event.currentTarget.dataset.coralSubmitting==='1'){event.preventDefault();return;}
  event.currentTarget.dataset.coralSubmitting='1';
  event.submitter.setAttribute('aria-disabled','true');
});
document.querySelector('#cms-new-editor')?.addEventListener('submit',event=>{
  if(event.submitter?.name!=='ai_content_generate')return;
  if(event.currentTarget.dataset.generating==='1'){event.preventDefault();return;}
  event.currentTarget.dataset.generating='1';
  event.submitter.setAttribute('aria-disabled','true');
  const status=event.currentTarget.querySelector('[data-ai-content-status]');
  if(status)status.textContent='Génération en cours… Votre saisie reste dans ce formulaire.';
});
document.querySelectorAll('[data-create-add]').forEach(button=>{
  button.addEventListener('click',()=>{
    const target=button.dataset.createAdd;
    const container=document.querySelector('[data-create-rows="'+target+'"]');
    if(!container)return;
    const rows=container.querySelectorAll('[data-create-row]');
    if(!rows.length||rows.length>=25)return;
    const clone=rows[rows.length-1].cloneNode(true);
    const ids=[...container.querySelectorAll('textarea[name]')]
      .map(el=>el.name.match(/\[(\d+)\]\[/))
      .filter(Boolean).map(m=>Number(m[1]));
    const next=Math.max(-1,...ids)+1;
    clone.querySelectorAll('textarea').forEach(el=>{
      el.name=el.name.replace(/\[\d+\]\[/,'['+next+'][');
      el.value='';
    });
    clone.querySelector('strong').textContent='Nouvel élément';
    clone.open=true;studioDirty=true;
    container.append(clone);
  });
});
// Visual preview reads only a SAVED version. It never sends draft data to the public URL.
document.querySelectorAll('[data-visual-preview]').forEach(panel=>{
  const frame=panel.querySelector('iframe');
  const status=panel.querySelector('[data-visual-status]');
  const say=message=>{status.textContent=message;};
  frame.addEventListener('load',()=>{
    try{
      const raw=Uint8Array.from(atob(panel.dataset.changes),c=>c.charCodeAt(0));
      const changes=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
      const doc=frame.contentDocument;
      const main=doc?.querySelector('main');
      if(!main||!Array.isArray(changes))throw Error('PREVIEW_DOCUMENT');
      // Do not enable page scripts: the iframe is same-origin, but sandboxed.
      const norm=text=>text.replace(/\s+/gu,' ').trim();
      const texts=[];
      const walker=doc.createTreeWalker(main,NodeFilter.SHOW_TEXT);
      for(let node;node=walker.nextNode();){
        if(node.parentElement?.closest('script,style,noscript,template,svg'))continue;
        if(norm(node.nodeValue||''))texts.push(node);
      }
      const patches=[];
      const locked=new Set();
      let missing=0;
      for(const item of changes){
        if(!item||typeof item.from!=='string'||typeof item.to!=='string'
          ||typeof item.path!=='string')throw Error('PREVIEW_PATCH');
        if(item.from===item.to)continue;
        // Short labels and bare numbers have no safe semantic anchor in the
        // published DOM. Refuse a guessed replacement rather than patching
        // the wrong element even when its text happens to be unique.
        if(item.path!=='title' && (item.from.trim().length<12
          || /^\d+(?:[.,]\d+)?$/.test(item.from.trim()))){missing++;continue;}
        let found;
        if(item.path==='title'){
          const heading=main.querySelector('h1');
          if(heading&&norm(heading.textContent)===norm(item.from)&&heading.childNodes.length===1
            &&heading.firstChild.nodeType===Node.TEXT_NODE)found=heading.firstChild;
        }else{
          const candidates=texts.filter(node=>norm(node.nodeValue||'')===norm(item.from));
          if(candidates.length===1)found=candidates[0];
        }
        if(!found||locked.has(found)){missing++;continue;}
        locked.add(found);patches.push([found,item.to]);
      }
      if(missing){
        say('Aperçu incomplet : '+missing+' modification(s) ne correspondent pas exactement à la page publiée. Le rendu affiché reste la version publiée ; consultez les champs enregistrés ci-dessous.');
        return;
      }
      for(const [node,value] of patches)node.nodeValue=value;
      say(patches.length
        ? 'Aperçu comparatif : '+patches.length+' modification(s) textuelle(s) reportée(s) dans le vrai gabarit publié. Vérifiez la mise en page, puis relisez les champs ci-dessous.'
        : 'Aucune modification textuelle visible dans cette version. Le gabarit affiché correspond à la page publiée.');
    }catch(e){
      say('Impossible de vérifier la correspondance avec la page publique. Le brouillon privé n’a pas été affiché dans ce gabarit : utilisez les champs enregistrés ci-dessous.');
    }
  });
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-create-remove]');
  if(!button)return;
  const row=button.closest('[data-create-row]');
  const group=row?.parentElement;
  if(!row||!group)return;
  studioDirty=true;
  if(group.querySelectorAll('[data-create-row]').length>1)row.remove();
  else row.querySelectorAll('textarea').forEach(el=>{el.value='';});
});
</script>
</main></body></html>
