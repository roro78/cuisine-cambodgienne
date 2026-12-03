/** Offline admission gate for alternative images. No I/O, no implicit rights approval. */
export function qualifyAlternativeCatalog(candidates, sources) {
  if (!Array.isArray(candidates) || candidates.length > 1000 || !sources || typeof sources !== 'object') throw Error('invalid_catalogue');
  const catalog=Object.create(null), excluded=[], seen=new Set();
  const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  const nonempty=x=>typeof x==='string'&&x.trim().length>0;
  for (const [index,q] of candidates.entries()) {
    const reject=reason=>excluded.push({index,sourceId:typeof q?.sourceId==='string'?q.sourceId:null,reason});
    const id=q?.sourceId;
    if(typeof id!=='string'||!/^(recette|ingredient|culture|atelier|technique):[a-z0-9-]+$/.test(id)||!Object.hasOwn(sources,id)){reject('unknown_source');continue;}
    const source=sources[id],r=q.rights,e=q.evidence;
    if(!/^[a-f0-9]{16}$/.test(q.fingerprint??'')||q.fingerprint!==source.fingerprint){reject('source_fingerprint_mismatch');continue;}
    if(!r||r.approved!==true||typeof r.generated!=='boolean'||!sha(r.sha256)||!sha(r.originalSha256)||!['author','license','original','adaptation','credit'].every(k=>nonempty(r[k]))||!/^https:\/\//.test(r.original)){reject('rights_incomplete');continue;}
    if(!(r.generated===true||r.license==='CC0 1.0'||r.captionCreditRequired===false||r.attributionOnSiteQualified===true)){reject('caption_attribution_unqualified');continue;}
    if(typeof q.imageUrl!=='string'||!/^https:\/\/www\.cuisine-du-cambodge\.com\/social-assets\/[a-z0-9-]+\.jpg$/.test(q.imageUrl)){reject('invalid_public_url');continue;}
    if(!e||!nonempty(e.reviewReference)||!nonempty(e.visualReviewReference)||!nonempty(e.rightsReviewReference)||!Number.isFinite(Date.parse(e.checkedAt))||e.publicHttp!==200||e.deliveryHttp!==200||e.publicDecodedJpeg!==true||e.deliveryDecodedJpeg!==true||e.width!==1080||e.height!==1080||e.publicSha256!==r.sha256||e.deliverySha256!==r.sha256||e.originalSha256!==r.originalSha256||e.deliveryUrl!=='https://n8n.orvekio.com/cdc-social-media/sha256/'+r.sha256+'.jpg'){reject('media_evidence_incomplete');continue;}
    const used=[source,...(source.previous??[])];
    if(used.some(p=>p.imageUrl===q.imageUrl||p.rights?.sha256===r.sha256||p.rights?.originalSha256===r.originalSha256||p.rights?.original===r.original)){reject('original_or_previously_used');continue;}
    const keys=[id+'|url|'+q.imageUrl,id+'|sha|'+r.sha256,id+'|original|'+r.originalSha256,id+'|provenance|'+r.original];
    if(keys.some(k=>seen.has(k))){reject('duplicate_alternative');continue;}
    keys.forEach(k=>seen.add(k));
    (catalog[id]??=[]).push({sourceId:id,fingerprint:q.fingerprint,imageUrl:q.imageUrl,rights:JSON.parse(JSON.stringify(r))});
  }
  return {catalog,excluded};
}
