import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {verifyCmsIndexes,verifyCmsLogin,cmsReception} from '../scripts/check-cms-ovh-readiness.mjs';
import {packageCmsRelease} from '../scripts/package-cms-ovh-release.mjs';

const sha='a'.repeat(64),source='recette:amok-trey',model='recipes';
function fixture(){
 const social={product:'cuisine-du-cambodge',schemaVersion:1,
  items:[{id:source,kind:'recette',fingerprint:'b'.repeat(16)}]};
 const canonical={product:'cuisine-du-cambodge',schemaVersion:1,
  digest:'sha256-full-astro-record-v1',
  items:[{id:source,kind:'recette',model,fingerprint:sha}]};
 const guided={product:'cuisine-du-cambodge',schemaVersion:1,
  dataContract:'approved-public-form-fields-v2',
  items:[{id:source,model,fingerprint:sha,editable:true,
   fields:{intro:'Un délicieux poisson',description:'Une recette facile',context:'Un plat traditionnel',baseServings:4,prepTime:'30 min',cookTime:'25 min',
    ingredients:[{quantity:600,unit:'g',name:'poisson'}],
    steps:[{title:'Préparer',text:'Mélanger'}]}}]};
 return {'social-feed.json':social,'editorial-source-index.json':canonical,
  'editorial-guided-fields.json':guided};
}
const speechModules=[
 'coral-real-speech-bridge.php','coral-real-speech-request.php',
 'coral-astro-review.php','coral-scoped-staging.php',
 'coral-scoped-studio-release.php','coral-scoped-publisher.php'
];
const login='<html><p>Connexion administrateur</p><input name="csrf"><input name="password"></html>';
const safeHeaders=new Headers({'content-type':'text/html; charset=UTF-8',
 'cache-control':'no-store, private','x-robots-tag':'noindex, nofollow',
 'content-security-policy':"default-src 'none'; form-action 'self'"});
test('reject missing, stale and leaked public indexes',()=>{
 const feeds=fixture();
 assert.deepEqual(verifyCmsIndexes(feeds),{social:1,canonical:1,guided:1});
 feeds['editorial-guided-fields.json'].items[0].fingerprint='f'.repeat(64);
 assert.throws(()=>verifyCmsIndexes(feeds),/GUIDED_DIGEST_MISMATCH/);
 feeds['editorial-guided-fields.json'].items[0].fingerprint=sha;
 feeds['editorial-guided-fields.json'].items[0].fields.audioScript='private';
 assert.throws(()=>verifyCmsIndexes(feeds),/GUIDED_PRIVATE_FIELDS|UNEXPECTED_KEYS/);
 feeds['editorial-guided-fields.json'].items[0].fields={baseServings:4};
 assert.throws(()=>verifyCmsIndexes(feeds),/UNEXPECTED_KEYS/);
});
test('a future page inherits the same V2 form, and an unregistered page blocks release',()=>{
 const feeds=fixture();
 const contentId='recette:future-recipe';
 const social=feeds['social-feed.json'];
 const canonical=feeds['editorial-source-index.json'];
 const guided=feeds['editorial-guided-fields.json'];
 social.items.push({...social.items[0],id:contentId});
 canonical.items.push({...canonical.items[0],id:contentId});
 guided.items.push({...guided.items[0],id:contentId});
 assert.deepEqual(verifyCmsIndexes(feeds),{social:2,canonical:2,guided:2});
 // No hard-coded 35: every new page must have a corresponding exact source-hash
 // editor. Otherwise a production upload with a partial guided index is blocked.
 guided.items.pop();
 assert.throws(()=>verifyCmsIndexes(feeds),/GUIDED_COVERAGE_INCOMPLETE/);
 guided.items.push({...guided.items[0],id:'recette:wrong-page'});
 assert.throws(()=>verifyCmsIndexes(feeds),/GUIDED_DIGEST_MISMATCH/);
});
test('the unauthenticated CMS returns only a private-login screen',()=>{
 assert.deepEqual(verifyCmsLogin({status:200,headers:safeHeaders,body:login}),
  {login:'login_only',csrf:true,https:true});
 assert.throws(()=>verifyCmsLogin({status:503,headers:safeHeaders,body:login}),
  /CMS_LOGIN_HTTP_503/);
 assert.throws(()=>verifyCmsLogin({status:200,headers:safeHeaders,body:'<?php '+login}),
  /CMS_SOURCE_OR_SECRET_EXPOSED/);
 assert.throws(()=>verifyCmsLogin({status:200,headers:new Headers,body:login}),
  /CMS_HTML_REQUIRED/);
});
test('remote verification fetches only public pages and checks library denial',async()=>{
 const feeds=fixture(),requested=[];
 const fetcher=async url=>{
  const pathname=new URL(url).pathname;
  requested.push(pathname);
  if(['/gestion-contenus/lib.php','/gestion-contenus/publication-gap-audit.php',
   '/gestion-contenus/visual-provider-adapter.php','/gestion-contenus/content-gateway-adapter.php',
   '/gestion-contenus/openai-brief-adapter.php','/gestion-contenus/atelier-narrations.json','/gestion-contenus/coral-v2-contract.json','/gestion-contenus/coral-v2-ai.php','/gestion-contenus/narrations-export.php',...speechModules.map(name=>'/gestion-contenus/'+name)].includes(pathname))return new Response('Denied',{status:403});
  if(pathname==='/gestion-contenus/')return new Response(login,{status:200,headers:safeHeaders});
  const document=feeds[pathname.slice(1)];
  if(document)return new Response(JSON.stringify(document),{status:200,
   headers:{'content-type':'application/json'}});
  return new Response('',{status:404});
 };
 const result=await cmsReception({url:'https://www.cuisine-du-cambodge.com/',fetcher});
 assert.deepEqual(result,{social:1,canonical:1,guided:1,login:'protected',library:'blocked'});
 assert.equal(requested.length,13+speechModules.length);
 for(const name of speechModules)assert.ok(requested.includes('/gestion-contenus/'+name));
 assert.ok(requested.includes('/gestion-contenus/publication-gap-audit.php'));
 assert.ok(requested.includes('/gestion-contenus/content-gateway-adapter.php'));
 assert.ok(requested.includes('/gestion-contenus/openai-brief-adapter.php'));
 assert.ok(requested.includes('/gestion-contenus/visual-provider-adapter.php'));
 assert.ok(requested.includes('/gestion-contenus/atelier-narrations.json'));
 assert.ok(requested.includes('/gestion-contenus/coral-v2-contract.json'));
 assert.ok(requested.includes('/gestion-contenus/coral-v2-ai.php'));
 assert.ok(requested.includes('/gestion-contenus/narrations-export.php'));
 const exposed=async url=>{
  const pathname=new URL(url).pathname;
  if(pathname==='/gestion-contenus/publication-gap-audit.php')
   return new Response('Internal PHP',{status:200});
  return fetcher(url);
 };
 await assert.rejects(cmsReception({
  url:'https://www.cuisine-du-cambodge.com/',fetcher:exposed}),
  /CMS_PRIVATE_MODULE_EXPOSED_publication-gap-audit.php/);
 for(const name of speechModules){
  for(const status of [200,302,500]){
   const open=async url=>url.pathname==='/gestion-contenus/'+name
    ?new Response('',{status}):fetcher(url);
   await assert.rejects(cmsReception({url:'https://www.cuisine-du-cambodge.com/',fetcher:open}),
    new RegExp('CMS_PRIVATE_MODULE_EXPOSED_'+name));
  }
 }
 const unavailable=async()=>new Response('',{status:404});
 await assert.rejects(cmsReception({url:'https://www.cuisine-du-cambodge.com/',fetcher:unavailable}),
  /HTTP_social-feed.json_404/);
 await assert.rejects(cmsReception({url:'http://example.com/',fetcher}),/HTTPS_HOST_REQUIRED/);
});
test('release package retains the historical scope and offers a Studio-only delivery',async()=>{
 const root=await mkdtemp(join(tmpdir(),'cdc-ovh-'));
 try{
  const dist=join(root,'dist'),out=join(root,'package');
  await mkdir(join(dist,'gestion-contenus'),{recursive:true});
  const feeds=fixture();
  for(const [name,value] of Object.entries(feeds))
   await writeFile(join(dist,name),JSON.stringify(value));
  await writeFile(join(dist,'gestion-contenus','index.php'),'<?php echo "private";');
  await writeFile(join(dist,'gestion-contenus','lib.php'),'<?php function example(){}');
  await writeFile(join(dist,'gestion-contenus','publication-gap-audit.php'),'<?php function prereception(){}');
  await writeFile(join(dist,'gestion-contenus','atelier-narrations.json'),JSON.stringify({contract:'cdc-workshop-existing-coral-narrations-v1',schemaVersion:1,items:[]}));
  await writeFile(join(dist,'gestion-contenus','coral-v2-ai.php'),'<?php // guarded private provider');
  await writeFile(join(dist,'gestion-contenus','narrations-export.php'),'<?php // guarded private narration export');
  await writeFile(join(dist,'gestion-contenus','coral-v2-contract.json'),JSON.stringify({contract:'cdc-coral-v2-complete-policy-v1',schemaVersion:1,structure:{text:'Contrat lexical bloquant',sha256:createHash('sha256').update('Contrat lexical bloquant').digest('hex')},narration:{text:'Contrat lexical bloquant',sha256:createHash('sha256').update('Contrat lexical bloquant').digest('hex')}}));
  for(const name of speechModules)
   await writeFile(join(dist,'gestion-contenus',name),'<?php // guarded '+name);
  const apache=await readFile(new URL('../public/gestion-contenus/.htaccess',import.meta.url),'utf8');
  const apachePath=join(dist,'gestion-contenus','.htaccess');
  await writeFile(apachePath,apache);
  const packageInfo=await packageCmsRelease({dist,out});
  assert.equal(packageInfo.files.length,17);
  assert.equal(packageInfo.scope,undefined);
  assert.ok(packageInfo.files.some(item=>item.path==='gestion-contenus/publication-gap-audit.php'));
  assert.ok(packageInfo.files.some(item=>item.path==='gestion-contenus/narrations-export.php'));
  assert.equal(packageInfo.requires.manualUpload,true);
  assert.equal((await cmsReception({dir:out})).social,1);
  const manifest=JSON.parse(await readFile(join(out,'CMS-OVH-MANIFEST.json'),'utf8'));
  assert.equal(manifest.contract,'cdc-ovh-cms-bundle-v1');
  assert.match(await readFile(join(out,'README.txt'),'utf8'),/BACK UP/);
  assert.ok(packageInfo.files.some(file=>file.path==='gestion-contenus/publication-gap-audit.php'
    &&/^[0-9a-f]{64}$/.test(file.sha256)));
  for(const name of speechModules){
   const path='gestion-contenus/'+name;
   const bytes=await readFile(join(out,path));
   assert.deepEqual(bytes,await readFile(join(dist,path)));
   assert.deepEqual(packageInfo.files.find(file=>file.path===path),{
    path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
   await rm(join(out,path));
   await assert.rejects(cmsReception({dir:out}),/ENOENT|CMS_PHP_FILE_MISSING/);
   await writeFile(join(out,path),bytes);
   await writeFile(apachePath,apache.replace(
    '<Files "'+name+'">\n  Require all denied','<Files "'+name+'">\n  # Require all denied'));
   await assert.rejects(packageCmsRelease({dist,out,studioOnly:true}),
    new RegExp('CMS_APACHE_PROTECTION_MISSING_'+name));
   await writeFile(apachePath,apache);
  }
  await writeFile(apachePath,apache.replace('CGIPassAuth On','# CGIPassAuth On'));
  await assert.rejects(packageCmsRelease({dist,out,studioOnly:true}),/CMS_APACHE_CGI_AUTH_MISSING/);
  await writeFile(apachePath,apache);
  await assert.rejects(packageCmsRelease({dist,out:root,studioOnly:true}),/INVALID_DESTINATION/);
  const studio=await packageCmsRelease({dist,out,studioOnly:true});
  assert.equal(studio.scope,'studio-only');
  assert.equal(studio.files.length,14);
  assert.deepEqual((await readdir(out)).sort(),['CMS-OVH-MANIFEST.json','README.txt','gestion-contenus']);
  assert.deepEqual((await readdir(join(out,'gestion-contenus'))).sort(),
   studio.files.map(file=>file.path.split('/')[1]).sort());
  assert.deepEqual(studio.files,packageInfo.files.filter(file=>file.path.startsWith('gestion-contenus/')));
  assert.ok((await readdir(dist)).includes('editorial-guided-fields.json'));
 }finally{await rm(root,{recursive:true,force:true})}
});
