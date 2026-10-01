import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createTechnicalHandlers} from '../lib/technical-events.mjs';
function setup(){
 const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../drizzle/0002_mighty_flatman.sql',import.meta.url),'utf8'));let now=1000000000;
 const db={prepare(query){const stmt=sql.prepare(query);const bound=(args=[])=>({async first(){return stmt.get(...args)??null;},async all(){return {results:stmt.all(...args)};},async run(){return {meta:stmt.run(...args)};}});return {...bound(),bind(...args){return bound(args);}};}};
 const handlers=createTechnicalHandlers(()=>db,r=>r.headers.get('test-owner'),()=>now);
 async function call(method='GET',body=null,owner='a',origin='https://test.local'){
 const request=new Request('https://test.local/api/system-events',{method:method==='health'?'GET':method,headers:{...(owner?{'test-owner':owner}:{}),origin,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const r=await handlers[method](request);return {status:r.status,data:await r.json()};}
 return {call,sql,advance:ms=>{now+=ms;}};
}
const failure={code:'assessment_save_failed',state:'open',simulation:false};
test('health and event storage require identity and reject cross-origin/extra sensitive fields',async()=>{
 const t=setup();try{
 assert.equal((await t.call('health',null,null)).status,401);
 assert.equal((await t.call('POST',failure,null)).status,401);
 assert.equal((await t.call('POST',failure,'a','https://other.local')).status,403);
 assert.equal((await t.call('POST',{...failure,patientName:'not allowed'})).status,400);
 assert.equal((await t.call('POST',{...failure,code:'arbitrary'})).status,400);
 assert.equal((await t.call('health')).data.checks.database,'ok');
 }finally{t.sql.close();}
});
test('duplicate failures coalesce, recovery persists and reopening counts a new failure',async()=>{
 const t=setup();try{
 assert.equal((await t.call('POST',failure)).data.changed,true);
 assert.equal((await t.call('POST',failure)).data.changed,false);
 let rows=(await t.call()).data.incidents;assert.equal(rows[0].occurrences,1);
 await t.call('POST',{...failure,state:'resolved'});
 assert.equal((await t.call()).data.incidents[0].state,'resolved');
 await t.call('POST',failure);rows=(await t.call()).data.incidents;assert.equal(rows[0].state,'open');assert.equal(rows[0].occurrences,2);
 }finally{t.sql.close();}
});
test('account and simulation isolation; retention excludes old rows',async()=>{
 const t=setup();try{
 await t.call('POST',failure);assert.equal((await t.call('GET',null,'b')).data.incidents.length,0);
 await t.call('POST',{...failure,simulation:true});assert.equal((await t.call()).data.incidents.length,2);
 await t.call('POST',{...failure,simulation:true,state:'resolved'});assert.equal((await t.call()).data.incidents.find(r=>r.code===failure.code).state,'open');
 t.advance(8*86400000);assert.equal((await t.call()).data.incidents.length,0);
 await t.call('POST',failure);assert.equal(t.sql.prepare('SELECT count(*) n FROM technical_incidents').get().n,1);
 }finally{t.sql.close();}
});
test('database failure is degraded health, not a false success',async()=>{
 const h=createTechnicalHandlers(()=>{throw Error('private detail');},()=> 'owner');
 const r=await h.health(new Request('https://test.local'));assert.equal(r.status,503);assert.equal((await r.json()).status,'degraded');
});
