# MVP demonstration — September 11, 2026

## Scope

Vision update: the coordination profile now includes optional local hand tracking and descriptive acquisition analytics. See [VISION-MVP.md](VISION-MVP.md) for the current camera workflow. The clinic's no-camera engine check verifies loading using a blank frame. Optional live hand measurements are distinguished from the synthetic patient record; the broader clinical AI pipeline remains disconnected.

Three surfaces share a single synthetic case: explanatory website, patient/caregiver check-in and clinic administration/review. This is a demonstration MVP, not the production patient-data environment described in ARCHITECTURE.md. State stays in the open page; refresh clears it. Exports allow the presenter to retain demonstration evidence. No authentication or cross-device synchronization is implemented.

## Presenter walkthrough

1. Open About the service, explain the journey, and select Start the clinic demo.
2. Confirm the three demonstration enrollment checks: patient consent, caregiver authority and setup training.
3. Preview sample baseline. Inspect patient ID, date, protocol, method, units and quality. Accept it with a demo reviewer name.
4. Assign the plan. The patient demo now shows the assigned condition; the patient cannot change it.
5. In Patient demo, choose patient or caregiver. Try larger text, contrast and read-aloud. Complete a same/better check-in; device preview is optional.
6. Return to Clinic demo. Inspect the new queue item and its device status, enter a review note and record the disposition.
7. Preview and accept the synthetic follow-up. Its 10% numeric difference is deliberately generated sample data, not a measured improvement or treatment effect.
8. Export comparison evidence and the case report. Both are JSON files; no EHR delivery occurs.
9. Start another patient check-in and report Something feels worse. The device step is skipped and a review flag is created. Review does not release the patient safety hold. Refresh starts a fresh demo.

## Import contract

Use Download sample baseline for the version 1 JSON contract. Maximum file size: 100 KB; 1–30 measurements. Required fields include synthetic=true, patientId=demo-jordan, unique evaluationId, evaluatedAt with timezone, source, profile, protocolVersion, setup and measurements. Units supported: seconds, repetitions, degrees, score. A measurement also needs name, finite nonnegative numeric value, method and quality (accepted or low-quality).

Imports are parsed locally, whitelisted and previewed before acceptance. Patient mismatch, duplicate IDs, invalid timestamps, invalid fields and unsupported units are rejected. Low-quality data cannot be approved. One approved baseline is immutable within the demonstration. Follow-up comparison requires matching patient, profile, protocol, setup, measurement name, unit and method; incompatible or low-quality comparisons do not produce a delta. A generic score has no clinical interpretation without an instrument-specific definition.

Original baseline source text, reviewer and approval timestamp are retained in its evidence export. Follow-up/comparison exports and case exports are separate artifacts. The case report includes baseline, assigned-plan reference, check-ins, review notes and event history. It is not importable as an evaluation file. PDF/OCR and FHIR are not implemented.

## Verification and remaining delivery work

`npm run check` runs application lint, TypeScript, import/comparison policy tests, existing demo-engine tests and build. Browser/mobile assistive-technology testing and real media permission/error testing remain required; compilation does not verify these behaviors.

Production work requires authenticated patient/staff identities and caregiver grants, server-enforced authorization, durable transactional event storage, approved protocols/instruments, vendor integration and operational clinical coverage. Live vision/audio inference, medication workflows, reminders, telemedicine and billing remain separate scoped modules.

## Inputs requested from the office

- An anonymized initial evaluation and follow-up report with instrument names, units, dates and source format.
- Priority conditions, functional limitations, age groups, preferred languages and expected caregiver involvement.
- Clinician-approved task definitions, contraindications, stop rules and escalation ownership.
- Desired EHR/device integration and export targets.

Do not use identifiable patient records in this demonstration.
