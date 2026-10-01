export const TECHNICAL_EVENTS={
 camera_permission_denied:'Camera permission was declined. Review browser permissions.',
 camera_unavailable:'Camera could not start. Check device connection and browser support.',
 tracking_unavailable:'Tracking result unavailable. Check framing, lighting and camera connection.',
 assessment_save_failed:'Assessment could not be saved. Keep the draft open and retry.',
};
export function validateTechnicalEvent(input){
 if(!input||Object.keys(input).some(k=>!['code','state','simulation'].includes(k))||!Object.hasOwn(TECHNICAL_EVENTS,input.code)||!['open','resolved'].includes(input.state)||typeof input.simulation!=='boolean')throw Error('Invalid technical event');
 return {code:(input.simulation?'simulation:':'')+input.code,state:input.state};
}
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export function createTechnicalHandlers(db,identity,clock=Date.now){
 return {
 async health(request){
  if(!identity(request))return json({error:'Authentication required'},401);
  try{await db().prepare('SELECT 1 FROM technical_incidents LIMIT 1').first();return json({schemaVersion:1,status:'ok',checks:{api:'ok',database:'ok'},scope:'Technical reachability only; clinical services and external vendors not tested'});}catch{return json({schemaVersion:1,status:'degraded',checks:{api:'ok',database:'unavailable'}},503);}
 },
 async GET(request){
  const owner=identity(request);if(!owner)return json({error:'Authentication required'},401);
  try {const result=await db().prepare('SELECT code,state,occurrences,updated_at FROM technical_incidents WHERE owner_id=? AND updated_at>=? ORDER BY updated_at DESC').bind(owner,clock()-7*86400000).all();return json({incidents:result.results,scope:'Signed-in test account; not a production staff role'});}catch{return json({error:'Technical event storage unavailable'},503);}
 },
 async POST(request){
  const owner=identity(request);if(!owner)return json({error:'Authentication required'},401);
  if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Same-origin request required'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required'},415);
  let event;try{const raw=await request.text();if(raw.length>512)return json({error:'Event too large'},413);event=validateTechnicalEvent(JSON.parse(raw));}catch{return json({error:'Invalid technical event'},400);}
  try{
   const database=db(),now=clock();
   await database.prepare('DELETE FROM technical_incidents WHERE owner_id=? AND updated_at<?').bind(owner,now-7*86400000).run();
   // Atomic state updates; repeated reports within a minute cannot inflate the count.
   const result=await database.prepare(`INSERT INTO technical_incidents(owner_id,code,state,occurrences,updated_at)
    SELECT ?,?,?,1,? WHERE ?='open'
    ON CONFLICT(owner_id,code) DO UPDATE SET state=excluded.state, occurrences=technical_incidents.occurrences+1, updated_at=excluded.updated_at
    WHERE technical_incidents.state<>excluded.state OR excluded.updated_at-technical_incidents.updated_at>=60000`).bind(owner,event.code,event.state,now,event.state).run();
   if(event.state==='resolved')await database.prepare("UPDATE technical_incidents SET state='resolved',updated_at=? WHERE owner_id=? AND code=? AND state='open'").bind(now,owner,event.code).run();
   return json({accepted:true,changed:event.state==='resolved'?null:(result.meta?.changes??0)>0,notification:'not-dispatched'});
  }catch{return json({error:'Technical event storage unavailable'},503);}
 }
 };
}
