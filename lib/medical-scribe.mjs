import {intakeNote} from './clinical-intake.mjs';
export const SCRIBE_SECTIONS=[
 {key:'transcript',label:'Encounter transcript only'},
 {key:'chiefConcern',label:'Presenting concern'},
 {key:'history',label:'History and functional change'},
 {key:'medications',label:'Medication review'},
 {key:'allergies',label:'Allergies and contraindications'},
 {key:'clinicalPlan',label:'Clinician assessment and plan'},
 {key:'goals',label:'Functional goals'},
 {key:'instructions',label:'Patient instructions'},
];
export function scribeEntry(text,speaker,section,at=new Date().toISOString(),source='on-device dictation draft'){
 if(!['Clinician','Patient','Caregiver'].includes(speaker)||!SCRIBE_SECTIONS.some(s=>s.key===section))throw Error('Select a valid speaker and section.');
 const words=String(text).trim();if(!words)return '';
 return `[${at} · ${speaker} (manually selected) · ${SCRIBE_SECTIONS.find(s=>s.key===section).label} · ${source}]\n${words}`;
}
export function appendScribeSection(record,section,text){
 if(section==='transcript'||!SCRIBE_SECTIONS.some(s=>s.key===section))throw Error('Select an evaluation section.');
 const value=[record[section],text.trim()].filter(Boolean).join('\n');
 if(value.length>4000)throw Error('This section would exceed 4,000 characters. Shorten the reviewed text first.');
 return value;
}
export function scribeNote(record){
 if(!record.transcriptReviewed||!record.transcript.trim())throw Error('Review the transcript before building the scribe note.');
 const note=intakeNote(record)+'\n\nREVIEWED ENCOUNTER TRANSCRIPT — verbatim, not inferred findings\n'+record.transcript;
 if(note.length>20000)throw Error('The combined note exceeds 20,000 characters. Shorten the transcript or use the reviewed-fields note.');
 return note;
}
