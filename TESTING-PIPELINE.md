# American Wellness testing pipeline

## Available now

- Hosted app: https://remote-wellness-monitoring.jasssss.chatgpt.site/
- Manual device checklist: https://remote-wellness-monitoring.jasssss.chatgpt.site/testing
- Sign in using the authorized account. The Site remains private; a link does not grant a new person access. Do not share account credentials with testers.
- The hosted deployment does not require the development computer to remain online.
- Use synthetic patient records only. Camera use remains an optional local observation; this is not a clinical pilot.

## Repeatable software checks

`.github/workflows/quality.yml` runs on main pushes and pull requests: clean dependency installation, lint, TypeScript, regression tests and production build. It has read-only repository permissions and does not deploy or receive clinical data. The first hosted workflow execution must be checked separately; local passing checks do not establish a passing GitHub run.

## Physical device matrix

Complete the downloadable checklist separately on an iPhone/Safari, Android/Chrome, Windows laptop/Chrome or Edge, and Mac/Safari or Chrome available to the team. Record exact device/browser versions. These are test targets, not certified supported configurations.

Check sign-in, patient/caregiver attribution, readiness gate, camera guidance, rejected/stale tracking, media stop, same-tab doctor evidence, enlarged text and optional voice support. Mark Pass, Fail, Blocked or Not tested honestly. Download results before refreshing. No automatic collection or background upload is implemented.

## Next: secure cross-device integration

Not yet implemented: persistent clinical backend, separate patient/caregiver/staff authorization and device-to-device record delivery. The current role controls are demo views, not security roles. Do not store actual health records in demo storage.

Acceptance sequence after the approved backend is built:

1. Patient on device A submits an authorized synthetic session with an idempotency key.
2. Server authenticates, validates and saves; client shows acknowledgement only after success.
3. Assigned clinician on device B sees the same record and source/version metadata.
4. Refresh both devices; the record remains. Retrying the same request creates no duplicate.
5. Another patient or unauthorized caregiver cannot read or change the record.
6. Revoked access stops working; review actions appear in the audit history.
7. Network failure remains visible; safe retry recovers without false success.
8. Restore from backup is demonstrated in an isolated environment.

## Subsequent validation gates

Clinical measurement: clinician-approved task, reference standard, representative participants/devices, predefined error/failure tolerances and held-out evaluation.

Transcription/notes: appropriately authorized audio and clinician reference notes; evaluate medication/dose/negation/laterality errors, speaker attribution, unsupported findings, omission rates, review burden and cost per accepted note. Proposed external models are not connected yet.

Communications/devices: test accounts, actual delivery receipts, consent/opt-out, failures/retries, staffed escalation, connected device attribution and duplicate prevention.

Clinical deployment: privacy/security, clinical and coding owners approve applicable evidence. Unit tests and a successful build do not establish HIPAA compliance, billing eligibility or medical accuracy.
