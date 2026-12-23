import {checkInNeedsReview} from './daily-report.mjs';
export const DEMO_PATIENTS = [
 {id:'demo-morgan',name:'Morgan Reed',scenario:'Improving'},
 {id:'demo-avery',name:'Avery Brooks',scenario:'Unchanged'},
 {id:'demo-cameron',name:'Cameron Lee',scenario:'Worsening'},
 {id:'demo-sam',name:'Sam Rivera',scenario:'Home check-in'},
 {id:'demo-riley',name:'Riley Chen',scenario:'Home follow-up'},
 {id:'demo-drew',name:'Drew James',scenario:'Home assessment'},
];
export const isTestPatient = id => id==='demo-jordan'||DEMO_PATIENTS.some(p=>p.id===id);
export const EXAM_DOMAINS = ['Mental status and command-following','Cranial nerves and eye movements','Speech','Strength and tone','Reflexes','Sensation and proprioception','Limb coordination','Truncal control','Gait, turning and assistive device','Tremor / involuntary movement','Vestibular symptoms','Swallowing symptoms / SLP assessment'];
export const PLAN_OPTIONS = [
  {id:'body',label:'Supported seated arm tracking',detail:'Camera framing and projected elbow angles; not a clinical ROM or SARA score.'},
  {id:'face',label:'Face framing observation',detail:'Landmark visibility only; no swallowing or speech diagnosis.'},
  {id:'neck',label:'Head / shoulder alignment observation',detail:'Stay comfortably still. Image-plane alignment only; no neck stretching or swallow challenge.'},
];
export const CLINICAL_SOURCES = [
 ['NINDS: spinocerebellar ataxias','https://www.ninds.nih.gov/health-information/disorders/spinocerebellar-ataxias'],
 ['ASHA: adult dysphagia','https://www.asha.org/practice-portal/clinical-topics/adult-dysphagia/'],
];
export function emptyIntake(patientId='demo-jordan') { return {testOnly:true,patientId,alias:DEMO_PATIENTS.find(p=>p.id===patientId)?.name??'Jordan Ellis',birthYear:'1960',language:'English',caregiver:'Demo caregiver',insurance:'Medicare FFS — unverified',officeState:'',clinician:'',chiefConcern:'',history:'',medications:'',allergies:'',vitals:'',labs:'',diagnosis:'',icd:'',goals:'',exam:Object.fromEntries(EXAM_DOMAINS.map(k=>[k,'Not assessed'])),sara:'',tug:'',eat10:'',transcript:'',transcriptReviewed:false,consent:false,caregiverVerified:false,tasks:/** @type {string[]} */([]),frequency:'Once daily',startDate:new Date().toISOString().slice(0,10),followupDate:'',instructions:'Remain seated with caregiver support. Stop for discomfort, dizziness or new symptoms. No food, liquid or swallowing challenges.',clinicalPlan:'',swallowConcern:'Not assessed',referral:'',note:'',planHistory:/** @type {{digest:string,at:string,snapshot:string}[]} */([]),approved:/** @type {{digest:string,at:string,reviewer:string,authenticatedOwner:string,scope:string}|null} */(null),sessions:/** @type {ReturnType<typeof sessionForStorage>[]} */([]),handoff:/** @type {{id:string,at:string,by:string,status:string,claimEnabled:boolean,missing:string[]}|null} */(null)}; }
/** Validate an untrusted draft. No transcript-derived diagnosis or treatment. */
export function validateIntake(value) {
 if(!value || value.testOnly!==true || !isTestPatient(value.patientId)) throw new Error('Only the named fictional demonstration records are supported. Do not enter real patient data.');
 const out=emptyIntake(value.patientId);
 for(const key of ['alias','birthYear','language','caregiver','insurance','officeState','clinician','chiefConcern','history','medications','allergies','vitals','labs','diagnosis','icd','goals','sara','tug','eat10','transcript','frequency','startDate','followupDate','instructions','clinicalPlan','swallowConcern','referral','note']) {
  if(typeof value[key]!=='string'||value[key].length>(['transcript','note'].includes(key)?20000:4000)) throw new Error('Invalid field: '+key);
  out[key]=value[key].trim();
 }
 if(!out.alias || !/^\d{4}$/.test(out.birthYear)||Number(out.birthYear)<1880||Number(out.birthYear)>new Date().getFullYear()) throw new Error('Use a fictional name and valid birth year.');
 for(const [key,max] of [['sara',40],['tug',3600],['eat10',40]]) if(out[key]!==''&&(!Number.isFinite(Number(out[key]))||Number(out[key])<0||Number(out[key])>max)) throw new Error('Invalid '+key+' value. Leave unmeasured scores blank.');
 if(!value.exam||typeof value.exam!=='object') throw new Error('Examination fields required.');
 out.exam=Object.fromEntries(EXAM_DOMAINS.map(k=>{if(typeof value.exam[k]!=='string'||value.exam[k].length>2000)throw new Error('Invalid examination finding.');return[k,value.exam[k]];}));
 if(!Array.isArray(value.tasks)||value.tasks.some(k=>!PLAN_OPTIONS.some(t=>t.id===k))) throw new Error('Unsupported monitoring task.');
 out.tasks=[...new Set(value.tasks)];
 for(const key of ['consent','caregiverVerified','transcriptReviewed']) out[key]=value[key]===true;
 return out;
}
export function approvalIssues(p) {
 const errors=[];
 for(const [key,label] of [['clinician','Reviewing clinician'],['chiefConcern','Reason for evaluation'],['diagnosis','Clinician diagnosis'],['icd','Clinician-selected ICD-10'],['goals','Functional goals'],['clinicalPlan','Clinician treatment / referral plan'],['note','Reviewed medical note'],['followupDate','Follow-up date']]) if(!p[key]?.trim())errors.push(label);
 if(!p.consent)errors.push('Test participant consent');
 if(!p.caregiverVerified)errors.push('Caregiver / supervision confirmation');
 if(!p.transcriptReviewed)errors.push('Transcript / typed history review');
 if(!p.tasks.length)errors.push('At least one monitoring task');
 if(![p.startDate,p.followupDate].every(d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d)||p.followupDate<p.startDate)errors.push('Valid plan dates in order');
 if(p.swallowConcern==='Concern reported'&&!p.referral.trim())errors.push('Swallowing concern disposition / SLP referral');
 return errors;
}
export function intakeNote(p) {return `TEST RECORD — ${p.alias} / ${p.patientId}\n\nReason: ${p.chiefConcern||'Not documented'}\nHistory: ${p.history||'Not documented'}\nMedication review: ${p.medications||'Not documented'}\nAllergies: ${p.allergies||'Not documented'}\nVitals: ${p.vitals||'Not measured'}\nLabs / reversible causes: ${p.labs||'Not documented'}\n\nEXAMINATION (clinician entries; not AI findings)\n${EXAM_DOMAINS.map(k=>k+': '+p.exam[k]).join('\n')}\n\nBASELINE\nSARA: ${p.sara||'Not measured'}; TUG: ${p.tug?p.tug+' sec':'Not measured'}; EAT-10: ${p.eat10||'Not measured'}\nDiagnosis / ICD-10: ${p.diagnosis||'Pending'} / ${p.icd||'Pending'}\nGoals: ${p.goals||'Pending'}\n\nPLAN FOR CLINICIAN REVIEW\n${p.clinicalPlan||'Not selected'}\nAssigned tasks: ${p.tasks.map(id=>PLAN_OPTIONS.find(t=>t.id===id)?.label).join('; ')||'None'}\nFrequency: ${p.frequency}; from ${p.startDate}; reassess ${p.followupDate||'Not scheduled'}\nSafety: ${p.instructions}\nSwallowing status: ${p.swallowConcern}. Referral/disposition: ${p.referral||'Not documented'}. Camera does not establish swallowing safety.\n\nReviewed history/transcript is attached separately. No medication recommendation or automated clinical interpretation was generated.`;}
export function suggestedCare(p) {return [
 'Consider PT/OT evaluation for coordination, supported transfers, home safety and functional goals; clinician chooses tasks and precautions.',
 ...(p.swallowConcern==='Concern reported'?['Review swallowing concerns and consider SLP assessment. No food, liquid or swallowing exercise is assigned by this app.']:['Ask about speech and swallowing concerns; refer for specialist assessment when indicated.']),
 'Review etiology, medications, reversible contributors and testing as clinically indicated. No NAD/peptide recommendation is generated.',
 ];}
export function exampleIntake(patientId='demo-jordan'){const p=emptyIntake(patientId);Object.assign(p,{clinician:'Demo clinician',chiefConcern:'Fictional coordination and mobility follow-up',history:'Synthetic ataxia case; caregiver assists with daily tasks. No acute change in this example.',medications:'Fictional medication reconciliation reviewed; no changes recommended by the app.',allergies:'Not documented in fixture; verify with clinician.',diagnosis:'Ataxia, unspecified — fictional example',icd:'R27.0',goals:'Document supported seated task tolerance and caregiver-reported daily function.',clinicalPlan:'Fictional plan: clinician-directed PT assessment and supported seated observation. Review symptoms before progression. This is a test workflow, not a treatment prescription.',tasks:['body','face','neck'],sara:'18',tug:'22',swallowConcern:'No concern reported',followupDate:new Date(Date.now()+7*86400000).toISOString().slice(0,10),transcript:'Synthetic typed encounter: clinician and caregiver discuss seated monitoring and follow-up. No actual encounter was transcribed.'});const scenario=DEMO_PATIENTS.find(d=>d.id===patientId);if(scenario)p.history+=` Demonstration storyline: ${scenario.scenario.toLowerCase()}. This is fictional context, not a measured outcome.`;p.note=intakeNote(p);return p;}
export function sessionForStorage(value,approved) {
 if(!approved || value?.planVersion!==approved.digest) throw new Error('The approved plan changed. Reload before submitting the assessment.');
 if(typeof value.id!=='string'||value.id.length>100||!value.id||!['Patient','Caregiver'].includes(value.actor))throw new Error('Invalid session identity.');
 if(typeof value.symptom!=='string'||value.symptom.length>200)throw new Error('Invalid symptom report.');
 /** @type {Record<string,string>} */
 const daily={};for(const key of ['coordination','falls','speech','fatigue','function','medication']) if(value.dailyReport?.[key]) {if(!['Not reported','No new concern','New or worse concern','Unsure / need help'].includes(value.dailyReport[key]))throw new Error('Invalid daily response.');daily[key]=value.dailyReport[key];}
 const concern=checkInNeedsReview(daily,value.symptom,value.stopped===true);
 return {id:value.id,planVersion:approved.digest,actor:value.actor,symptom:value.symptom,dailyReport:daily,stopped:value.stopped===true,status:concern?'Needs review':'Awaiting clinician review',durationSeconds:Number.isFinite(value.durationSeconds)&&value.durationSeconds>=0?value.durationSeconds:null,source:'Self-test camera / participant report; not validated clinical scores',cameraSummary:typeof value.cameraSummary==='string'?value.cameraSummary.slice(0,6000):'No camera evidence',receivedAt:new Date().toISOString()};
}
