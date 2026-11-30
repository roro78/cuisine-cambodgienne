import {test} from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {dirname} from 'node:path';
import {syncSocialMedia} from '../scripts/sync-social-media.mjs';
function fixture(fail){
 const calls=[];let stage;
 const step=(name,result)=>async arg=>{calls.push(name);if(name==='pack')stage=dirname(arg.outputDir);if(fail===name)throw Error(name);return result;};
 const manifest={entries:[{}],excluded:['recette:test']};
 return {calls,get stage(){return stage},args:{publicDir:'/unused',destinationDir:'/unused',baseUrl:'https://example.org/cdc-social-media/sha256/',load:step('load',{qualified:[{}],excluded:[]}),pack:step('pack',manifest),install:step('install',{added:1,verified:0}),probe:step('probe',[{},{}])}};
}
test('ordered synchronization and staging cleanup',async()=>{
 const f=fixture();assert.deepEqual(await syncSocialMedia(f.args),{qualified:1,excluded:1,added:1,verified:0,httpChecks:2});
 assert.deepEqual(f.calls,['load','pack','install','probe']);await assert.rejects(access(f.stage));
});
for(const name of ['load','pack','install','probe'])test(name+' failure stops subsequent stages',async()=>{
 const f=fixture(name);await assert.rejects(syncSocialMedia(f.args),new RegExp(name));
 assert.deepEqual(f.calls,['load','pack','install','probe'].slice(0,['load','pack','install','probe'].indexOf(name)+1));
 if(f.stage)await assert.rejects(access(f.stage));
});
test('insecure endpoint rejected before loading',async()=>{
 const f=fixture();await assert.rejects(syncSocialMedia({...f.args,baseUrl:'http://example.org/cdc-social-media/sha256/'}),/invalid_delivery_base/);assert.deepEqual(f.calls,[]);
});
