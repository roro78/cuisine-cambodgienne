import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {createServer} from 'node:net';
import {chromium} from 'playwright-core';

test('Studio: public-keyword opt-in and private documentary attribution survive the real PHP editor',async()=>{
  const php=process.env.PHP_BIN||'php';
  const base=await mkdtemp(path.join(tmpdir(),'cdc-studio-browser-documentary-'));
  const dist=path.resolve(process.env.STUDIO_DOCUMENTARY_DIST||'dist');
  let server,browser;
  try{
    execFileSync(php,['tests/php/fixtures/editorial-studio-server.php',base,dist,'async']);
    const privateDir=path.join(base,'.cuisine-asset-portal');
    const config=path.join(privateDir,'config.php');
    const originalConfig=await readFile(config,'utf8');
    const fixtureIndex=path.join(base,'site/public/gestion-contenus/index.php');
    const realIndex=await readFile(fixtureIndex,'utf8');
    const exactCall='cmsCultureResearchFetch($query)';
    assert.equal(realIndex.split(exactCall).length,2,'only the external search transport is replaced');
    await writeFile(fixtureIndex,realIndex.replace(exactCall,`cmsCultureResearchFetch($query,static function(string $url):string{
        if(!str_starts_with($url,'https://api.crossref.org/works?')||!str_contains($url,'tissage%20Cambodia%20Khmer')||str_contains($url,'NOTE_PRIVEE'))
            throw new RuntimeException('FIXTURE_RESEARCH_SCOPE');
        file_put_contents($GLOBALS['fixtureRoot'].'/crossref-calls.txt','1',FILE_APPEND);
        return json_encode(['status'=>'ok','message-type'=>'work-list','message'=>['items'=>[[
            'type'=>'journal-article','DOI'=>'10.1234/fixture-weaving','title'=>['Tissage au Cambodge'],
            'container-title'=>['Revue fictive'], 'abstract'=>'Ce test synthétique de tissage au Cambodge ne constitue pas un fait.']]]],JSON_THROW_ON_ERROR);
    })`));
    const first='Le registre fictif décrit deux méthodes de tissage lors de la démonstration.';
    const second='Une seconde source synthétique décrit un métier à tisser dans un musée fictif.';
    const lib=path.resolve('public/gestion-contenus/lib.php');
    const record={kind:'culture',title:'Fiche du tissage documentaire de test',
      angle:'Angle synthétique sans contenu réel',summary:'Exemple synthétique',
      state:'draft',target_date:'',research_note:'NOTE_PRIVEE',fields:{
        eyebrow:'Archives',intro:'Présentation synthétique',seoDescription:'Description synthétique',readingTime:'1 min',
        sections:[{title:'Geste',paragraphs:'Un paragraphe synthétique.'},{title:'Contexte',paragraphs:'Autre paragraphe de test.'}]},
      culture_evidence:{version:1,items:[...[first,second].map((claim,i)=>({
        claim,source_label:'Note synthétique '+i,source_url:'https://example.org/ref'+i,
        status:'checked',checked_on:'2026-11-25',note:'NOTE_PRIVEE'})),{
        claim:'Autre point en attente',source_label:'Piste',source_url:'https://example.org/pending',status:'pending'}]}};
    const draftId=JSON.parse(execFileSync(php,['-r','require $argv[1]; echo json_encode(cmsCreationSave($argv[2],json_decode($argv[3],true,64,JSON_THROW_ON_ERROR),[],0)["id"]);',lib,privateDir,JSON.stringify(record)],{encoding:'utf8'}));
    const originalDraftPath=path.join(privateDir,'editorial-drafts','new-content',draftId+'.0001.json');
    const originalDraft=await readFile(originalDraftPath);
    const socket=createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));
    const port=socket.address().port;await new Promise(r=>socket.close(r));
    const origin='http://127.0.0.1:'+port, studio=origin+'/gestion-contenus/';
    const draft=studio+'?new=1&cid='+draftId;
    server=spawn(php,['-d','disable_functions=curl_init','-S','127.0.0.1:'+port,path.join(base,'router.php')],{stdio:'ignore'});
    for(let i=0;i<60;i++){
      try{if((await fetch(studio)).ok)break;}catch{}
      await new Promise(r=>setTimeout(r,50));
    }
    browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage']});
    const cx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const external=[];
    await cx.route('**/*',route=>{
      if(new URL(route.request().url()).origin===origin)return route.continue();
      external.push(route.request().url());return route.abort();
    });
    const page=await cx.newPage();
    await page.goto(draft+'&dossier_context=1');
    assert.equal(await page.locator('[name="context"]').count(),0,'no private context before login');
    await page.locator('[name=username]').fill('fixture-admin');
    await page.locator('[name=password]').fill('synthetic-login-only');
    await page.locator('button[name=login]').click();
    await page.goto(draft+'&dossier_context=1');
    const edit=page.locator('#cms-new-editor');
    const context=await edit.locator('[name="context"]').inputValue();
    assert.match(context,/Correspondances : 1=1; 2=2/);
    assert.ok(context.includes(first)&&context.includes(second));
    assert.ok(!context.includes('NOTE_PRIVEE')&&!context.includes('/pending'));
    assert.equal(await page.locator('#cms-research').count(),0,'outbound research disabled unless explicitly enabled');
    assert.equal(await readFile(path.join(base,'calls.txt'),'utf8'),'0','context preparation is not a provider call');
    await writeFile(config,originalConfig.replace('return $cfg;',"$cfg['culture_research_enabled']=true; return $cfg;"));
    await page.goto(draft);
    const lookup=page.locator('#cms-research form');
    const getFields=()=>lookup.evaluate(el=>Object.fromEntries(new FormData(el)));
    const posted={...await getFields(),culture_research:'1',research_consent:'1',research_query:'tissage'};
    assert.equal(posted.expected_version,'1');
    assert.equal((await cx.request.post(draft,{form:{...posted,csrf:'no'}})).status(),403);
    assert.equal((await cx.request.post(draft,{form:{...posted,research_consent:'0'}})).status(),422);
    assert.equal((await cx.request.post(draft,{form:{...posted,expected_version:'2'}})).status(),422);
    await assert.rejects(readFile(path.join(base,'crossref-calls.txt')),e=>e.code==='ENOENT');
    await page.locator('#cms-research summary').click();
    const keyword=lookup.locator('[name=research_query]');
    assert.equal(await keyword.inputValue(),'','no private title prefilled for Crossref');
    await keyword.fill('tissage');await lookup.locator('[name=research_consent]').check();
    const result=page.waitForResponse(r=>r.request().method()==='POST'&&r.url()===draft);
    await lookup.locator('button[name=culture_research]').click();
    assert.equal((await result).status(),200,'documentary search reaches isolated HTTP entry point');
    await page.locator('[data-culture-evidence]').waitFor({state:'attached'});
    assert.equal(await edit.locator('[name="culture_evidence[items][3][status]"]').inputValue(),'pending');
    assert.equal(await edit.locator('[name="culture_evidence[items][3][source_url]"]').inputValue(),'https://doi.org/10.1234/fixture-weaving');
    assert.deepEqual(await readFile(originalDraftPath),originalDraft,'search does not persist or mutate a draft');
    assert.equal((await cx.request.post(draft,{form:posted})).status(),422,'same intent not replayable');
    assert.equal(await readFile(path.join(base,'crossref-calls.txt'),'utf8'),'1');
    assert.equal((await cx.request.post(draft,{form:{...posted,create_save:'1'}})).status(),422);
    await edit.getByText('Notes et calendrier — facultatifs',{exact:true}).click();
    const photo=edit.locator('[data-visual-references]');
    await photo.locator('summary').click();
    await photo.locator('[name="visual_references[items][0][caption]"]').fill('Photographie de test en attente');
    await photo.locator('[name="visual_references[items][0][source_url]"]').fill('https://example.org/provenance-photo');
    await edit.locator('button[name=create_save]').click();
    await page.waitForURL(/saved_new=1/);
    const stored=JSON.parse(await readFile(originalDraftPath.replace('0001.json','0002.json'),'utf8'));
    assert.equal(stored.culture_evidence.items[3].source_url,'https://doi.org/10.1234/fixture-weaving');
    assert.equal(stored.visual_references.items[0].status,'pending');
    assert.equal(stored.visual_references.items[0].source_url,'https://example.org/provenance-photo');
    assert.deepEqual(await readFile(originalDraftPath),originalDraft);
    assert.equal(await readFile(path.join(base,'calls.txt'),'utf8'),'0');
    assert.deepEqual(external,[]);
  }finally{if(browser)await browser.close();if(server)server.kill();await rm(base,{recursive:true,force:true});}
});
