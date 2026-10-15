import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {DEMO_PATIENTS,exampleIntake} from '../lib/clinical-intake.mjs';
// Run only with the isolated loopback identity fixture described in the smoke report.
const base='http://127.0.0.1:4173', worker='http://127.0.0.1:8787';
const checks=[];
async function check(name,fn){await fn();checks.push({name,status:'pass'});}
async function request(path,{method='GET',body,origin=base,direct=false,owner}={}){
 const headers={};if(body){headers['content-type']='application/json';headers.origin=origin;}
 if(owner){headers['oai-authenticated-user-id']=owner;headers['oai-authenticated-user-email']='fixture@example.invalid';}
 const r=await fetch((direct?worker:base)+path,{method,headers,signal:AbortSignal.timeout(10000),...(body?{body:JSON.stringify(body)}:{})});
 return {status:r.status,data:await r.json()};
}
try{
 await check('Unauthenticated case API denied',async()=>assert.equal((await request('/api/test-case',{direct:true})).status,401));
 await check('API and local database reachable',async()=>{const r=await request('/api/health');assert.equal(r.status,200);assert.equal(r.data.checks.database,'ok');});
 await check('Cross-origin mutation denied',async()=>assert.equal((await request('/api/test-case',{method:'POST',origin:'https://evil.invalid',body:{action:'save',revision:0}})).status,403));
 await check('Unknown patient denied',async()=>assert.equal((await request('/api/test-case?patientId=not-a-demo')).status,400));
 for(const patient of DEMO_PATIENTS){
  let state=(await request('/api/test-case?patientId='+patient.id)).data;
  const post=async(action,extra={})=>{const r=await request('/api/test-case',{method:'POST',body:{patientId:patient.id,revision:state.revision,action,...extra}});if(r.status===200)state=r.data;return r;};
  const draft=exampleIntake(patient.id);draft.consent=true;draft.caregiverVerified=true;draft.transcriptReviewed=true;
  await check(patient.name+': reviewed baseline approved',async()=>assert.equal((await post('approve',{record:draft})).status,200));
  const session={id:'http-smoke-'+crypto.randomUUID(),planVersion:state.record.approved.digest,actor:'Caregiver',symptom:patient.scenario==='Worsening'?'Something feels worse':patient.scenario==='Improving'?'Better today':'About the same',dailyReport:{falls:patient.scenario==='Worsening'?'New or worse concern':'No new concern'},cameraSummary:'No camera evidence; HTTP workflow test only',rawVideo:'must never be stored'};
  await check(patient.name+': incorrect plan rejected',async()=>assert.equal((await post('session',{session:{...session,planVersion:'wrong'}})).status,400));
  // A repeat run may contain a prior hold; clear it explicitly as a synthetic reviewer.
  for(const s of state.record.sessions.filter(s=>s.status==='Needs review'||s.status==='Reviewed — hold for reassessment'))assert.equal((await post('review',{sessionId:s.id,disposition:'Continue approved plan'})).status,200);
  await check(patient.name+': assessment persisted with correct source',async()=>{assert.equal((await post('session',{session})).status,200);const saved=state.record.sessions.at(-1);assert.equal(saved.actor,'Caregiver');assert.equal(saved.rawVideo,undefined);assert.equal(saved.status,patient.scenario==='Worsening'?'Needs review':'Awaiting clinician review');});
  await check(patient.name+': duplicate submission idempotent',async()=>{const revision=state.revision;assert.equal((await post('session',{session})).status,200);assert.equal(state.revision,revision);});
  await check(patient.name+': billing packet blocked before review',async()=>assert.equal((await post('handoff')).status,422));
  if(patient.scenario==='Worsening')await check(patient.name+': safety hold blocks next assessment',async()=>assert.equal((await post('session',{session:{...session,id:'blocked-'+crypto.randomUUID()}})).status,422));
  await check(patient.name+': clinician disposition saved',async()=>assert.equal((await post('review',{sessionId:session.id,disposition:patient.scenario==='Worsening'?'Hold for clinician reassessment':'Continue approved plan'})).status,200));
  await check(patient.name+': internal packet never enables claims',async()=>{assert.equal((await post('handoff')).status,200);assert.equal(state.record.handoff.claimEnabled,false);});
  await check(patient.name+': reload preserves exact record and plan',async()=>{const r=await request('/api/test-case?patientId='+patient.id);assert.equal(r.data.revision,state.revision);assert.equal(r.data.record.sessions.at(-1).planVersion,session.planVersion);});
  await check(patient.name+': another account cannot read record',async()=>{const r=await request('/api/test-case?patientId='+patient.id,{direct:true,owner:'other-local-fictional-owner'});assert.equal(r.data.revision,0);});
  await check(patient.name+': stale revision rejected',async()=>{const r=await request('/api/test-case',{method:'POST',body:{patientId:patient.id,revision:state.revision-1,action:'handoff'}});assert.equal(r.status,409);});
 }
 await check('Event payload rejects patient data',async()=>assert.equal((await request('/api/system-events',{method:'POST',body:{code:'assessment_save_failed',state:'open',simulation:true,patientName:'Fictional'}})).status,400));
 const event=state=>request('/api/system-events',{method:'POST',body:{code:'assessment_save_failed',state,simulation:true}});
 await check('Failure deduplication and recovery',async()=>{await event('open');const before=(await request('/api/system-events')).data.incidents.find(i=>i.code==='simulation:assessment_save_failed');await event('open');const repeated=(await request('/api/system-events')).data.incidents.find(i=>i.code===before.code);assert.equal(repeated.occurrences,before.occurrences);await event('resolved');const after=(await request('/api/system-events')).data.incidents.find(i=>i.code===before.code);assert.equal(after.state,'resolved');});
 const manifest=await (await fetch(base+'/vision/manifest.json')).json();
 assert.deepEqual(Object.keys(manifest.models).sort(),['body','face','hand']);
 for(const [key,entry] of Object.entries(manifest.models)){
  assert.ok(entry?.sha256&&entry?.file,'Missing model integrity manifest');
  await check('Model integrity '+key,async()=>{const data=await (await fetch(base+'/vision/'+entry.file)).arrayBuffer();assert.equal(createHash('sha256').update(Buffer.from(data)).digest('hex'),entry.sha256);});
 }
 await mkdir('artifacts',{recursive:true});
 const report={testedAt:new Date().toISOString(),target:base,identity:'Synthetic local dispatcher fixture; production identity not tested',checks,passed:checks.length,failed:0,limitations:['No real patient or camera observations','No production login or clinical accuracy claim','No external notifications or device ingestion']};
 await writeFile('artifacts/workflow-smoke.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}catch(error){console.error('Workflow smoke failed:',error.message);process.exitCode=1;}
