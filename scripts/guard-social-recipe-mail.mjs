import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// Embedded in the n8n Code node. Trust only the reviewed registry, never a
// rights declaration supplied by the feed or a previous draft.
function verifyRecipeMail(form,cards){
  const source=form.source;
  if(!source?.id) throw Error('validation_source_missing');
  if(!source.id.startsWith('recette:') && source.kind!=='recette') return;
  const card=cards[source.id],rights=source.socialRights;
  if(!card || rights?.approved!==true || rights.path!==card.path ||
    rights.assetLayout!=='portrait' || rights.assetTemplate!=='fiche-recette-v1' ||
    rights.recipeCardFingerprint!==card.recipeCardFingerprint ||
    rights.sha256!==card.sha256 || rights.originalSha256!==card.originalSha256 ||
    form.imageUrl!==card.url) throw Error('validation_recipe_card_required');
}

export function guardRecipeMail(workflow){
  const registry=JSON.parse(readFileSync(new URL('../automation/n8n/social-rights-registry.json',import.meta.url))).rights;
  const cards={};
  for(const [id,r] of Object.entries(registry)){
    if(!id.startsWith('recette:') || r.assetTemplate!=='fiche-recette-v1') continue;
    assert.equal(r.assetLayout,'portrait');
    assert.match(r.path,/^\/images\/social\/recettes\/[\w-]+\.(?:jpe?g|webp|png)$/i);
    for(const digest of [r.sha256,r.originalSha256,r.recipeCardFingerprint]) assert.match(digest,/^[a-f0-9]{64}$/);
    assert.match(r.assetVersion,/^v\d{8}(?:-[a-f0-9]{12})?$/);
    const url='https://www.cuisine-du-cambodge.com/social-assets/'+id.replace(':','-')+'-'+r.assetVersion+'.jpg';
    cards[id]={url,path:r.path,sha256:r.sha256,originalSha256:r.originalSha256,recipeCardFingerprint:r.recipeCardFingerprint};
  }
  const nodes=workflow.nodes.filter(n=>n.name==='Préparer envoi stable');
  assert.equal(nodes.length,1);
  const p=nodes[0].parameters;
  const anchor='const notification=input.notification===true;';
  assert.equal(p.jsCode.split(anchor).length,2,'unknown validation node');
  assert.ok(p.jsCode.includes("const form=$('Préparer le formulaire courant').last().json;"));
  assert.ok(!p.jsCode.includes('verifyRecipeMail'),'already guarded');
  p.jsCode=p.jsCode.replace(anchor,()=>anchor+'\nif(!notification) ('+verifyRecipeMail.toString()+')(form,'+JSON.stringify(cards)+');\n');
  return workflow;
}

// Patch an existing export offline, preserving the deployed graph and settings.
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const [input,output]=process.argv.slice(2);
  assert.ok(input && output,'expected input and output file names');
  const w=guardRecipeMail(JSON.parse(readFileSync(input,'utf8')));
  writeFileSync(output,JSON.stringify(w,null,2)+'\n',{flag:'wx',mode:0o600});
}
