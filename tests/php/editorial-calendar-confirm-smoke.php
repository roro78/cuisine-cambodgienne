<?php
declare(strict_types=1);
require_once __DIR__.'/../../public/gestion-contenus/lib.php';
function calendarCheck(bool $ok,string $label): void {
    if(!$ok)throw new RuntimeException('CALENDAR_BATCH_TEST_'.$label);
}
function calendarReject(callable $run,string $error): void {
    try{$run();}catch(RuntimeException $e){calendarCheck($e->getMessage()===$error,$error);return;}
    calendarCheck(false,$error.'_NOT_THROWN');
}
function calendarRemove(string $path): void {
    if(!is_dir($path)){unlink($path);return;}
    foreach(scandir($path) as $name)if(!in_array($name,['.','..'],true))calendarRemove($path.'/'.$name);
    rmdir($path);
}
function calendarInput(string $kind,string $title,string $date=''): array {
    return ['kind'=>$kind,'title'=>$title,'angle'=>'Brouillon privé témoin',
        'summary'=>'Périmètre de test.','fields'=>[],'state'=>'draft','target_date'=>$date];
}
if(($argv[1]??null)==='hold'){
    cmsCreationWriteLocked(cmsCreationDir($argv[2]),static function(): void {
        fwrite(STDOUT,"locked\n");fflush(STDOUT);
        if(fgets(STDIN)!=="release\n")throw new RuntimeException('TEST_PROCESS_INPUT');
    });
    exit;
}
$private=sys_get_temp_dir().'/cdc-calendar-batch-'.bin2hex(random_bytes(6));mkdir($private,0700);
try{
    $dir=cmsCreationDir($private);
    $a=calendarInput('recette','Soupe témoin de test');
    $b=calendarInput('ingredient','Galanga témoin');
    $first=cmsCreationSave($private,$a,[],0);
    $second=cmsCreationSave($private,$b,[],0);
    $atelier=cmsCreationSave($private,calendarInput('atelier','Atelier Coral témoin'),[],0);
    $ids=[$first['id'],$second['id'],$atelier['id']];
    $start='2026-12-07';
    $preview=static fn():array=>cmsCalendarSuggest(cmsCreationList($dir),[],$ids,$start,2,2)['proposals'];
    $apply=static fn(array $expected):array=>cmsCalendarApply($private,[],$ids,$start,2,2,$expected);
    $receipt=$preview();
    calendarCheck(count($receipt)===2,'TWO_ELIGIBLE_ONE_ATELIER_EXCLUDED');
    $line=$dir.'/'.$first['id'].'.0001.json';$sha=hash_file('sha256',$line);
    $updated=$a;$updated['summary']='Modifié entre-temps dans un autre onglet.';
    $saved=cmsCreationSave($private,$updated,[],1,$first['id']);
    calendarReject(static fn()=>$apply($receipt),'CALENDAR_CONFIRM_STALE');
    calendarCheck(cmsCreationRead($dir,$second['id'])===$second,'NO_PARTIAL_ON_STALE_RECORD');
    $receipt=$preview();
    $proc=proc_open([PHP_BINARY,__FILE__,'hold',$private],
        [['pipe','r'],['pipe','w'],['pipe','w']],$pipes);
    if(!is_resource($proc))throw new RuntimeException('TEST_PROCESS');
    try{
        calendarCheck(fgets($pipes[1])==="locked\n",'SEPARATE_WORKER_LOCKED');
        calendarReject(static fn()=>$apply($receipt),'CREATION_LOCK');
        calendarReject(static fn()=>cmsCreationSave($private,$updated,[],2,$first['id']),'CREATION_LOCK');
    }finally{
        fwrite($pipes[0],"release\n");
        foreach($pipes as $pipe)fclose($pipe);
        calendarCheck(proc_close($proc)===0,'SEPARATE_WORKER_RELEASED');
    }
    calendarCheck(cmsCreationRead($dir,$first['id'])===$saved,'NO_WRITE_WHILE_LOCKED');
    $installed=$apply($receipt);
    calendarCheck($installed===$receipt,'EXACT_CONFIRMED_DATES');
    calendarCheck(cmsCreationGeneration($dir)!=='initial','COMMITTED_GENERATION');
    $after=cmsCreationList($dir);
    foreach($installed as $p)calendarCheck($after[$p['id']]['target_date']===$p['target_date']
        &&$after[$p['id']]['version']===$p['version']+1
        &&$after[$p['id']]['reviewed']===false,'VERSION_ONLY_NO_PUBLICATION');
    calendarCheck(is_file($dir.'/'.$first['id'].'.0003.json')
        &&is_file($dir.'/'.$second['id'].'.0002.json'),'LEGACY_FILENAMES_RETAINED');
    calendarCheck($after[$atelier['id']]===$atelier&&hash_file('sha256',$line)===$sha,
        'HISTORICAL_AND_WORKSHOP_UNCHANGED');
    calendarReject(static fn()=>$apply($receipt),'CALENDAR_CONFIRM_STALE');
    $pending=$dir.'/.calendar-batch-pending';mkdir($pending,0700);
    try{
        calendarReject(static fn()=>cmsCreationList($dir),'CALENDAR_BATCH_PENDING');
        calendarReject(static fn()=>cmsCreationRead($dir,$second['id']),'CALENDAR_BATCH_PENDING');
        calendarReject(static fn()=>cmsCreationSave($private,$updated,[],3,$first['id']),'CALENDAR_BATCH_PENDING');
    }finally{rmdir($pending);}
    calendarCheck(cmsCreationList($dir)===$after,'NORMAL_READING_AFTER_VERIFIED_RECOVERY');
    echo "CMS_CALENDAR_CONFIRM_BATCH_PASS (stale/edit interlock, OS process contention, append-only historical versions, pending crash gate)\n";
}finally{calendarRemove($private);}
