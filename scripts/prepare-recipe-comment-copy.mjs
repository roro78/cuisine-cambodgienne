/** Offline patch, never calls Meta. Keeps existing graph and historical approval seals. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const copy=JSON.parse(readFileSync(new URL('../automation/n8n/recipe-social-copy-20261229.json',import.meta.url))).recipes;
export function patchRecipeCopy(workflow){
 const node=name=>{const found=workflow.nodes.filter(x=>x.name===name);assert.equal(found.length,1,name);return found[0].parameters;};
 for(const [id,p] of Object.entries(copy)){
  assert.match(id,/^recette:[a-z0-9-]+$/);assert.match(p.fingerprint,/^[a-f0-9]{16}$/);
  for(const key of ['facebookCaption','instagramCaption']){assert.ok(p[key].length>=55&&p[key].length<=350);assert.ok(!/https?:\/\/|www\.|ancien nom/i.test(p[key]));}
  assert.ok(p.facebookComment.endsWith('https://www.cuisine-du-cambodge.com/recettes/'+id.slice(8)+'/'));
  assert.equal(createHash('sha256').update(p.facebookComment).digest('hex'),p.commentSha256);
 }
 const p=node('Vérifier et cadrer les textes');const anchor="const input=$input.first().json || {};";assert.equal(p.jsCode.split(anchor).length,2);assert.ok(!p.jsCode.includes('reviewedRecipeCopy'));
 const insert=`const reviewedRecipeCopy=${JSON.stringify(copy)};\nif(source.kind==='recette'){\n const approved=reviewedRecipeCopy[source.id];\n if(!approved || approved.fingerprint!==source.fingerprint || !approved.facebookComment.endsWith(pageUrl))throw Error('recette_legende_commentaire_non_relus');\n if(!source.socialRights?.approved || source.socialRights.assetTemplate!=='fiche-recette-v1')throw Error('recette_visuel_non_qualifie');\n // Existing approval seal already covers socialRights. Bind the exact comment to it.\n const socialRights={...source.socialRights,facebookRecipeComment:approved.facebookComment,facebookRecipeCommentSha256:approved.commentSha256};\n return [{json:{...s,source:{...source,socialRights,socialEditorial:{mode:'recette_copie_relue',facebookComment:approved.facebookComment}},facebookCaption:approved.facebookCaption+'\\n\\nRetrouvez la recette dans le premier commentaire.',instagramCaption:approved.instagramCaption+'\\n\\nRecette complète sur Cuisine du Cambodge.',generationMode:'recette_copie_relue'}}];\n}\n`;
 p.jsCode=p.jsCode.replace(anchor,()=>insert+anchor);
 const form=node('Attendre une décision via formulaire');const formAnchor="+'\\n\\nINSTAGRAM :\\n'";assert.equal(form.formDescription.split(formAnchor).length,2);form.formDescription=form.formDescription.replace(formAnchor,()=>"+($('Préparer le formulaire courant').last().json.source.socialRights.facebookRecipeComment?'\\n\\nCOMMENTAIRE FACEBOOK :\\n'+$('Préparer le formulaire courant').last().json.source.socialRights.facebookRecipeComment:'')"+formAnchor);
 const mail=node('Préparer envoi stable');const mailAnchor="+'\\n\\nINSTAGRAM :\\n'";assert.equal(mail.jsCode.split(mailAnchor).length,2);mail.jsCode=mail.jsCode.replace(mailAnchor,()=>"+($('Préparer le formulaire courant').last().json.source.socialRights.facebookRecipeComment?'\\n\\nCOMMENTAIRE FACEBOOK :\\n'+$('Préparer le formulaire courant').last().json.source.socialRights.facebookRecipeComment:'')"+mailAnchor);
 return workflow;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const [input,output]=process.argv.slice(2);assert.ok(input&&output);writeFileSync(output,JSON.stringify(patchRecipeCopy(JSON.parse(readFileSync(input))),null,2)+'\n',{flag:'wx',mode:0o600});}
