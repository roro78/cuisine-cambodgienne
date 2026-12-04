import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {chromium} from 'playwright-core';
import {createJobGateway} from '../scripts/editorial-ai-job-gateway.mjs';
import {createCoralRealSpeechJobs} from '../scripts/coral-speech-real-jobs.mjs';
import {audioSha,pcmToWav} from '../scripts/coral-tts-audio.mjs';
const php=process.env.PHP_BIN||'php';
const dist=resolve(process.env.TTS_TEST_DIST||'dist');
const token='synthetic-local-tts-'.repeat(3);
async function freePort(){const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'cdc-studio-browser-tts-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const bridge=async(mode,data=null)=>{
  const child=spawn(php,['-d','display_errors=stderr','tests/php/fixtures/editorial-tts-bridge.php',mode,root,dist],{stdio:['pipe','pipe','pipe']});
  let stdout='',stderr='';child.stdout.on('data',b=>stdout+=b);child.stderr.on('data',b=>stderr+=b);
  child.stdin.end(data===null?'':JSON.stringify(data));
  const status=await new Promise((r,j)=>{child.on('error',j);child.on('close',r);});
  if(status!==0)throw Error('TTS_FIXTURE_PHP '+stderr.slice(0,2000));return JSON.parse(stdout);
 };
 return {root,bridge,...await bridge('init')};
}

test('Studio to private Speech queue via real local HTTP and PHP authority, with synthetic audio only',async t=>{
 const f=await fixture(t);const calls=[];
 const makeTransport=({authorize,reserve})=>({async synthesize(part){
  const identity={request_id:part.request_id,fragment_index:part.fragment_index,text_sha256:part.text_sha256,model:'gpt-4o-mini-tts',voice:'coral'};
  if(!await authorize(identity))throw Error('TEST_AUTH_MISSING');
  assert.equal((await reserve(identity)).durable_attempt_written,true);
  calls.push(part.fragment_index);
  // 0.3s of generated silent PCM, never words or a provider response.
  return {wav:pcmToWav(Buffer.alloc(14400)),receipt:identity};
 }});
 const auth=async(request,sha=null)=>f.bridge('authorize-real',{request,preview_sha256:sha});
 const jobs=createCoralRealSpeechJobs({authorize:auth,authorizePreview:auth,budgetDir:join(f.root,'real-budget'),
  spendingApproved:auth,externalProjectBudgetVerified:async()=>true,makeTransport});
 const gateway=await createJobGateway({root:join(f.root,'speech-jobs'),token,provider:async()=>{throw Error('NO_EXTERNAL_TEXT')},realTtsJobs:jobs});
 await new Promise(r=>gateway.server.listen(0,'127.0.0.1',r));
 t.after(()=>new Promise(r=>gateway.server.close(r)));
 const gatewayOrigin='http://127.0.0.1:'+gateway.server.address().port;
 const remote=async (id,method,op='',data=null)=>fetch(gatewayOrigin+'/editorial-ai/v1/jobs/'+id+op,{method,
  headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(data===null?{}:{body:JSON.stringify(data)})});
 await writeFile(join(f.root,'tts-port.txt'),String(gateway.server.address().port));
 const config=join(f.root,'.cuisine-asset-portal','config.php');
 const original=await readFile(config,'utf8');
 const additional=await readFile('tests/fixtures/editorial-real-speech-config.php','utf8');
 await writeFile(config,original.replace('return $cfg;',additional.replace(/^<\?php\s*/, '')+'\nreturn $cfg;'),{mode:0o600});
 const port=await freePort(),origin='http://127.0.0.1:'+port,base=origin+'/gestion-contenus/';
 const server=spawn(php,['-S','127.0.0.1:'+port,join(f.root,'router.php')],{
  stdio:['ignore','ignore','pipe'],env:{...process.env,CORAL_FINAL_SOURCE_FIXTURE:'1',CORAL_REAL_SPEECH_LOCAL_FIXTURE:'1'}});
 let errors='';server.stderr.on('data',b=>errors+=b);t.after(()=>server.kill());
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 t.after(()=>browser.close());const ctx=await browser.newContext({viewport:{width:390,height:844}});
 await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const page=await ctx.newPage();page.setDefaultTimeout(15000);
 for(let i=0;i<30;i++){try{await page.goto(base);break;}catch(e){if(i===29)throw e;await new Promise(r=>setTimeout(r,100));}}
 const url=base+'?new=1&cid='+f.id;
 const denied=await ctx.request.get(url+'&tts_real_preview='+'a'.repeat(48));assert.equal(denied.status(),403);
 await page.locator('[name=username]').fill('fixture-admin');await page.locator('[name=password]').fill('synthetic-login-only');
 await page.locator('button[name=login]').click();await page.goto(url);
 const draftBefore=await readFile(join(f.root,'.cuisine-asset-portal','editorial-drafts','new-content',f.id+'.0003.json'));
 assert.equal(await page.getByRole('button',{name:'Préparer le MP3',exact:true}).count(),1);
 assert.equal(await page.locator('#cms-real-speech-private').count(),0);
 const rights=page.locator('#cms-real-tts');
 for(const k of ['voice','content','private_audio'])await rights.locator('[name="tts_checks['+k+']"]').check();
 await rights.locator('[name=tts_note]').fill('Décision synthétique du test isolé, sans droits effectifs de production.');
 await rights.locator('[name=tts_confirm]').check();
 await rights.locator('button[value=approve_voice_rights]').click();
 const panel=page.locator('#cms-real-speech-private');assert.match(await panel.innerText(),/Simulation locale/);
 const request=await f.bridge('request-real');const id=request.request_id;
 assert.equal(await auth(request),false,'rights alone are no spending consent');
 const post=async(form,action,alt={})=>{const fields=await form.evaluate(e=>Object.fromEntries(new FormData(e)));
  return ctx.request.post(url,{form:{...fields,tts_action:action,...alt},maxRedirects:0});
 };
 let form=panel.locator('form:has(button[value=generate_real])');
 await form.locator('[name=tts_confirm]').check();
 assert.equal((await post(form,'generate_real',{csrf:'wrong'})).status(),403);
 assert.equal((await post(form,'generate_real',{expected_version:'2'})).status(),409);
 assert.equal((await post(form,'generate_real',{tts_confirm:'0'})).status(),409);
 assert.equal(await auth(request),false);
 assert.equal((await post(form,'generate_real')).status(),303);
 assert.equal((await post(form,'generate_real')).status(),303);
 assert.equal(await auth(request),true);
 await gateway.workOnce();assert.deepEqual(calls,[0]);
 assert.equal((await remote(id,'POST','/resume')).status,422,'gateway token cannot authorize preview on its own');
 assert.equal((await remote(id,'GET','/audio')).status,422,'preview is not a full recording');
 await page.goto(url);
 form=panel.locator('form:has(button[value=approve_real_preview])');
 assert.equal(await form.count(),1,errors.slice(-1500));
 const previewSrc=url+'&tts_real_preview='+id;
 const preview=await ctx.request.get(previewSrc);assert.equal(preview.status(),200);
 assert.equal(preview.headers()['content-type'],'audio/wav');
 assert.equal(audioSha(await preview.body()),(await gateway.state(id)).preview.sha256);
 await form.locator('[name=tts_confirm]').check();
 assert.equal((await post(form,'approve_real_preview',{tts_sha:'0'.repeat(64)})).status(),409);
 await gateway.workOnce();assert.deepEqual(calls,[0]);
 assert.equal((await post(form,'approve_real_preview')).status(),303);
 assert.equal((await post(form,'approve_real_preview')).status(),409,'acknowledged resume cannot dispatch twice');
 await gateway.workOnce();assert.deepEqual(calls,[0,1,2,3,4,5,6]);
 assert.equal((await gateway.state(id)).status,'succeeded');
 await page.goto(url);
 form=panel.locator('form:has(button[value=approve_real_audio])');assert.equal(await form.count(),1,errors.slice(-1500));
 const mp3=await ctx.request.get(url+'&tts_real_audio='+id,{headers:{Range:'bytes=0-127'}});
 assert.equal(mp3.status(),206);assert.equal(mp3.headers()['content-type'],'audio/mpeg');
 assert.equal((await mp3.body()).length,128);
 for(const k of ['full_listening','chapter_order'])await form.locator('[name="tts_checks['+k+']"]').check();
 await form.locator('[name=tts_note]').fill('Approbation synthétique des sept chapitres, sans valeur sur la diction.');
 await form.locator('[name=tts_confirm]').check();
 assert.equal((await post(form,'approve_real_audio',{tts_sha:'0'.repeat(64)})).status(),409);
 assert.equal((await post(form,'approve_real_audio')).status(),303);
 await page.goto(url);assert.match(await panel.innerText(),/Écoute intégrale du MP3 exact approuvée/);
 assert.equal(await panel.locator('[name=publish_real]').count(),0);
 const rightsForm=rights.locator('form:has(button[value=revoke_voice_rights])');
 await rightsForm.locator('[name=tts_note]').fill('Révocation synthétique immédiate du droit de lecture privée.');
 await rightsForm.locator('[name=tts_confirm]').check();
 assert.equal((await post(rightsForm,'revoke_voice_rights')).status(),303);
 assert.equal(await auth(request),false);
 assert.equal((await ctx.request.get(url+'&tts_real_audio='+id)).status(),404);
 assert.equal((await ctx.request.get(previewSrc)).status(),404);
 assert.deepEqual(await readFile(join(f.root,'.cuisine-asset-portal','editorial-drafts','new-content',f.id+'.0003.json')),draftBefore);
});

test('an uncertain first fragment is never retried, and a disabled Speech engine leaves generic queue intact',async t=>{
 const f=await fixture(t);await f.bridge('voice-rights');const request=await f.bridge('request-real');
 let calls=0,textCalls=0;
 const jobs=createCoralRealSpeechJobs({authorize:async()=>true,authorizePreview:async()=>false,
  budgetDir:join(f.root,'uncertain-budget'),spendingApproved:async()=>true,externalProjectBudgetVerified:async()=>true,
  makeTransport:({authorize,reserve})=>({async synthesize(part){
   const identity={request_id:part.request_id,fragment_index:part.fragment_index,text_sha256:part.text_sha256,model:'gpt-4o-mini-tts',voice:'coral'};
   assert.equal(await authorize(identity),true);assert.equal((await reserve(identity)).durable_attempt_written,true);
   calls++;throw Error('SIMULATED_NO_SERVER_ACK');
  }})});
 const root=join(f.root,'uncertain-jobs');
 const options={root,token,provider:async()=>{textCalls++;return 'unused'}};
 const gateway=await createJobGateway({...options,realTtsJobs:jobs});
 await gateway.submit(request.request_id,request);await gateway.workOnce();
 assert.equal((await gateway.state(request.request_id)).status,'uncertain');
 await gateway.workOnce();assert.equal(calls,1);
 await assert.rejects(gateway.ttsOperation(request.request_id,'resume'),/RESUME_REFUSED/);
 const disabled=await createJobGateway(options);
 assert.equal((await disabled.state(request.request_id)).error,'CORAL_REAL_DISABLED');
 await disabled.workOnce();assert.equal(calls,1);assert.equal(textCalls,0);
 await assert.rejects(disabled.submit(request.request_id,request),/TTS_DISABLED/);
});
