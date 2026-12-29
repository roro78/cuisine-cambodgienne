/** Derive an isolated inactive n8n comment workflow from a verified LIVE 02 export. No changes to 02/03. */
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {claimRecipeComment,recordRecipeComment,commentRequest,confirmedCommentId} from './recipe-comment-publication.mjs';
const [input,output,probeId]=process.argv.slice(2);assert.ok(input&&output&&/^[1-9][0-9]*(_[1-9][0-9]*)?$/.test(probeId),'existing published object ID required');
const live=JSON.parse(readFileSync(input));const http=live.nodes.find(n=>n.name==='Publier la photo Facebook'),pg=live.nodes.find(n=>n.name==='Lire une proposition approuvée'),code=live.nodes.find(n=>n.name==='Normaliser réponse Facebook');assert.equal(live.settings.timezone,'Europe/Paris');assert.ok(http.credentials?.httpHeaderAuth&&pg.credentials?.postgres);
const nodes=[],connections={}; const add=(name,type,typeVersion,parameters,position,credentials)=>{let n={name,type,typeVersion,parameters,position,id:randomUUID(),...(credentials?{credentials}:{})};nodes.push(n);return n;}; const connect=(a,b)=>{connections[a]={main:[[{node:b,type:'main',index:0}]]};};
const sql=(name,query,pos,replacements)=>add(name,pg.type,pg.typeVersion,{operation:'executeQuery',query,options:replacements?{queryReplacement:replacements}:{}},pos,pg.credentials);
const req=(name,parameters,pos)=>add(name,http.type,http.typeVersion,{...parameters,authentication:http.parameters.authentication,genericAuthType:http.parameters.genericAuthType,options:{}},pos,http.credentials);
const js=(name,jsCode,pos)=>add(name,code.type,code.typeVersion,{jsCode},pos);
add('Toutes les minutes à midi','n8n-nodes-base.scheduleTrigger',1.2,{rule:{interval:[{field:'cronExpression',expression:'20 * 12 * * *'}]}},[0,0]);
sql('Réserver commentaire approuvé',claimRecipeComment,[240,0]);
js('Vérifier réservation commentaire',`const items=$input.all();if(!items.length||!items[0].json.id)return [];if(items.length!==1)throw Error('multiple_comment_claims');const claim=items[0].json;const request=(${commentRequest.toString()})(claim);return [{json:{...claim,...request}}];`,[480,0]);
req('Publier le premier commentaire',{method:'POST',url:'={{$json.url}}',sendBody:true,contentType:'form-urlencoded',bodyParameters:{parameters:[{name:'message',value:'={{$json.message}}'}]}},[720,0]);
// The production 02 has a proven response decoder for HTTP/stream wrappers.
const raw=code.parameters.jsCode,render=raw.match(/\(function normalizeMetaBody\([\s\S]*?\}\)\(\$json\)/);assert.ok(render,'live Facebook decoder missing');
js('Confirmer réponse Meta',`const items=$input.all();if(items.length!==1)throw Error('ambiguous_comment_response');const $json=items[0].json;const body=${render[0]};const commentId=(${confirmedCommentId.toString()})(body);const claim=$('Vérifier réservation commentaire').first().json;return [{json:{postId:claim.id,commentId,commentSha256:claim.comment_sha256}}];`,[960,0]);
sql('Enregistrer commentaire sans doublon',recordRecipeComment,[1200,0],'={{[$json.postId,$json.commentId,$json.commentSha256]}}');
const chain=['Toutes les minutes à midi','Réserver commentaire approuvé','Vérifier réservation commentaire','Publier le premier commentaire','Confirmer réponse Meta','Enregistrer commentaire sans doublon'];for(let i=0;i<chain.length-1;i++)connect(chain[i],chain[i+1]);
add('Qualification lecture seule','n8n-nodes-base.manualTrigger',1,{},[0,320]);
req('Lire capacité Meta de commenter',{method:'GET',url:`https://graph.facebook.com/v26.0/${probeId}/comments?fields=id&limit=1&summary=true`},[240,320]);
js('Contrôler capacité sans écrire',`const $json=$input.first().json; const body=${render[0]};if(!body||body.error)throw Error('comment_read_not_authorized');return [{json:{canComment:body.summary?.can_comment??null,readOk:Array.isArray(body.data),commentCount:body.summary?.total_count??null}}];`,[480,320]);
sql('Vérifier SQL par EXPLAIN','EXPLAIN (FORMAT JSON) '+claimRecipeComment,[720,320]);
for(const [a,b] of [['Qualification lecture seule','Lire capacité Meta de commenter'],['Lire capacité Meta de commenter','Contrôler capacité sans écrire'],['Contrôler capacité sans écrire','Vérifier SQL par EXPLAIN']])connect(a,b);
writeFileSync(output,JSON.stringify({name:'Cuisine du Cambodge - 04 - Premier commentaire recette',nodes,connections,active:false,settings:{timezone:'Europe/Paris',executionOrder:'v1',saveDataErrorExecution:'all',saveDataSuccessExecution:'all'}},null,2)+'\n',{flag:'wx',mode:0o600});console.log('10 nodes, separate manual read-only path and sealed scheduled path, inactive');
