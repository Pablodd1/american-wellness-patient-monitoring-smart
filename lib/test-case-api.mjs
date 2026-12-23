import { sampleDevices } from './tenovi-measurements.mjs';
import { emptyIntake, exampleIntake, isTestPatient, validateIntake, approvalIssues, sessionForStorage } from './clinical-intake.mjs';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export function createCaseHandlers(db,user,actor=user){
async function read(database,owner,patientId){
 const row=await database.prepare('SELECT record, revision FROM test_patient_cases WHERE owner_id = ? AND patient_id = ?').bind(owner,patientId).first();
 if(row||patientId!=='demo-jordan')return row;
 return database.prepare('SELECT record, revision FROM test_cases WHERE owner_id = ?').bind(owner).first();
}
const initial=patientId=>patientId==='demo-jordan'?emptyIntake():exampleIntake(patientId);
async function GET(request){
 const owner=user(request);if(!owner)return json({error:'Sign in to the private test site to load your record.'},401);
 const patientId=new URL(request.url).searchParams.get('patientId')??'demo-jordan';if(!isTestPatient(patientId))return json({error:'Unknown demonstration patient.'},400);
 try {const row=await read(db(),owner,patientId);return json({record:row?JSON.parse(row.record):initial(patientId),revision:row?.revision??0,access:'Private signed-in test owner; workspace choices are not separate clinical roles'});}catch{return json({error:'Test storage could not be loaded. Your open-page data is unchanged.'},503);}
}
async function POST(request){
 const owner=user(request);if(!owner)return json({error:'Authentication required.'},401);
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Same-origin request required.'},403);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required.'},415);
 try {
  const raw=await request.text();if(raw.length>120000)return json({error:'Test record exceeds 120 KB.'},413);
  let input;try{input=JSON.parse(raw);}catch{return json({error:'Invalid JSON.'},400);}if(!input||typeof input!=='object')return json({error:'Invalid request.'},400);if(!Number.isInteger(input.revision)||input.revision<0)return json({error:'Invalid record revision.'},400);
  const patientId=input.patientId??'demo-jordan';if(!isTestPatient(patientId))return json({error:'Unknown demonstration patient.'},400);
  const database=db();const row=await read(database,owner,patientId);
  if((row?.revision??0)!==input.revision)return json({error:'This record changed on another device. Reload it before saving; your draft is still on screen.'},409);
  const previous=row?JSON.parse(row.record):initial(patientId);let record=previous;const now=new Date().toISOString();
  if(['save','approve'].includes(input.action)){
   try{record=validateIntake(input.record);}catch(error){return json({error:error.message},400);}if(record.patientId!==patientId)return json({error:'Patient selection does not match this draft.'},400);record.sessions=previous.sessions;record.planHistory=previous.planHistory??[];record.handoff=null;
   if(input.action==='approve'){
    const issues=approvalIssues(record);if(issues.length)return json({error:'Complete: '+issues.join(', ')},422);
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(record)));
    const digest=Array.from(new Uint8Array(hash)).map(v=>v.toString(16).padStart(2,'0')).join('');
    record.approved={digest,at:now,reviewer:record.clinician,authenticatedOwner:actor(request),scope:'Test approval only; not a clinical electronic signature'};
    const snapshot={...record,sessions:[],planHistory:[],handoff:null};
    record.planHistory=[...record.planHistory,{digest,at:now,snapshot:JSON.stringify(snapshot)}];
   }
   if(previous.sampleDevices) record.sampleDevices=previous.sampleDevices;
  } else if(input.action==='sample-devices'){
   if(!record.approved || !record.consent) return json({error:'Approve a consented test plan first.'},422);
   if(record.sampleDevices?.planVersion===record.approved.digest)return json({record,revision:row.revision});
   record={...record,sampleDevices:sampleDevices(patientId,record.approved,now),handoff:null};
  } else if(input.action==='session'){
   let session;try{session={...sessionForStorage(input.session,record.approved),submittedBy:actor(request)};}catch(error){return json({error:error.message},400);}
   if(record.sessions.some((s)=>s.id===session.id))return json({record,revision:row?.revision??0});
   if(record.sessions.some(s=>s.status==='Needs review'||s.status==='Reviewed — hold for reassessment'))return json({error:'A prior assessment is held for clinician review. Review its disposition before another submission.'},422);
   if(record.sessions.length>=100)return json({error:'Test record has reached 100 sessions. Export before starting a new testing cycle.'},422);
   record={...record,sessions:[...record.sessions,session],handoff:null};
  } else if(input.action==='acknowledge'){
   const concern=record.sessions.find(s=>s.id===input.sessionId);
   if(!concern || concern.status!=='Needs review')return json({error:'Choose an open concern.'},422);
   if(concern.acknowledgedAt)return json({record,revision:row.revision});
   record={...record,sessions:record.sessions.map(s=>s===concern?
    {...s,acknowledgedAt:now,acknowledgedBy:actor(request)}:s)};
  } else if(input.action==='review'){
   if(typeof input.sessionId!=='string'||!['Continue approved plan','Hold for clinician reassessment'].includes(input.disposition))return json({error:'Select a session and disposition.'},422);
   if(!record.sessions.some((s)=>s.id===input.sessionId))return json({error:'Session not found in this record.'},404);
   const status=input.disposition==='Continue approved plan'?'Reviewed — continue approved plan':'Reviewed — hold for reassessment';
   if(record.sessions.some(s=>s.id===input.sessionId&&s.status===status))return json({record,revision:row.revision});
   const reviewer=actor(request);
   record={...record,sessions:record.sessions.map(s=>{
     if(s.id!==input.sessionId)return s;
     // Retain the last known decision for older records on their first update.
     const history=s.reviews??(s.reviewedAt?[{status:s.status,at:s.reviewedAt,by:s.reviewer}]:[]);
     const seen=s.status==='Needs review'&&!s.acknowledgedAt?{acknowledgedAt:now,acknowledgedBy:reviewer}:{};
     return {...s,...seen,status,reviewedAt:now,reviewer,reviews:[...history,{status,at:now,by:reviewer}]};
   }),handoff:null};
  } else if(input.action==='handoff'){
   if(!record.approved||!record.sessions.length)return json({error:'Approve a plan and save an assessment before billing handoff.'},422);
   if(record.sessions.some((s)=>!s.status.startsWith('Reviewed')))return json({error:'Review all saved assessments before billing handoff.'},422);
   record={...record,handoff:{id:crypto.randomUUID(),at:now,by:actor(request),status:'Internal test queue — awaiting billing review',claimEnabled:false,missing:['Approved medical-device qualification','Payer / MAC / modifiers','Eligible practitioner time and real-time interaction','Coding-owner claim review']}};
  } else return json({error:'Unknown action.'},400);
  if(JSON.stringify(record).length>480000)return json({error:'Test record storage limit reached. Export this test record before continuing.'},413);
  const revision=input.revision+1;
  const result=await database.prepare('INSERT INTO test_patient_cases (owner_id, patient_id, record, revision, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(owner_id, patient_id) DO UPDATE SET record = excluded.record, revision = excluded.revision, updated_at = excluded.updated_at WHERE test_patient_cases.revision = ? RETURNING revision').bind(owner,patientId,JSON.stringify(record),revision,now,input.revision).first();
  if(!result)return json({error:'Concurrent change detected. Reload before saving.'},409);
  return json({record,revision});
 }catch{return json({error:'Test storage is unavailable. Keep your draft open and retry.'},503);}
}

return {GET,POST};
}
