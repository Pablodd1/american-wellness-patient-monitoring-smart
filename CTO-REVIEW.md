# CTO review — September 12, 2026

## Decision

Proceed with a moderated synthetic-data demonstration and device usability testing. Do not launch real patient monitoring yet. The project has a coherent patient-to-clinic workflow and tested deterministic controls, but it has no durable clinical backend, authenticated delegation, live device ingestion or operational communications.

Readiness ratings below are engineering judgments against each stated milestone, not accuracy percentages, validated probabilities or a percentage of the entire project completed. No clinical capability merits 10/10 on current evidence.

| Area                                           | Readiness     | Evidence and limitation                                                                                                                                                |
| ---------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Moderated synthetic demo                       | 8/10          | Patient and caregiver flow, clinic review, import/export and safety holds implemented. Physical-device and assistive-technology acceptance remain.                     |
| Workflow and deterministic rules               | 8/10          | All 30 tests passed on September 12, plus lint, TypeScript and production build. Tests cover specified functions, not every browser interaction.                       |
| Patient/caregiver usability                    | 6/10          | Larger text, contrast, read-aloud, attribution and button fallback exist. No completed representative usability study.                                                 |
| Camera acquisition engineering                 | 6/10          | Local pinned hand, face and body workers; readiness screen, provenance and missingness. Camera selection, live quality calibration and sustained phone testing remain. |
| Clinical vision accuracy                       | Unestablished | No independent representative patient validation; no defensible numerical accuracy score.                                                                              |
| Two-agent clinical interpretation and RAG      | 2/10          | Scripted two-pass fixtures and retrieval policy tests exist. No connected clinical language-model service or approved knowledge-release operation.                     |
| Connected blood pressure, scale and Muse       | 2/10          | Candidate documentation and synthetic BP/weight normalization exist. No vendor connection, device enrollment or end-to-end device test.                                |
| Production patient monitoring                  | 2/10          | Architecture specified; identity, database, cross-device delivery, operational coverage and recovery remain unimplemented.                                             |
| Telemedicine, reminders, scheduling and claims | 1/10          | Requirements and some policy fixtures exist. No live delivery, call service, appointment backend or claim submission.                                                  |

## Current executable workflow

Load synthetic plan or import/approve synthetic baseline -> assign demonstration profile -> identify patient/caregiver reporter -> answer symptoms -> read seated instructions -> optional browser readiness and local camera checks -> finish or stop -> clinic queue -> scripted two-pass check -> demo note/disposition -> JSON export.

Safety answers bypass device acquisition. Poor or missing camera evidence and disagreement create a review hold. Agreement never establishes a diagnosis or clinical approval. Hand output is a descriptive acquisition feature; face/body modes check framing. The microphone shows sound level only. Camera coordinates do not establish clinical function or medication response.

Patient and clinic views share React state in ONE open page. No network delivery to another device occurs. Refresh clears the case, notes and events. JSON export preserves a demo snapshot but does not provide backup, synchronization or an importable full-case restore.

## What the office can test now — 20 to 30 minutes

Use synthetic identifiers only. Keep camera participants safely seated. The detailed moderator script is PATIENT-USABILITY-TEST.md.

1. Open Patient demo and select **Load synthetic test plan**. Complete once as patient and once as caregiver. Confirm attribution in Clinic demo.
2. Try Larger text, Higher contrast and Read this step. Complete using buttons without camera or microphone. Record confusing instructions and assistance required.
3. Answer **About the same** and finish. Select Easy / Some help / Hard. In Clinic demo verify the queue item, elapsed time and usability response.
4. Run **Run independent double-check**. Inspect the two scripted outputs and hold/review reason; neither is medical approval. Add a synthetic note and export the case JSON.
5. Start a fresh check-in and choose **Something feels worse**. Confirm device acquisition is skipped and the result is held. Repeat with **Stop · I need help**. Confirm the screen states that nobody was contacted.
6. Run **Check this device (camera stays off)**. This tests model loading and rough speed with generated blank frames, not camera or medical accuracy.
7. Optionally allow camera access. Test hand, face framing and seated body one at a time. Try moving partly out of frame. Verify rejection/missingness and visible stop controls. Turn devices off, switch views and hide the tab; confirm the browser capture indicator ends. Document physical-device results rather than assuming them from code.
8. In Clinic demo, test the synthetic connected-device normalization. Confirm BP/weight are explicitly fixtures. Test baseline import, duplicate rejection and incompatible follow-up rejection using the documented JSON contract.
9. Export before refreshing. Refresh and observe that the case resets. This deliberately demonstrates the current persistence gap.

Record device/browser, role, completion time, help needed, permission behavior, unexpected capture, hold state and export contents. Stop the test for unexpected capture continuation, loss of a safety hold or misleading claims of delivery. Do not conduct standing/walking, swallowing or medication experiments through this prototype.

## Required delivery order

### 1. Complete demo acceptance

Run the above scenarios on the office laptop and intended Android/iPhone/iPad configurations. Add repeatable browser tests for permission denial, stop during permission request, page hiding, interrupted model loading, manual completion, note attribution and exports. Separate automated browser evidence from physical-camera evidence.

### 2. Deliver one durable patient-to-clinic slice

Build patient/staff identities, scoped caregiver grants and server-enforced organization authorization. Add a transactional database, versioned care-plan assignment, idempotent check-in submission and a clinic queue on a second device. Display server acknowledgement and pending/failed delivery. Verify refresh recovery, caregiver revocation, cross-patient access denial, retries without duplication and backup restore. A demo localStorage patch cannot satisfy this milestone.

### 3. Connect one physiologic device

Choose one cuff with verified commercial API access and one authorized data path. Complete device-to-patient assignment, signed webhook/authentication, timestamps, deduplication, retries, offline delivery, missing-reading handling and clinician escalation. Add scale afterward. Muse needs its own source/export contract and intended-use decision; it is not already connected or interchangeable with protocol qEEG.

### 4. Make clinical operations real

Add consented reminders with delivery/failure/opt-out evidence, scheduling, authenticated telemedicine, communication records, staff ownership and queue aging. Define staffed response hours and emergency instructions. Text reminders and microphone activity must not imply an emergency service or completed clinical contact.

### 5. Validate one visual endpoint

The clinician/PT selects one population, task, supervision rule and reference endpoint. Freeze camera setup and algorithm. Test against specialist/reference measurements with patient-level holdout, repeatability, subgroup and failure analysis. Start prospective silent evaluation before displaying clinical results. Keep InstantHMR on the research list. Adding a second AI cannot establish correctness without an independent reference.

### 6. Add approved knowledge and billing evidence

Create reviewed, dated knowledge releases; connect independently executed first-pass AI readings only after evaluation against a fixed evidence set. Record models, prompts, sources, uncertainty and human disposition. Select API models based on actual API availability, contracts, cost and task results; earlier architecture model names are unverified placeholders.

Build effective-dated payer rules and reconstructable evidence, then compare packets with office coding review before any claim workflow. This review does not verify current billing eligibility or approve a billing release.

## Decisions required from the office

Provide one clinician-approved initial task and stop protocol; the exact de-identified baseline/follow-up example; office jurisdiction and initial payer pathway; target EHR and chosen device vendor/API agreement; caregiver authorization policy; named clinical escalation owner; and deployment/vendor accounts with appropriate contractual review. The original intervention protocol must be signed off and versioned. Software must not infer a prescription from prior chat descriptions.

## Verification performed in this review

Reviewed the active entry point, patient state/capture/stop/finish flow, scripted retrieval/review implementation and project traceability documents. Re-ran npm run check: lint, TypeScript, all 30 deterministic tests and production build passed. Real camera, mobile browser, screen-reader, vendor, cloud recovery and clinical accuracy tests were not performed in this review. The published URL has not been verified against this local revision.
