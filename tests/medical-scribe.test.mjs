import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyIntake} from '../lib/clinical-intake.mjs';
import {scribeEntry,appendScribeSection,scribeNote} from '../lib/medical-scribe.mjs';
test('scribe preserves dictated negations and manual speaker provenance without extracting diagnoses',()=>{
 const entry=scribeEntry('No new falls. Medication dose uncertain.','Caregiver','history','2026-09-19T12:00:00Z');
 assert.ok(entry.includes('Caregiver (manually selected)'));assert.ok(entry.endsWith('No new falls. Medication dose uncertain.'));
 const record=emptyIntake();record.transcript=entry;
 assert.throws(()=>scribeNote(record),/Review/);record.transcriptReviewed=true;
 const note=scribeNote(record);assert.ok(note.includes(entry));assert.ok(note.includes('Diagnosis / ICD-10: Pending / Pending'));assert.equal(record.diagnosis,'');
});
test('reviewed scribe passage appends only to allowlisted fields and enforces storage bounds',()=>{
 const record=emptyIntake();record.history='Existing history';
 assert.equal(appendScribeSection(record,'history','No new concern.'),'Existing history\nNo new concern.');
 assert.throws(()=>appendScribeSection(record,'icd','R27.0'),/Select/);
 assert.throws(()=>appendScribeSection(record,'history','x'.repeat(4001)),/4,000/);
 assert.throws(()=>scribeEntry('hello','AI doctor','history'),/speaker/);
 record.transcriptReviewed=true;record.transcript='x'.repeat(20000);assert.throws(()=>scribeNote(record),/20,000/);
});
