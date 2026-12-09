import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const flow=JSON.parse(readFileSync(new URL('../automation/n8n/02-publish-approved.json',import.meta.url)));
const node=name=>flow.nodes.find(n=>n.name===name);
const base='https://n8n.orvekio.com/cdc-social-media/sha256/';
const kep='c9ccc9bad20431bf258619d0815bba42575323724f4f57043cf4b5fea527e540';
const invoke=(name,context)=>runInNewContext('(function(){'+node(name).parameters.jsCode+'})()',context,{timeout:1000});
const expr=(value,current,reserved)=>{
  assert.ok(value.startsWith('={{')&&value.endsWith('}}'));
  return runInNewContext(value.slice(3,-2),{
    $json:current,
    $:name=>{
      assert.equal(name,'Vérifier la réservation avant Meta');
      return {first:()=>({json:reserved})};
    }
  },{timeout:1000});
};
const prepare=rows=>invoke('Préparer le JPEG approuvé',{ $input:{all:()=>rows.map(json=>({json}))} });
const seed={id:'7',asset_sha256:kep,approval_seal:'a'.repeat(64)};

test('Kep V2 and a future qualified digest use the same immutable HTTPS route',()=>{
  const fb=node('Publier la photo Facebook').parameters.bodyParameters.parameters;
  for (const sha of [kep,'b'.repeat(64)]) {
    const prepared=prepare([{...seed,asset_sha256:sha}])[0].json;
    const row={...prepared,instagram_caption:'Poivre et marché.',facebook_caption:'Une autre légende.'};
    const download=expr(node('Télécharger le JPEG à vérifier').parameters.url,row);
    const packet={...row,fb_state:'published',facebook_post_id:'123'};
    const ig=JSON.parse(expr(node('Créer le conteneur Instagram').parameters.body,packet,row));
    assert.equal(download,base+sha+'.jpg');
    assert.equal(expr(fb.find(p=>p.name==='url').value,row),download);
    assert.equal(expr(fb.find(p=>p.name==='caption').value,row),row.facebook_caption);
    assert.deepEqual(ig,{image_url:download,caption:row.instagram_caption});
    assert.throws(()=>expr(node('Créer le conteneur Instagram').parameters.body,{success:true},row),/facebook_non_confirme/);
    assert.throws(()=>expr(node('Créer le conteneur Instagram').parameters.body,{...packet,id:'8'},row),/facebook_non_confirme/);
  }
});

test('approval metadata and media download fail closed before the atomic reservation',()=>{
  assert.equal(prepare([]).length,0);
  assert.equal(prepare([{success:true}]).length,0);
  assert.throws(()=>prepare([{...seed,asset_sha256:'https://other.invalid/img.jpg'}]),/approbation_invalide/);
  assert.throws(()=>prepare([{...seed,approval_seal:''}]),/approbation_invalide/);
  assert.throws(()=>prepare([seed,seed]),/approbation_invalide/);
  const prepared=prepare([seed])[0].json;
  const check=digest=>invoke('Confirmer le JPEG et ses droits',{
    $:()=>({first:()=>({json:prepared})}),$input:{first:()=>({json:{assetSha256:digest}})}
  });
  assert.equal(check(kep)[0].json,prepared);
  assert.throws(()=>check('e'.repeat(64)),/jpeg_social_non_conforme/);
  const next=name=>flow.connections[name].main[0].map(edge=>edge.node);
  const chain=['Tous les jours à 12 h','Lire une proposition approuvée','Préparer le JPEG approuvé',
    'Télécharger le JPEG à vérifier','Empreinte du JPEG social','Confirmer le JPEG et ses droits',
    'Claim atomique uniquement si validé','Vérifier la réservation avant Meta','Publier la photo Facebook',
    'Normaliser réponse Facebook','Mémoriser le résultat Facebook','Créer le conteneur Instagram'];
  for(let i=0;i<chain.length-1;i++) assert.deepEqual(next(chain[i]),[chain[i+1]]);
  const claim=node('Claim atomique uniquement si validé').parameters.query;
  assert.match(claim,/WHERE id=\$1/);
  assert.match(claim,/sha256'=\$2/);
  assert.match(claim,/_social_approval_seal'=\$3/);
  assert.match(claim,/FOR UPDATE SKIP LOCKED/);
  assert.equal(node('Empreinte du JPEG social').parameters.type,'SHA256');
});
