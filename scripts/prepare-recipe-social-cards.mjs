#!/usr/bin/env node
/** Read-only production brief: exact quantities from the recipe, no image generation or DB writes. */
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const bundled=await build({stdin:{contents:`export {recipes} from './src/data/recipes'; export {recipeCardFingerprint,verifiedRecipeCard} from './src/data/recipeSocialCard';`,resolveDir:fileURLToPath(root)},platform:'node',format:'esm',bundle:true,write:false,logLevel:'error'});
const {recipes,recipeCardFingerprint,verifiedRecipeCard}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const requested=process.argv.slice(2);
const list=requested.length?requested.map(slug=>{const r=recipes.find(recipe=>recipe.slug===slug);if(!r)throw Error('unknown_recipe:'+slug);return r;}):recipes;
const cards=list.map(r=>({slug:r.slug,title:r.title,referenceUrl:'https://www.cuisine-du-cambodge.com/recettes/'+r.slug+'/',articlePhoto:r.image??null,servings:r.servingsLabel??r.baseServings,ingredients:r.ingredients.map(({quantity,unit,name,note})=>({quantity:quantity??null,unit:unit??null,name,note:note??null})),recipeCardFingerprint:recipeCardFingerprint(r),approvedArtwork:verifiedRecipeCard(r)?r.socialImage:null,state:verifiedRecipeCard(r)?'reviewed':'awaiting_visual_review'}));
console.log(JSON.stringify({template:'fiche-recette-v1',format:'1080x1350',style:'Modèle Nems : ivoire, titre vert profond, sous-titre rouge manuscrit, petit logo officiel horizontal, plat central, ingrédients et dosages en cartouches ovales, bandeau vert recette complète en premier commentaire.',cards},null,2));
