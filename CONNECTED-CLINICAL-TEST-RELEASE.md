# Connected clinical test workflow

September 19, 2026 — American Wellness Patient Monitoring Smart

## Delivered flow

Initial evaluation → test approval → patient plan → live seated observation → saved assessment summary → clinician disposition → internal billing review queue.

The site starts at the physician evaluation. Registration uses a fictional name, birth year, language, caregiver and insurance category; no real patient identifiers are requested. The evaluation includes typed or locally dictated history, medication/contraindication review, vitals/labs, neurological examination domains, clinician-entered SARA/TUG/EAT-10 baseline fields, diagnosis/ICD-10, goals, treatment/referral decisions and follow-up dates. Unmeasured fields remain missing.

The app offers source-linked discussion prompts for PT/OT, fall-safety and SLP assessment. A clinician enters treatment decisions and selects the supported monitoring tasks. It does not generate a personalized drug regimen, swallowing exercise or AI diagnosis.

The note builder assembles entered fields deterministically. Transcripts never become examination findings automatically. Dictation uses the browser's English on-device speech recognition only when available; it does not use a remote speech fallback. Typed notes work when local recognition or its language pack is unavailable. No microphone accuracy or clinical transcription validation is claimed.

## Storage and access

A D1 table stores one connected fictional case per private signed-in site account. The account ID comes from Sites dispatch, not a client-supplied patient/owner field. Loading the site under the same account on another device can load the saved test record. Saving uses optimistic revision checks to reject stale/concurrent writes. Failed assessment uploads remain available for retry in the open page.

Approved plan snapshots are retained with SHA-256 identifiers. An assessment must reference the current approved plan; stale plans and unapproved records are rejected. Editing and saving an evaluation suspends its approval until the clinician approves again. Existing assessments retain their original plan references and approval history.

The current private site login authenticates the test owner. Evaluation, patient, Mission Control and billing are workspace views under that owner—not separate clinical user accounts. There is no production clinician credential verification, caregiver delegation, patient enrollment authentication, formal electronic signature or HIPAA/BAA approval. Real patient information remains out of scope.

No raw audio/video is recorded or uploaded. With test consent and an approved plan, the app saves reviewed encounter text and a bounded derived assessment summary. Full per-frame camera evidence remains in the open browser and its existing local export. The five Mission Control scenario patients remain fictional in-page examples, separate from this connected record.

## Head / shoulder observation

Added a separately selectable task using pose-model ear and shoulder landmarks. It shows the projected head-to-shoulder axis tilt and elapsed observation time, with missing/occluded/multiple-person measurements rejected. The patient remains comfortably still; the task stops after 30 seconds. No neck stretching, food, liquids or swallowing challenge is requested.

This measures a two-dimensional visual alignment feature. It does not measure cervical anatomical range of motion, muscle activity, swallowing physiology, aspiration risk or swallowing safety. Swallowing concerns require clinician disposition and may warrant SLP assessment; the app cannot substitute for that examination.

Sources: [NINDS spinocerebellar ataxias](https://www.ninds.nih.gov/health-information/disorders/spinocerebellar-ataxias), [ASHA adult dysphagia](https://www.asha.org/practice-portal/clinical-topics/adult-dysphagia/), [MDN local speech recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally).

## Clinician and billing handoff

Saved summaries appear in the connected-record panel in Mission Control and Billing handoff. They include the plan version, source description, patient/caregiver report, duration and camera acquisition summary. A safety concern holds subsequent submissions until a clinician disposition is recorded. Reviewing an assessment is explicit; the initial default disposition is hold for reassessment.

The internal billing queue requires an approved plan and review of all saved assessments. The exported packet includes the evaluation, note, plan history, assessment summaries and billing-review status. It does not transmit a claim or message to an external department. Camera elapsed time and self-reported assessment days do not become practitioner billing minutes or qualifying device days. Device qualification, payer/MAC/modifiers, eligible management time, synchronous interaction and coding-owner review remain unresolved controls.

The prior five-patient CPT demonstration and its 2026 rule catalog remain available. The connected record's preparation percentage is a separate eight-item handoff tracker, not payment probability or a complete CPT eligibility determination.

## Test walkthrough

1. Open the private hosted site, use “Sign in with ChatGPT” if prompted, and wait for “Private test record loaded.” If it fails, do not assume any save succeeded. Site access alone and an automated publication credential do not substitute for this authenticated user session.
2. In Initial evaluation, use “Load fictional ataxia evaluation” or fill a fictional record manually.
3. Confirm test consent and caregiver/supervision. Try local dictation if supported; otherwise edit typed history. Verify the transcript/history checkbox afterward.
4. Review examination fields, diagnosis, goals and plan. Select body, face and/or head/shoulder observation. Enter a valid follow-up date.
5. Build/review the note, confirm the final approval checkbox and select “Approve & publish test plan to patient.” Wait for saved status.
6. Open the approved patient workflow. Complete the safety check and assigned seated observation, then finish the check-in. Check the private-storage status; use the retry action if needed.
7. Open Mission Control or Billing handoff. Review the connected assessment and explicitly select a disposition. The separate local Live demo review retains detailed per-frame evidence from this browser session.
8. Place the record in the internal test billing queue and export the packet. No claim is submitted.
9. Reopen under the same site account on another device or refresh, then load the saved record. Do not refresh a failed unsaved assessment before retrying/exporting it.

## Verification and outstanding work

Automated checks cover draft/approval validation, missing scores, transcript separation, invalid tasks, required swallowing disposition, plan-version matching, bounded summaries, geometric validity, account isolation, cross-origin rejection, stale revisions, approval history, persistence through reload, duplicate submissions, clinician-review prerequisites and safety holds. API integration tests execute the actual handlers against SQLite using the generated migration; the test identity provider simulates dispatcher attribution only in tests.

The local root route returned HTTP 200. A forged authenticated-user header sent to the local preview did not bypass authentication: the API returned 401. The local D1 migration applied successfully with an explicit workspace persistence path.

Browser automation failed before tab access because the browser request-header policy service was unavailable. Therefore live visual, microphone, mobile-layout and physical-camera testing were not verified by the agent. Build and automated results are reported in the final handoff; they are not clinical accuracy evidence.

Production work remains: approved clinical hosting/BAAs, separate patient/caregiver/clinician/biller authorization, persistent institutional audit/retention/backups, secure clinician signatures, device qualification and clinical validation, EHR/insurance/clearinghouse integrations, approved transcription and medical-note model evaluation, notification delivery/opt-out, locality-specific coding and real end-to-end acceptance testing. This release is a connected private test workflow, not a deployed clinical service.


## Three retained demonstration workflows

The patient selector now offers Morgan Reed (improving storyline), Avery Brooks (unchanged), and Cameron Lee (worsening). Jordan Ellis remains available to preserve the existing test record. Each named demonstration has its own server-saved registration/evaluation, approved plan history, camera-summary assessments, clinician dispositions, and internal billing-review packet under the signed-in owner.

Select a patient, load the fictional evaluation, review and confirm the test consent/supervision/history, save or approve, open the patient check-in, complete the seated session, then review its results in the provider workspace and prepare the internal billing packet. Save edits before switching; switching is blocked during an active check-in or pending upload. Fixture storyline labels are not live outcome determinations. Existing five fictional Mission Control chart scenarios remain separate and unchanged.

Existing Jordan records are read from the original table until the next save migrates that record into the new owner-and-patient table. No old data or migration was removed. Tests exercise all three complete server workflows, owner/patient isolation, wrong-plan rejection, and legacy-record preservation. Real clinical consent, diagnosis, billing qualification and claims submission remain outside this demonstration.


## Evaluation medical-scribe dictation

Doctor evaluation now includes a guided on-device English dictation panel with start/stop, elapsed listening timer, live interim words, finalized editable passage, manually chosen speaker and note-section destination. Finalized passages are appended to the encounter transcript with source/time/speaker labels. A separately reviewed passage can be appended to an allowed evaluation field. No automatic speaker identification, diagnosis, medication extraction or treatment selection occurs.

The clinician can assemble a draft note from structured evaluation fields plus the verbatim reviewed encounter transcript. Transcript review is required for this action; note review and existing plan approval remain separate. Edits invalidate approval. The transcript and note persist using the existing patient-specific test-record API. Interim words are not saved. Audio is not recorded or uploaded. No external transcription vendor is configured.

Microphone availability depends on browser support for SpeechRecognition.processLocally and an installed English language pack. Unsupported browsers fail visibly and retain typed input; cloud fallback is disabled. Microphone capture stops on workspace changes, tab hiding, saving/unmounting, and errors. Ordinary stop requests final recognition before closing. The displayed duration is listening duration, never billable practitioner time.

API behavior verified against MDN: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally and https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static . This experimental browser facility is not a validated medical transcription model. Real encounters remain gated on approved clinical access, vendor/hosting arrangements and operational validation.
