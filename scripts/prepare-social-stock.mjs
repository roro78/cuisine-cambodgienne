// Merge qualified rights into a private export without replacing live-only nodes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const registry=JSON.parse(readFileSync(new URL('../automation/n8n/social-rights-registry.json',import.meta.url))).rights;
const previous='const source = byRights(candidates.filter(item => item.kind === kindOfDay)) ?? byRights(candidates);';
const priority=`const recentNews = candidates.filter(item =>
  item.id.startsWith('culture:actualite-') && item.publishedOn <= today &&
  Date.parse(today) - Date.parse(item.publishedOn) < 7 * 86400000
).sort((a,b) => b.publishedOn.localeCompare(a.publishedOn));
const source = recentNews[0] ?? byRights(candidates.filter(item => item.kind === kindOfDay)) ?? byRights(candidates);`;
export function updateSelector(code) {
  const marker='const rights = ';
  assert.equal(code.split(marker).length,2);
  const a=code.indexOf(marker)+marker.length, b=code.indexOf(';\n// Angles',a);
  assert.ok(b>a,'unexpected registry boundary');
  const rights=JSON.parse(code.slice(a,b));
  for (const [id,entry] of Object.entries(registry)) {
    if (Object.hasOwn(rights,id)) assert.deepEqual(rights[id],entry,'rights conflict '+id);
    else rights[id]=entry;
  }
  let result=code.slice(0,a)+JSON.stringify(rights,null,2)+code.slice(b);
  const loop='for (const source of feed.items) {';
  const expanded=`const news = (feed.news ?? []).filter(item =>
    item?.kind === 'culture' && /^culture:actualite-[a-z0-9-]+$/.test(item.id) &&
    item.url === origin + '/actualites/' + item.id.slice('culture:actualite-'.length) + '/' &&
    /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(item.publishedOn) && item.publishedOn <= today);
for (const source of [...feed.items, ...news]) {`;
  if (!result.includes(expanded)) {
    assert.equal(result.split(loop).length,2,'unknown source loop');
    result=result.replace(loop,()=>expanded);
  }
  if (!result.includes(priority)) {
    assert.equal(result.split(previous).length,2,'unknown cadence');
    result=result.replace(previous,priority);
  }
  return result;
}
export function prepareStock(input) {
  const result=structuredClone(input);
  const list=Array.isArray(result)?result:[result];
  assert.equal(list.length,1);
  const [workflow]=list;
  assert.equal(workflow.id,'G7jJCMw6bLQE7dD4');
  const selectors=workflow.nodes.filter(n=>n.name==='Choisir un contenu original'&&n.type==='n8n-nodes-base.code');
  assert.equal(selectors.length,1);
  const params=selectors[0].parameters;
  params.jsCode=updateSelector(params.jsCode);
  return result;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [source,destination]=process.argv.slice(2);
  assert.ok(source&&destination);
  const result=prepareStock(JSON.parse(readFileSync(source,'utf8')));
  writeFileSync(destination,JSON.stringify(result),{flag:'wx',mode:0o600});
}
