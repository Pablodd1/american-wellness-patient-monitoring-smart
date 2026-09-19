import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createCaseHandlers} from '../lib/test-case-api.mjs';
import {exampleIntake} from '../lib/clinical-intake.mjs';
function setup(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('../drizzle/0000_noisy_barracuda.sql',import.meta.url),'utf8'));
 const database={prepare(sql){return {bind(...values){return {async first(){return sqlite.prepare(sql).get(...values)??null;}};}};}};
 // This fixture simulates dispatcher identity only inside the handler tests. Production has no bypass.
 const h=createCaseHandlers(()=>database,r=>r.headers.get('test-owner'));
 async function call(method='GET',body=null,owner='owner-a',origin='https://test.local'){
  const headers={};if(owner)headers['test-owner']=owner;if(method==='POST'){headers.origin=origin;headers['content-type']='application/json';}
  const response=await h[method](new Request('https://test.local/api/test-case',{method,headers,...(body?{body:JSON.stringify(body)}:{})}));return {status:response.status,data:await response.json()};
 }
 return {call,close:()=>sqlite.close()};
}
function valid(){const p=exampleIntake();p.consent=true;p.caregiverVerified=true;p.transcriptReviewed=true;return p;}
test('API enforces identity, same-origin writes, validation and owner isolation',async()=>{
 const t=setup();try{
 assert.equal((await t.call('GET',null,null)).status,401);
 assert.equal((await t.call('POST',{action:'save',revision:0,record:valid()},'owner-a','https://evil.example')).status,403);
 assert.equal((await t.call('POST',{action:'approve',revision:0,record:exampleIntake()})).status,422);
 const saved=await t.call('POST',{action:'save',revision:0,record:valid(),owner:'owner-b'});assert.equal(saved.status,200);assert.equal(saved.data.revision,1);
 assert.equal((await t.call('GET',null,'owner-b')).data.revision,0);
 assert.equal((await t.call('GET')).data.revision,1);
 assert.equal((await t.call('POST',{action:'save',revision:0,record:valid()})).status,409);
 }finally{t.close();}
});
test('evaluation approval to assessment to review and billing queue persists exact plan evidence',async()=>{
 const t=setup();try{
 let r=await t.call('POST',{action:'approve',revision:0,record:valid()});assert.equal(r.status,200);assert.equal(r.data.record.planHistory.length,1);const plan=r.data.record.approved.digest;
 const session={id:'test-session',planVersion:plan,actor:'Patient',symptom:'About the same',dailyReport:{falls:'No new concern'},durationSeconds:30,cameraSummary:'No camera evidence'};
 r=await t.call('POST',{action:'session',revision:1,session});assert.equal(r.status,200);assert.equal(r.data.revision,2);
 assert.equal((await t.call('POST',{action:'session',revision:2,session})).data.revision,2);
 assert.equal((await t.call('POST',{action:'handoff',revision:2})).status,422);
 r=await t.call('POST',{action:'review',revision:2,sessionId:session.id,disposition:'Continue approved plan'});assert.equal(r.status,200);
 r=await t.call('POST',{action:'handoff',revision:3});assert.equal(r.status,200);assert.equal(r.data.record.handoff.claimEnabled,false);
 const changed=valid();changed.goals='Revised fictional goal';r=await t.call('POST',{action:'save',revision:4,record:changed});assert.equal(r.data.record.approved,null);assert.equal(r.data.record.planHistory[0].digest,plan);assert.equal(r.data.record.sessions.length,1);assert.equal(r.data.record.handoff,null);
 assert.equal((await t.call('POST',{action:'session',revision:5,session:{...session,id:'s2'}})).status,400);
 r=await t.call('POST',{action:'approve',revision:5,record:changed});assert.equal(r.data.record.planHistory.length,2);assert.notEqual(r.data.record.approved.digest,plan);
 assert.equal((await t.call('POST',{action:'session',revision:6,session:{...session,id:'s2'}})).status,400);
 const reloaded=await t.call('GET');assert.equal(reloaded.data.revision,6);assert.equal(reloaded.data.record.planHistory.length,2);
 }finally{t.close();}
});
test('a safety hold blocks subsequent assessment submission until a clinician disposition is recorded',async()=>{
 const t=setup();try{
 const approved=await t.call('POST',{action:'approve',revision:0,record:valid()});
 const session={id:'held-session',planVersion:approved.data.record.approved.digest,actor:'Caregiver',symptom:'Something feels worse',dailyReport:{falls:'New or worse concern'},stopped:true};
 assert.equal((await t.call('POST',{action:'session',revision:1,session})).status,200);
 assert.equal((await t.call('POST',{action:'session',revision:2,session:{...session,id:'second'}})).status,422);
 assert.equal((await t.call('POST',{action:'review',revision:2,sessionId:'held-session',disposition:'Hold for clinician reassessment'})).status,200);
 assert.equal((await t.call('POST',{action:'session',revision:3,session:{...session,id:'second'}})).status,422);
 }finally{t.close();}
});
