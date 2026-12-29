import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {recipes} from '../src/data/recipes.ts';
import {recipeCardFingerprint,verifiedRecipeCard} from '../src/data/recipeSocialCard.ts';
const root=new URL('../',import.meta.url);
const workflow=JSON.parse(readFileSync(new URL('automation/n8n/01-drafts-email-approval.json',root)));
const code=workflow.nodes.find(n=>n.name==='Choisir un contenu original').parameters.jsCode;
const registry=JSON.parse(readFileSync(new URL('automation/n8n/social-rights-registry.json',root))).rights;
const site='https://www.cuisine-du-cambodge.com',id='recette:samla-mchou-yuon';
const recipe=recipes.find(r=>r.slug==='samla-mchou-yuon');
const {assetTemplate,assetLayout,recipeCardFingerprint:priorCardFingerprint,...priorRecord}=registry[id];
const old={...priorRecord,path:recipe.image,assetVersion:'v20261218'};
const legacyRegistry={...registry,[id]:old};
const cardPath='/images/social/recettes/samla-mchou-yuon-v1.jpg';
const digest=recipeCardFingerprint(recipe);
const cardRecipe={...recipe,socialImage:cardPath,socialImageLayout:'portrait',socialImageTemplate:'fiche-recette-v1',socialImageRecipeFingerprint:digest};
const source=(key,path)=>({id:key,kind:key.split(':')[0],title:'Cuisine cambodgienne',url:site+'/recettes/samla-mchou-yuon/', fingerprint:'1234123412341234',facts:['Le poisson se saisit avant de poursuivre sa cuisson dans le bouillon.'],originalImageUrl:site+path,imageUrl:site+'/social-assets/'+key.replace(':','-')+'.jpg'});
const card={...source(id,cardPath),imageLayout:'portrait',imageTemplate:'fiche-recette-v1',recipeCardFingerprint:digest};
const cardRights={...old,path:cardPath,assetLayout:'portrait',assetTemplate:'fiche-recette-v1',recipeCardFingerprint:digest};
const replaceRights=rights=>code.replace(/const rights = [\s\S]*?;\n\/\/ Angles/, 'const rights = '+JSON.stringify(rights)+';\n// Angles');
const select=(items,rights=legacyRegistry,history=[])=>runInNewContext('(function(){'+replaceRights(rights)+'})()',{$:()=>({first:()=>({json:{product:'cuisine-du-cambodge',schemaVersion:1,items}})}),$input:{all:()=>history.map(json=>({json}))}});
test('verified card uses separate approved artwork and exact ingredients, never article image',()=>{
 assert.equal(verifiedRecipeCard(cardRecipe),digest);
 assert.equal(verifiedRecipeCard({...cardRecipe,socialImage:recipe.image}),undefined);
 assert.equal(verifiedRecipeCard({...cardRecipe,ingredients:recipe.ingredients.map((i,n)=>n?i:{...i,quantity:401})}),undefined);
 assert.equal(verifiedRecipeCard({...cardRecipe,baseServings:5}),undefined);
 assert.equal(recipe.image,'/images/cuisine/v21-samla-mchou-yuon-1440.webp');
});
test('legacy approved article JPEG is never selected for a new recipe draft',()=>{
 assert.throws(()=>select([source(id,old.path)]),/aucune_source_inedite/);
 assert.throws(()=>select([card]),/aucune_source_inedite/);
 const other=source('ingredient:tamarin',registry['ingredient:tamarin'].path);
 assert.equal(select([source(id,old.path),other])[0].json.sourceId,other.id);
});
test('only matching current recipe-card rights and fingerprint allow selection; history is still respected',()=>{
 const rights={...registry,[id]:cardRights};
 assert.equal(select([card],rights)[0].json.sourceId,id);
 assert.throws(()=>select([{...card,recipeCardFingerprint:'0'.repeat(64)}],rights),/aucune_source_inedite/);
 assert.throws(()=>select([{...card,imageTemplate:undefined}],rights),/aucune_source_inedite/);
 assert.throws(()=>select([card],rights,[{source_id:id}]),/aucune_source_inedite/);
});

test('seven new portrait recipes use exact current fingerprints; duplicate or obsolete visuals remain blocked',()=>{
 const targets=['crevettes-ciboulette-poivre-vert','kuy-teav','chek-ktis','cha-kroeung','prahok-ktis','samlor-kako','kroeung-jaune'];
 for(const slug of targets){
  const r=recipes.find(x=>x.slug===slug), key='recette:'+slug, right=registry[key];
  assert.equal(verifiedRecipeCard(r),right.recipeCardFingerprint);
  assert.notEqual(r.socialImage,r.image);
  const item={...source(key,r.socialImage),url:site+'/recettes/'+slug+'/',imageLayout:'portrait',imageTemplate:'fiche-recette-v1',recipeCardFingerprint:recipeCardFingerprint(r)};
  assert.equal(select([item],registry)[0].json.sourceId,key);
  assert.throws(()=>select([item],registry,[{source_id:key}]),/aucune_source_inedite/);
  assert.throws(()=>select([{...item,recipeCardFingerprint:'0'.repeat(64)}],registry),/aucune_source_inedite/);
 }
});
