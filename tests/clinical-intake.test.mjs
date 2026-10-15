import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyIntake,validateIntake,approvalIssues,intakeNote,sessionForStorage} from '../lib/clinical-intake.mjs';
import {measureHeadAlignment} from '../lib/msk-projection.mjs';
function complete(){const p=emptyIntake();Object.assign(p,{clinician:'Test clinician',chiefConcern:'Fictional coordination concern',diagnosis:'Ataxia',icd:'R27.0',goals:'Supported function',clinicalPlan:'Clinician-supervised monitoring',note:'Reviewed test note',followupDate:'2026-10-01',startDate:'2026-09-19',consent:true,caregiverVerified:true,transcriptReviewed:true,tasks:['body','neck']});return p;}
test('unreviewed intake cannot approve; concerns require a disposition',()=>{
 assert.ok(approvalIssues(emptyIntake()).length>5);const p=complete();assert.deepEqual(approvalIssues(p),[]);p.swallowConcern='Concern reported';assert.ok(approvalIssues(p).some(s=>s.includes('Swallowing')));p.referral='SLP referral';assert.deepEqual(approvalIssues(p),[]);p.followupDate='2026-09-31';assert.ok(approvalIssues(p).some(s=>s.includes('dates')));
});
test('untrusted intake rejects real-record flags, wrong patient, invalid scores and invented tasks',()=>{
 const p=complete();assert.throws(()=>validateIntake({...p,testOnly:false}));assert.throws(()=>validateIntake({...p,patientId:'another'}));assert.throws(()=>validateIntake({...p,sara:'41'}));assert.throws(()=>validateIntake({...p,tug:'NaN'}));assert.throws(()=>validateIntake({...p,tasks:['swallow-water']}));assert.throws(()=>validateIntake({...p,exam:{}}));assert.equal(validateIntake(p).sara,'');assert.equal(validateIntake({...p,approved:{digest:'forged'}}).approved,null);
});
test('notes preserve missing observations and do not turn transcripts into exam findings',()=>{
 const p=complete();p.transcript='An unreviewed voice may say something about muscles';const note=intakeNote(p);assert.ok(note.includes('Not assessed'));assert.ok(note.includes('Not measured'));assert.ok(note.includes('No medication recommendation'));assert.ok(!note.includes(p.transcript));
});
test('assessment submissions require exact approved version and keep only bounded derived summaries',()=>{
 const approved={digest:'valid'};const input={id:'s1',actor:'Patient',planVersion:'valid',symptom:'About the same',dailyReport:{falls:'New or worse concern'},durationSeconds:20,cameraSummary:'a'.repeat(7000),rawVideo:'must not survive'};
 assert.throws(()=>sessionForStorage(input,null));assert.throws(()=>sessionForStorage({...input,planVersion:'old'},approved));assert.throws(()=>sessionForStorage({...input,actor:'forged'},approved));const s=sessionForStorage(input,approved);assert.equal(s.status,'Needs review');assert.equal(s.cameraSummary.length,6000);assert.equal(s.rawVideo,undefined);assert.equal(s.receivedAt.length,24);
});
test('head alignment is scale invariant and missing/occluded/multiple-person observations stay null',()=>{
 const p=Array.from({length:33},()=>({x:.5,y:.5,visibility:1}));p[7]={x:.4,y:.2,visibility:1};p[8]={x:.6,y:.2,visibility:1};p[11]={x:.3,y:.5,visibility:1};p[12]={x:.7,y:.5,visibility:1};assert.equal(measureHeadAlignment([p],640,480),0);p[7].x+=.05;p[8].x+=.05;const angle=measureHeadAlignment([p],640,480);assert.ok(angle>0);assert.equal(measureHeadAlignment([p],1280,960),angle);assert.equal(measureHeadAlignment([p,p],640,480),null);p[7].visibility=.1;assert.equal(measureHeadAlignment([p],640,480),null);assert.equal(measureHeadAlignment([],640,480),null);
});

test('uncertain overall answers are stored as a review hold even without detailed answers',()=>{
 const result=sessionForStorage({id:'uncertain',actor:'Caregiver',planVersion:'p',symptom:'I need help answering'}, {digest:'p'});
 assert.equal(result.status,'Needs review');
 assert.equal(result.cameraSummary,'No camera evidence');
});
