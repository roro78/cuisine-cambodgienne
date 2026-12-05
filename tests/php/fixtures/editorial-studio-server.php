<?php
declare(strict_types=1);
// Synthetic loopback fixture only. No live sessions, credentials or providers.
$base=realpath($argv[1]??'');$dist=realpath($argv[2]??'');
if(!is_string($base)||!is_string($dist)||!str_starts_with(basename($base),'cdc-studio-browser-'))
    throw new RuntimeException('FIXTURE_PATH');
$repo=dirname(__DIR__,3);$public=$base.'/site/public/gestion-contenus';
mkdir($public,0700,true);mkdir($base.'/sessions',0700);
$private=$base.'/.cuisine-asset-portal';mkdir($private,0700);
foreach(['social-feed.json','editorial-source-index.json','editorial-guided-fields.json'] as $name)
    copy($dist.'/'.$name,$base.'/'.$name);
foreach(['index.php','publication-gap-audit.php','coral-v2-ai.php','coral-real-speech-request.php','coral-real-speech-bridge.php','narrations-export.php',
    'coral-astro-review.php','coral-scoped-staging.php','coral-scoped-studio-release.php','coral-scoped-publisher.php'] as $name)
    copy($repo.'/public/gestion-contenus/'.$name,$public.'/'.$name);
copy($dist.'/gestion-contenus/coral-v2-contract.json',$public.'/coral-v2-contract.json');
$lib=file_get_contents($repo.'/public/gestion-contenus/lib.php');
foreach(['cmsGetFeed','cmsGetEditorialIndex','cmsGetGuidedFields'] as $fn)
    $lib=str_replace('function '.$fn.'(','function fixtureOriginal'.$fn.'(',$lib);
// Windows cannot model POSIX permission bits. Linux CI exercises real 0700/0600
// checks; the Windows-only temporary copy permits UI testing, not permission proof.
if(PHP_OS_FAMILY==='Windows'){
    $lib=str_replace('fileperms(','studioFixturePermissions(',$lib);
    $lib.="\nfunction studioFixturePermissions(string \$p):int{return fileperms(\$p)&~0077;}\n";
}
file_put_contents($public.'/lib.php',$lib);
require_once $public.'/lib.php';
$catalog=cmsSourceList(json_decode(file_get_contents($base.'/social-feed.json'),true));
$canonical=cmsCanonicalSourceList(json_decode(file_get_contents($base.'/editorial-source-index.json'),true),$catalog);
$guided=cmsGuidedSourceList(json_decode(file_get_contents($base.'/editorial-guided-fields.json'),true),$canonical);
$workshop=null;
foreach($catalog as $id=>$source){
    if($source['kind']==='atelier'&&str_contains($id,'bai-sach-chrouk')){$workshop=$source;break;}
}
if($workshop===null)throw new RuntimeException('FIXTURE_WORKSHOP');
$id=$workshop['id'];
cmsSave($private,$workshop,['title'=>$workshop['title'],'summary'=>$workshop['summary'],
    'editorial_text'=>'PRIVATE_HISTORY_ONLY','editor_note'=>'Version historique à conserver',
    'state'=>'draft','structure_json'=>json_encode(['schema_version'=>1]+$guided[$id]['fields'],JSON_THROW_ON_ERROR)],
    0,$workshop['fingerprint'],$canonical[$id],$canonical[$id]['fingerprint']);
cmsCreationSave($private,['kind'=>'recette','title'=>'Projet synthétique de calendrier pour tests',
    'angle'=>'Test de calendrier privé','summary'=>'Essai local','fields'=>[],'state'=>'draft'],$catalog,0);
$fixtureConfig=['admin_user'=>'fixture-admin','password_hash'=>password_hash('synthetic-login-only',PASSWORD_DEFAULT)];
$configSource='<?php $cfg='.var_export($fixtureConfig,true).';';
if(in_array($argv[3]??'',['visuals','combined'],true)){
    $configSource.= <<<'VISUALCFG'
$cfg['editorial_visuals']=['enabled'=>true,'qualified'=>true,'max_attempts_per_day'=>2,
'reserve_usd_cents_per_attempt'=>50,'max_reserved_usd_cents_per_month'=>200,
'provider_label'=>'synthetic-provider','model_label'=>'synthetic-model','adapter'=>static function(array $r):string{
    if(($r['contract']??null)!=='cdc-private-visual-request-v1')throw new RuntimeException('FIXTURE_CONTRACT');
    $im=imagecreatetruecolor(1536,1024);imagefill($im,0,0,imagecolorallocate($im,90,140,90));
    $count=$GLOBALS['fixtureRoot'].'/visual-calls.txt';file_put_contents($count,(string)((int)@file_get_contents($count)+1));
    ob_start();imagepng($im);$png=ob_get_clean();imagedestroy($im);return $png;
}];
VISUALCFG;
}
if(($argv[3]??'')==='async'){
    copy(__DIR__.'/editorial-ai-content.php',$base.'/ai-fixture.php');file_put_contents($base.'/calls.txt','0');
    $configSource.= <<<'ASYNC'
require_once $GLOBALS['fixtureRoot'].'/ai-fixture.php';
$cfg['editorial_ai_content']=['enabled'=>true,'qualified'=>true,'mode'=>'async','provider_label'=>'synthetic-browser','model_label'=>'synthetic-model','max_attempts_per_day'=>2,
'submit'=>static function(array $r,string $id):array{
    $base=$GLOBALS['fixtureRoot'];file_put_contents($base.'/calls.txt',(string)((int)file_get_contents($base.'/calls.txt')+1));
    file_put_contents($base.'/job-'.$id.'.json',json_encode(['kind'=>$r['brief']['kind'],'polls'=>0]));return ['id'=>$id,'status'=>'queued'];
},'poll'=>static function(string $id):array{
    $file=$GLOBALS['fixtureRoot'].'/job-'.$id.'.json';$j=json_decode(file_get_contents($file),true);
    $first=$j['polls']++===0;file_put_contents($file,json_encode($j));
    return $first?['id'=>$id,'status'=>'running']:['id'=>$id,'status'=>'succeeded','result'=>json_encode(contentFixture($j['kind']),JSON_THROW_ON_ERROR)];
}];
ASYNC;
}
if(in_array($argv[3]??'',['combined','complete'],true)){
    $port=filter_var($argv[4]??'',FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>65535]]);
    if($port===false)throw new RuntimeException('FIXTURE_GATEWAY_PORT');
    require_once __DIR__.'/editorial-ai-content.php';
    file_put_contents($base.'/candidate.json',json_encode(contentFixture('recette'),JSON_THROW_ON_ERROR));
    copy($repo.'/public/gestion-contenus/content-gateway-adapter.php',$public.'/content-gateway-adapter.php');
    $configSource.='$fixturePort='.(int)$port.';';
    $configSource.= <<<'COMBINED'
require_once $GLOBALS['fixtureRoot'].'/site/public/gestion-contenus/content-gateway-adapter.php';
$fixtureToken=str_repeat('synthetic-local-job-token-',2);
$fixtureTransport=static function(string $url,?string $body,string $token)use($fixturePort):string{
    $id=basename($url);if(!preg_match('/^[a-f0-9]{48}$/D',$id))throw new RuntimeException('FIXTURE_JOB_ID');
    $options=['method'=>$body===null?'GET':'PUT','header'=>'Content-Type: application/json'."\r\n".'Authorization: Bearer '.$token,
        'timeout'=>5,'follow_location'=>0];if($body!==null)$options['content']=$body;
    $raw=file_get_contents('http://127.0.0.1:'.$fixturePort.'/editorial-ai/v1/jobs/'.$id,false,stream_context_create(['http'=>$options]));
    if(!is_string($raw))throw new RuntimeException('FIXTURE_JOB_HTTP');return $raw;
};
$fixtureBase='https://n8n.orvekio.com/editorial-ai/v1/jobs';
$cfg['editorial_ai_content']=['enabled'=>true,'qualified'=>true,'mode'=>'async','provider_label'=>'synthetic-local-worker','model_label'=>'synthetic-model','max_attempts_per_day'=>2,
 'submit'=>static fn(array $r,string $id):array=>cmsAiContentJobTransport($fixtureBase,$fixtureToken,$id,$r,$fixtureTransport),
 'poll'=>static fn(string $id):array=>cmsAiContentJobTransport($fixtureBase,$fixtureToken,$id,null,$fixtureTransport)];
COMBINED;
}
if(($argv[3]??'')==='complete'){
    $index=(string)file_get_contents($public.'/index.php');
    $debug="error_log('[SYNTHETIC_CORAL_FAILURE] '.(preg_match('/^[A-Z_]+$/D',\$e->getMessage())?\$e->getMessage():'TEST_FAILURE')); ";
    $index=str_replace("\$error='Suivi Coral",$debug."\$error='Suivi Coral",$index);
    file_put_contents($public.'/index.php',$index); // synthetic copy only, fixed error code only
    require_once __DIR__.'/editorial-workshop-proposal.php';$full=completeWorkshopFixture($dist);
    $completeCreation=cmsCreationSave($private,['kind'=>'atelier','title'=>$full['draft']['title'],
        'angle'=>$full['draft']['angle'],'fields'=>[],'state'=>'draft',
        'atelier_reference'=>$full['draft']['atelier_reference']],$catalog,0);
    file_put_contents($base.'/candidate.json',json_encode([...$full['phase'],'chapters'=>$full['chapters']],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
    $expires=min(time()+3600,(new DateTimeImmutable('last day of this month 23:59:59',new DateTimeZone('UTC')))->getTimestamp());
    $grant=['coral_v2_qualified'=>true,'workshop_complete_qualified'=>true,
        'workshop_creation_id'=>$completeCreation['id'],'workshop_recipe_sha256'=>$full['request']['canonical_fingerprint'],
        'workshop_expires_at'=>gmdate('Y-m-d\TH:i:s\Z',$expires),'workshop_research'=>$full['research']];
    $configSource.='$cfg[\'editorial_ai_content\']=array_merge($cfg[\'editorial_ai_content\'],'.var_export($grant,true).');';
}
file_put_contents($private.'/config.php',$configSource.'return $cfg;');chmod($private.'/config.php',0600);
$router= <<<'PHP'
<?php
$GLOBALS['fixtureRoot']=__DIR__;
$_SERVER['HTTPS']='on';
session_save_path(__DIR__.'/sessions');
function cmsGetFeed():?array{return json_decode(file_get_contents(__DIR__.'/social-feed.json'),true);}
function cmsGetEditorialIndex():?array{return json_decode(file_get_contents(__DIR__.'/editorial-source-index.json'),true);}
function cmsGetGuidedFields():?array{return json_decode(file_get_contents(__DIR__.'/editorial-guided-fields.json'),true);}
require __DIR__.'/site/public/gestion-contenus/index.php';
PHP;
file_put_contents($base.'/router.php',$router);
$fixtureOutput=['id'=>$id,'legacy'=>cmsDraftDir($private).'/'.cmsKey($id).'.0001.json',
    'categories'=>array_map(static fn(string $kind):string=>array_values(array_filter(
        array_keys($catalog),static fn(string $id):bool=>str_starts_with($id,$kind.':')))[0],
        ['recette','culture','ingredient','technique'])];
if(isset($completeCreation))$fixtureOutput['workshop_creation_id']=$completeCreation['id'];
echo json_encode($fixtureOutput,JSON_THROW_ON_ERROR);
