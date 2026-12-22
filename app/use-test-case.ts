'use client';
import {useEffect,useState} from 'react';
import {reportTechnical} from './technical-telemetry';
import {emptyIntake} from '@/lib/clinical-intake.mjs';
export type Intake=ReturnType<typeof emptyIntake>;
export function useTestCase(initialPatientId='demo-jordan'){
 const [record,setRecord]=useState<Intake>(()=>emptyIntake(initialPatientId)),[revision,setRevision]=useState(0),[status,setStatus]=useState('Loading private test record…'),[busy,setBusy]=useState(true),[connected,setConnected]=useState(false);
 async function load(patientId=initialPatientId){setBusy(true);try{const response=await fetch('/api/test-case?patientId='+encodeURIComponent(patientId),{cache:'no-store'});const data=await response.json() as {record:Intake;revision:number;error?:string};if(!response.ok)throw Error(data.error);setRecord(data.record);setRevision(data.revision);setConnected(true);setStatus(`Private test record loaded · revision ${data.revision}.`);return data.record;}catch(e){setConnected(false);setStatus(e instanceof Error?e.message:'Unable to load test record.');return false;}finally{setBusy(false);}}
 // Fetch the external account record once; state changes occur after the response.
 // oxlint-disable-next-line react/react-compiler
 useEffect(()=>{void load();},[initialPatientId]);
 async function command(action:string,payload:Record<string,unknown>={}){setBusy(true);if(payload.record){const draft=payload.record as Intake;payload={...payload,record:{...draft,planHistory:[],sessions:[],approved:null,handoff:null}};}try{const response=await fetch('/api/test-case',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,revision,action,patientId:record.patientId})});const data=await response.json() as {record:Intake;revision:number;error?:string};if(response.status===409&&action==='session'){await load(record.patientId);setStatus('The saved record changed on another device. Your assessment is still open. Retry if the approved plan is unchanged; otherwise download it for clinician review.');reportTechnical('assessment_save_failed','open');return false;}if(!response.ok)throw Error(data.error);setRecord(data.record);setRevision(data.revision);setConnected(true);reportTechnical('assessment_save_failed','resolved');setStatus(`Saved to private test storage · revision ${data.revision}.`);return true;}catch(e){reportTechnical('assessment_save_failed','open');setStatus(e instanceof Error?e.message:'Save failed. Your draft remains on screen.');return false;}finally{setBusy(false);}}
 return {record,revision,status,busy,connected,load,command};
}
