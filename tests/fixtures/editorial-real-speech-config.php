<?php
/** Synthetic storage and closed loopback gateway only. Never copy to OVH. */
$fixturePort=(int)file_get_contents($GLOBALS['fixtureRoot'].'/tts-port.txt');
if($fixturePort<1024||$fixturePort>65535)throw new RuntimeException('FIXTURE_PORT');
$cfg['editorial_real_speech_fixture']=static function(string $id,string $verb,?array $request=null)use($fixturePort):array|string{
    if(!preg_match('/^[a-f0-9]{48}$/D',$id)||!in_array($verb,['submit','poll','resume','preview','audio'],true))
        throw new RuntimeException('FIXTURE_OPERATION');
    $path='/editorial-ai/v1/jobs/'.$id.(in_array($verb,['resume','preview','audio'],true)?'/'.$verb:'');
    $opts=['method'=>$verb==='submit'?'PUT':($verb==='resume'?'POST':'GET'),
        'header'=>"Content-Type: application/json\r\nAuthorization: Bearer ".str_repeat('synthetic-local-tts-',3),
        'timeout'=>8,'follow_location'=>0,'ignore_errors'=>true];
    if($request!==null)$opts['content']=json_encode($request,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    $bytes=file_get_contents('http://127.0.0.1:'.$fixturePort.$path,false,stream_context_create(['http'=>$opts]),0,32000001);
    if(!is_string($bytes)||strlen($bytes)>32000000||!preg_match('~^HTTP/\S+ (?:200|202) ~',$http_response_header[0]??''))
        throw new RuntimeException('FIXTURE_HTTP');
    return in_array($verb,['preview','audio'],true)?$bytes:json_decode($bytes,true,32,JSON_THROW_ON_ERROR);
};
