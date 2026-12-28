import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const read = file => JSON.parse(readFileSync(new URL('../automation/n8n/'+file, import.meta.url)));
const draft = read('01-drafts-email-approval.json');
const publish = read('02-publish-approved.json');
const get = (workflow,name) => workflow.nodes.find(node => node.name===name);
const call = (workflow,name,context) => runInNewContext('(function(){'+get(workflow,name).parameters.jsCode+'})()',context);
const site = 'https://www.cuisine-du-cambodge.com';
const sample = (kind,slug,path) => ({
  id:kind+':'+slug, kind, fingerprint:'1234123412341234', title:'Cuisine cambodgienne',
  url:site+'/'+(kind==='ingredient'?'ingredients':kind)+'/'+slug+'/',
  facts:['Les bords des petits morceaux restent fermes quand on les coupe avant le service.'],
  originalImageUrl:site+'/images/cuisine/'+path,
  imageUrl:site+'/social-assets/'+kind+'-'+slug+'.jpg',
});
const samples = [
  sample('recette','amok-trey','v19-amok-trey-1440.webp'),
  sample('ingredient','tamarin','tamarind-1600.webp'),
  sample('culture','kep-marche-crabe-poivre','kep-market-1600.webp'),
  sample('atelier','lok-lak-de-la-poele-a-l-assiette','v19-lok-lak-1440.webp'),
  sample('technique','pickles-carotte-concombre','v19-bai-sach-chrouk-1440.webp'),
];

const historicalRights=read('social-rights-registry.json').rights;
// In cadence/caption tests use an explicit *synthetic* reviewed card for recipes.
// The real legacy-photo exclusion and mismatched card cases are tested separately
// in social-recipe-card-policy.test.mjs. Never mark historical JPEGs as cards in production.
const take = (items, history=[], news=[]) => {
  const rights=structuredClone(historicalRights);
  const withCards=items.map(source=>{
    const record=rights[source.id];
    if(source.kind!=='recette'||!record||source.originalImageUrl!==site+(record.catalogPath??record.path))return source;
    const path='/images/social/recettes/'+source.id.split(':')[1]+'-test.jpg';
    const recipeCardFingerprint='a'.repeat(64);
    const {catalogPath,...prior}=record;
    rights[source.id]={...prior,path,assetLayout:'portrait',assetTemplate:'fiche-recette-v1',recipeCardFingerprint};
    return {...source,originalImageUrl:site+path,imageLayout:'portrait',imageTemplate:'fiche-recette-v1',recipeCardFingerprint};
  });
  const fixture=structuredClone(draft);
  const selector=get(fixture,'Choisir un contenu original');
  selector.parameters.jsCode=selector.parameters.jsCode.replace(/const rights = [\s\S]*?;\n\/\/ Angles/, 'const rights = '+JSON.stringify(rights)+';\n// Angles');
  return call(fixture,'Choisir un contenu original',{
    $:()=>({first:()=>({json:{product:'cuisine-du-cambodge',schemaVersion:1,items:withCards,news}})}),
    $input:{all:()=>history.map(json=>({json}))},
  });
};

test('daily drafting keeps private rights, credits third-party photos and omits internal production credits',()=>{
  for (const entry of samples) {
    const selected=take([entry])[0];
    const rights=selected.json.source.socialRights;
    assert.equal(rights.approved,true);
    assert.match(rights.sha256,/^[a-f\d]{64}$/);
    assert.ok(rights.license && rights.author && rights.original && rights.adaptation);
    if (entry.kind==='ingredient'||entry.kind==='culture') {
      assert.match(rights.credit,/(?:CC BY-SA|CC0).*Original : https:\/\/commons\.wikimedia\.org/);
      assert.equal(rights.generated,false);
    } else {
      assert.match(rights.credit,/Illustration créée avec l’IA/);
      assert.equal(rights.generated,true);
    }
    const result=call(draft,'Vérifier et cadrer les textes',{
      $:()=>({first:()=>selected}),$input:{first:()=>({json:{choices:[]}})},
    })[0].json;
    assert.notEqual(result.facebookCaption,result.instagramCaption);
    const needsCredit = !rights.generated && rights.license !== 'CC0 1.0';
    assert.equal(result.facebookCaption.endsWith(rights.credit), needsCredit && !rights.facebookCreditPath);
    assert.equal(result.instagramCaption.endsWith(rights.credit), needsCredit);
    if (rights.facebookCreditPath) {
      assert.ok(result.facebookCaption.endsWith(entry.url+'#credit-photo'));
      assert.ok(result.instagramCaption.includes(entry.url));
    }
    for (const caption of [result.facebookCaption,result.instagramCaption]) {
      if (!needsCredit) assert.doesNotMatch(caption, /Illustration créée|Provenance|credits-photos|Granger|CC0/i);
      assert.ok(caption.includes(entry.facts[0]));
    }
  }
});


test('Facebook credits use only the reviewed article link and Instagram keeps the complete attribution',()=>{
  const selected=take([samples[1]])[0];
  const run = selection=>call(draft,'Vérifier et cadrer les textes',{
    $:()=>({first:()=>selection}), $input:{first:()=>({json:{error:'offline'}})},
  })[0].json;
  assert.ok(run(selected).facebookCaption.endsWith(samples[1].url+'#credit-photo'));
  const rights=selected.json.source.socialRights;
  const wrongArticle={json:{...selected.json,source:{...selected.json.source,
    socialRights:{...rights,facebookCreditPath:'/ingredients/poivre-de-kampot/#credit-photo'}}}};
  assert.ok(run(wrongArticle).facebookCaption.endsWith(rights.credit));
  assert.ok(run(selected).instagramCaption.endsWith(rights.credit));
  const oldLicense=take([sample('ingredient','prahok','prahok-1600.webp')])[0];
  assert.ok(run(oldLicense).facebookCaption.endsWith(oldLicense.json.source.socialRights.credit));
  assert.ok(run(oldLicense).instagramCaption.endsWith(oldLicense.json.source.socialRights.credit));
});

test('a reserved date, already-used source and unverified asset are excluded before Ollama',()=>{
  assert.equal(take(samples,[{slot_reserved:true}]).length,0);
  assert.throws(()=>take([samples[0]],[{source_id:samples[0].id}]),/droits_verifies/);
  assert.throws(()=>take([{...samples[0],originalImageUrl:site+'/images/cuisine/autre.jpg'}]),/droits_verifies/);
  assert.throws(()=>take([sample('technique','bouillon-leger-maison','v18-kuy-teav.webp')]),/droits_verifies/);
});

test('the image digest is checked both before drafting and before outgoing Meta calls',()=>{
  for (const [flow,isDraft] of [[draft,true],[publish,false]]) {
    const rights={approved:true,sha256:'a'.repeat(64)};
    const claim=isDraft?{source:{socialRights:rights}}:{asset_sha256:rights.sha256};
    const run=digest=>call(flow,'Confirmer le JPEG et ses droits',{
      $:()=>({first:()=>({json:claim})}),$input:{first:()=>({json:{assetSha256:digest}})}
    });
    assert.equal(run(rights.sha256)[0].json,claim);
    assert.throws(()=>run('b'.repeat(64)),/jpeg_social_non_conforme/);
    assert.equal(get(flow,'Empreinte du JPEG social').parameters.type,'SHA256');
    assert.equal(flow.connections['Télécharger le JPEG à vérifier'].main[0][0].node,'Empreinte du JPEG social');
  }
});

test('retired one-off nodes are absent and a new human approval binds captions, image and rights',()=>{
  assert.ok(draft.nodes.every(n=>!n.type.endsWith('.manualTrigger')));
  assert.doesNotMatch(JSON.stringify(draft),/kampong-speu-v6-2|2026-11-25|Relancer la validation Kampong/);
  const sentence=get(draft,'Persister la décision humaine').parameters.query;
  const claim=get(publish,'Claim atomique uniquement si validé').parameters.query;
  const seal=/jsonb_build_array\(facebook_caption,instagram_caption,image_url,source_snapshot->'socialRights'\)/;
  assert.match(sentence,seal);
  assert.match(claim,seal);
  assert.match(sentence,/CASE WHEN \$1='approved'/);
  assert.match(claim,/status='approved' AND human_decision='approved'/);
  assert.match(get(draft,'Attendre une décision via formulaire').parameters.formDescription,/socialRights\.credit/);
});

test('all twelve historical square assets remain intact; fixture selections accept only grounded Ollama options', async () => {
  const {build}=await import('esbuild');
  const {default:sharp}=await import('sharp');
  const {createHash}=await import('node:crypto');
  const {readdirSync}=await import('node:fs');
  const bundle=await build({
    entryPoints:[fileURLToPath(new URL('../src/data/socialCatalog.ts',import.meta.url))],
    platform:'node',format:'esm',bundle:true,write:false,logLevel:'error',
  });
  const {getSocialCatalog}=await import('data:text/javascript;base64,'+
    Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const directory=new URL('../public/social-assets/',import.meta.url);
  const kep='culture-kep-marche-crabe-poivre';
  const files=readdirSync(directory);
  assert.ok(files.includes(kep+'-v20261126.jpg')); // Preserve the old approval asset.
  const assets=files.filter(file=>file.endsWith('-v20261126.jpg') && file!==kep+'-v20261126.jpg');
  assets.push(kep+'-v20261127.jpg');
  assert.equal(assets.length,12);
  const catalog=getSocialCatalog();
  const families=new Set();
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

  for (const asset of assets) {
    const source=catalog.find(item=>item.imageUrl?.endsWith('/'+asset.replace(/-v2026112[67]\.jpg$/,'.jpg')));
    assert.ok(source,asset);
    families.add(source.kind);
    const selected=take([source])[0];
    const {editorialOptions,imageUrl}=selected.json;
    const rights=selected.json.source.socialRights;
    assert.equal(imageUrl,site+'/social-assets/'+asset);
    assert.equal(editorialOptions.length,2);
    const bytes=readFileSync(new URL(asset,directory));
    const metadata=await sharp(bytes).metadata();
    assert.deepEqual([metadata.format,metadata.width,metadata.height],['jpeg',1080,1080]);
    assert.equal(Boolean(metadata.xmp?.includes('trainedAlgorithmicMedia')),rights.generated);
    assert.equal(sha(bytes),rights.sha256);
    assert.equal(sha(readFileSync(new URL('../public'+historicalRights[source.id].path,import.meta.url))),rights.originalSha256);
    for (const top of [0,1064]) {
      const strip=await sharp(bytes).extract({left:0,top,width:1080,height:16}).png().toBuffer();
      const {channels}=await sharp(strip).stats();
      assert.ok(channels.slice(0,3).some(channel=>channel.stdev>6),'uniform edge: '+asset);
    }

    const request=get(draft,'Rédiger via Llama sur Ollama');
    assert.equal(request.onError,'continueRegularOutput');
    const payload=JSON.parse(runInNewContext(request.parameters.body.slice(3,-2),{$json:selected.json}));
    assert.equal(payload.model,'llama3.2:latest');
    const schema=payload.response_format.json_schema.schema;
    assert.equal(payload.response_format.type,'json_schema');
    assert.equal(schema.additionalProperties,false);
    assert.deepEqual(schema.required,['facebook','instagram']);
    assert.deepEqual(schema.properties.facebook.enum,[0,1]);
    assert.deepEqual(schema.properties.instagram.enum,[0,1]);
    assert.equal(JSON.parse(payload.messages[1].content).options.length,2);
    const evaluate=(input,selection=selected)=>call(draft,'Vérifier et cadrer les textes',{
      $:()=>({first:()=>selection}),$input:{first:()=>({json:input})},
    })[0].json;
    const answer=value=>({choices:[{message:{content:JSON.stringify(value)}}]});
    const chosen=evaluate(answer({facebook:1,instagram:0}));
    assert.equal(chosen.generationMode,'ollama_borne');
    assert.ok(chosen.facebookCaption.startsWith(editorialOptions[1].facebook+'\n\n'));
    assert.ok(chosen.instagramCaption.startsWith(editorialOptions[0].instagram+'\n\n'));
    assert.notEqual(chosen.facebookCaption,chosen.instagramCaption);
    assert.ok(chosen.claimsUsed.every(fact=>source.facts.includes(fact)));
    assert.deepEqual(Array.from(chosen.source.socialEditorial.facebookFacts),Array.from(editorialOptions[1].facts));
    assert.deepEqual(Array.from(chosen.source.socialEditorial.instagramFacts),Array.from(editorialOptions[0].facts));
    assert.equal(chosen.source.socialRights.credit,rights.credit);
    const needsCredit = !rights.generated && rights.license !== 'CC0 1.0';
    assert.equal(chosen.facebookCaption.endsWith(rights.credit), needsCredit && !rights.facebookCreditPath);
    assert.equal(chosen.instagramCaption.endsWith(rights.credit), needsCredit);
    if (asset.startsWith(kep)) {
      assert.equal(rights.author,'Mx. Granger');
      assert.equal(rights.license,'CC0 1.0');
      assert.equal(selected.json.source.originalImageUrl,site+'/images/cuisine/kep-crab-market-1280.webp');
      assert.match(rights.credit,/Kep_Crab_Market\.jpg/);
    }

    const offline=evaluate({error:'offline'});
    assert.equal(offline.modelValidation,'ollama_indisponible');
    assert.equal(offline.generationMode,'catalogue_deterministe');
    assert.ok(offline.facebookCaption.startsWith(editorialOptions[0].facebook));
    assert.ok(offline.instagramCaption.startsWith(editorialOptions[1].instagram));
    for (const value of [
      {facebook:2,instagram:0},{facebook:0,instagram:'0'},
      {facebook:1,instagram:0,caption:'Une anecdote fabriquée'},
    ]) {
      const rejected=evaluate(answer(value));
      assert.equal(rejected.modelValidation,'schema_invalide');
      assert.equal(rejected.facebookCaption,offline.facebookCaption);
      assert.equal(rejected.instagramCaption,offline.instagramCaption);
    }
    const modified={...source,fingerprint:'0'.repeat(16)};
    assert.equal(take([modified])[0].json.editorialOptions.length,0);
    assert.throws(()=>take([source],[{source_id:source.id}]),/droits_verifies/);
  }
  assert.deepEqual([...families].sort(),['atelier','culture','ingredient','recette','technique']);
});

test('history without a verified editorial nature keeps the conservative recipe/workshop overlap guard',()=>{
  const atelier={...samples[3],sourceReferences:[site+'/recettes/lok-lak/']};
  assert.throws(()=>take([atelier],[{source_id:'recette:lok-lak'}]),/aucune_source_inedite/);
  assert.throws(()=>take([samples[0]],[{source_id:'atelier:amok-demonstration',subject_keys:['atelier:amok-demonstration','recette:amok-trey']}]),/aucune_source_inedite/);
  const unrelated=take([atelier,samples[1]],[{source_id:'recette:lok-lak'}])[0];
  assert.equal(unrelated.json.sourceId,'ingredient:tamarin');
});

test('verified recipe and workshop history remain independent in both directions',()=>{
  const atelier={...samples[3],sourceReferences:[site+'/recettes/lok-lak/']};
  assert.equal(take([atelier],[{
    source_id:'recette:lok-lak',editorial_kind:'recette',subject_keys:['recette:lok-lak'],
  }])[0].json.sourceId,atelier.id);
  assert.equal(take([samples[0]],[{
    source_id:'atelier:amok-demonstration',editorial_kind:'atelier',
    subject_keys:['atelier:amok-demonstration','recette:amok-trey'],
  }])[0].json.sourceId,samples[0].id);
});

test('verified editorial nature does not permit duplicate recipes or duplicate workshops',()=>{
  for(const source of [samples[0],{...samples[3],sourceReferences:[site+'/recettes/lok-lak/']}]){
    assert.throws(()=>take([source],[{
      source_id:source.id,editorial_kind:source.kind,subject_keys:[source.id],
    }]),/aucune_source_inedite/);
  }
  assert.throws(()=>take([{...samples[3],sourceReferences:[site+'/recettes/lok-lak/']}],[{
    source_id:'atelier:another-lok-lak-workshop',editorial_kind:'atelier',
    subject_keys:['atelier:another-lok-lak-workshop','recette:lok-lak'],
  }]),/aucune_source_inedite/);
});

test('missing, unknown and contradictory history families never grant a cross-family exemption',()=>{
  const atelier={...samples[3],sourceReferences:[site+'/recettes/lok-lak/']};
  for(const editorial_kind of [null,undefined,'unknown','atelier']){
    assert.throws(()=>take([atelier],[{
      source_id:'recette:lok-lak',editorial_kind,subject_keys:['recette:lok-lak'],
    }]),/aucune_source_inedite/);
  }
  assert.throws(()=>take([{...atelier,kind:undefined}],[{
    source_id:'recette:lok-lak',editorial_kind:'recette',subject_keys:['recette:lok-lak'],
  }]),/aucune_source_inedite/);
});

test('recipe links require the canonical site and full recipe path',()=>{
  for(const reference of ['https://example.com/recettes/lok-lak/',site+'/ingredients/lok-lak/']) {
    assert.equal(take([{...samples[3],sourceReferences:[reference]}],[{source_id:'recette:lok-lak'}])[0].json.sourceId,samples[3].id);
  }
});

test('Kep revision checks a complete historical JPEG SHA-256',()=>{
  const script=readFileSync(new URL('../scripts/prepare-social-kep-revision.cjs',import.meta.url),'utf8');
  assert.ok(script.includes('a0564c5ddd41938c2b070ce2a2a2f2026e8781cbcbf8093ef6c10d1b8546370f'));
});

test('fresh news takes priority once, with reserved slots and fallback preserved',()=>{
  const news={...samples[2],id:'culture:actualite-saison-du-sucre-de-palme',
    publishedOn:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(new Date()),
    originalImageUrl:site+'/images/carnets/kampong-speu/recolte-illustree-960.webp',
    imageUrl:site+'/social-assets/culture-actualite-saison-du-sucre-de-palme.jpg',
    url:site+'/actualites/saison-du-sucre-de-palme/'};
  const items=samples;
  assert.equal(take(items,[],[news])[0].json.sourceId,news.id);
  assert.notEqual(take(items,[{source_id:news.id}],[news])[0].json.sourceId,news.id);
  assert.equal(take(items,[{slot_reserved:true}],[news]).length,0);
});
test('stock update preserves live-only rights and other nodes, rejects conflicts',async()=>{
  const {prepareStock}=await import('../scripts/prepare-social-stock.mjs');
  const live=structuredClone(draft);
  live.id='G7jJCMw6bLQE7dD4';
  const selector=w=>get(w,'Choisir un contenu original').parameters;
  const code=selector(live).jsCode;
  selector(live).jsCode=code.replace('const rights = {','const rights = {"recette:nataing":{"extra":true},')
    .replace('"recette:nems-cambodgiens": {','"recette:live-only": {');
  const next=prepareStock(live);
  assert.match(selector(next).jsCode,/recette:nataing/);
  assert.match(selector(next).jsCode,/recette:nems-cambodgiens/);
  assert.deepEqual(prepareStock(next),next);
  selector(next).jsCode=selector(live).jsCode;
  assert.deepEqual(next,live);
  selector(live).jsCode=code.replace('v19-amok-trey','different');
  assert.throws(()=>prepareStock(live),/rights conflict/);
});

