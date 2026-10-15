'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { downloadJson } from '../clinic-intake';
import '../care-workspace.css';

const checks = [
  ['access', 'Open on another device', 'Open the hosted app in Safari, Chrome or Edge and sign in with the authorized account. It should open without the development computer running.'],
  ['patient', 'Patient or caregiver check-in', 'Load the synthetic test plan. Choose who is answering, then complete the symptom and seated-readiness questions. Confirm that the source is labeled correctly.'],
  ['camera', 'Camera setup', 'Stay safely seated. Open the camera only when ready. Allow camera permission, then choose face framing or seated MSK tracking. Do not stand or walk for this demo.'],
  ['quality', 'Tracking quality', 'Ask a caregiver to adjust the camera. Check that framing guidance matches the view and rejected frames do not display current angles. Record any missing or flickering tracking as an issue, not a patient finding.'],
  ['stop', 'Stop and finish', 'Stop the observation, turn off the camera, and finish. Confirm the browser camera indicator turns off.'],
  ['doctor', 'Doctor review on this device', 'Open Doctor workspace in the same app tab. Select the check-in and inspect source, accepted/excluded frames and observation provenance. This does not test delivery to a different device.'],
  ['layout', 'Readable controls', 'Check portrait and landscape layouts and larger text. Buttons and instructions should remain usable without horizontal scrolling.'],
  ['voice', 'Optional voice controls', 'Open voice controls. Test only if the browser offers supported local recognition. Otherwise mark Blocked; buttons and caregiver assistance should still work.'],
] as const;

export default function TestingPage() {
  const [device, setDevice] = useState('');
  const [browser, setBrowser] = useState('');
  const [results, setResults] = useState<Record<string, string>>({});
  const completed = Object.values(results).filter(value => value !== 'Not tested').length;
  return <div className="care-app"><main className="care-provider">
    <p className="care-eyebrow">AMERICAN WELLNESS · DEVICE TESTING</p>
    <h1 style={{fontSize:'2rem',fontWeight:700}}>Test on your phone or computer</h1>
    <p>Use fictional patient data only. This checklist records your observations; it does not automatically test the camera or certify clinical accuracy.</p>
    <p><a href="/" target="_blank" rel="noopener noreferrer" style={{textDecoration:'underline',fontWeight:700}}>Open the patient and doctor demo in another tab</a></p>
    <section className="care-card"><h2>Before you start</h2><p>Sign in with the same authorized account. No software installation or connection to the development computer is required. A caregiver should assist with camera setup when needed.</p><p><strong>Saved records:</strong> approved fictional plans and submitted summaries are stored under the signed-in account. Reopen the same patient link on another device and reload the record. Detailed frame charts and this checklist remain local to the current tab.</p>
      <label className="care-field">Device model (no personal identifiers)<input maxLength={80} value={device} onChange={e=>setDevice(e.target.value)} placeholder="For example: iPhone 14 or Windows laptop" /></label>
      <label className="care-field">Browser and version<input maxLength={80} value={browser} onChange={e=>setBrowser(e.target.value)} placeholder="For example: Safari 18" /></label>
    </section>
    {checks.map(([id,title,instruction],index)=><section className="care-card" key={id}><h2>{index+1}. {title}</h2><p>{instruction}</p><label className="care-field">Result for {title}<select value={results[id] ?? 'Not tested'} onChange={e=>setResults(old=>({...old,[id]:e.target.value}))}>{['Not tested','Pass','Fail','Blocked'].map(value=><option key={value}>{value}</option>)}</select></label></section>)}
    <section className="care-card"><h2>Save your test results</h2><p>{completed} of {checks.length} checks recorded. Unchecked items stay “Not tested.” No patient information, camera frames or audio are collected by this checklist.</p><Button disabled={!completed} onClick={()=>downloadJson('aw-device-test.json',{schemaVersion:1,testPlan:'aw-device-smoke-v1',testedAt:new Date().toISOString(),device,browser,manualObservations:true,clinicalValidation:false,checks:checks.map(([id,title])=>({id,title,result:results[id]??'Not tested'})),limitations:['Account-scoped fictional records only; separate clinical roles not configured','No clinical accuracy certification','Checklist is local to this open tab']})}>Download test checklist</Button><p>The download is not sent to the clinic. Refresh clears this checklist.</p></section>
    <section className="care-card"><h2>What the next integration test must prove</h2><p>Verify the connected test workflow: patient submits on device A → server acknowledges once → authorized doctor sees the same record on device B → records survive refresh → unauthorized users cannot see them. Test this using the same authorized account and fictional patient. Separate production patient, caregiver and staff permissions are still pending.</p></section>
  </main></div>;
}
