import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const registry=JSON.parse(await readFile(new URL('automation/n8n/social-rights-registry.json',root),'utf8'));
const target=new URL('automation/n8n/01-drafts-email-approval.json',root);
const original=await readFile(target,'utf8');
const workflow=JSON.parse(original);
const nodes=workflow.nodes.filter(n=>n.name==='Choisir un contenu original'&&n.type==='n8n-nodes-base.code');
const check=(v,m)=>{if(!v)throw Error(m)};
check(registry.schemaVersion===1&&registry.product==='cuisine-du-cambodge'&&registry.rights&&typeof registry.rights==='object'&&!Array.isArray(registry.rights),'invalid_registry');
const entries=Object.entries(registry.rights);
check(entries.length>0&&entries.length<=1000,'invalid_registry_size');
for(const [id,r] of entries){
 check(/^(recette|ingredient|culture|atelier|technique):[a-z0-9-]+$/.test(id),'invalid_id');
 check(r&&typeof r.generated==='boolean'&&['sha256','originalSha256'].every(k=>/^[a-f0-9]{64}$/.test(r[k]??'')),'invalid_digest:'+id);
 check(['author','license','original','adaptation','credit'].every(k=>typeof r[k]==='string'&&r[k].trim()),'missing_provenance:'+id);
 check(/^https:\/\//.test(r.original),'invalid_original:'+id);
 for(const p of [r.path,r.catalogPath].filter(v=>v!==undefined))check(/^\/images\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/i.test(p),'invalid_path:'+id);
 check(typeof r.path==='string','missing_path:'+id);
 check(r.assetVersion===undefined||/^v[0-9]{8}(?:-[a-f0-9]{12})?$/.test(r.assetVersion),'invalid_version:'+id);
 check(r.assetLayout===undefined||r.assetLayout==='portrait','invalid_layout:'+id);
 if(r.assetTemplate!==undefined||r.recipeCardFingerprint!==undefined) {
  check(id.startsWith('recette:')&&r.assetLayout==='portrait'&&r.assetTemplate==='fiche-recette-v1'&&/^[a-f0-9]{64}$/.test(r.recipeCardFingerprint??'')&&/^\/images\/social\/recettes\//.test(r.path),'invalid_recipe_card:'+id);
 }
}
check(nodes.length===1,'invalid_selector');
const code=nodes[0].parameters.jsCode;
const start='const rights = ',end=';\n// Angles';
const a=code.indexOf(start),b=code.indexOf(end,a);
check(a>=0&&b>a&&code.indexOf(start,a+1)===-1,'invalid_registry_boundary');
const next=code.slice(0,a+start.length)+JSON.stringify(registry.rights,null,2)+code.slice(b);
if(process.argv.length===2){check(next===code,'registry_drift');console.log('SOCIAL_RIGHTS_REGISTRY_OK',entries.length);}
else if(process.argv.length===3&&process.argv[2]==='--write'){
 if(next!==code){const before=JSON.stringify(code),after=JSON.stringify(next);check(original.split(before).length===2,'selector_serialization_mismatch');await writeFile(target,original.replace(before,()=>after));}
 console.log('SOCIAL_RIGHTS_REGISTRY_SYNCED',entries.length);
}else throw Error('usage: node scripts/sync-social-rights-registry.mjs [--write]');

