# Seated MSK engineering test — September 12, 2026

Use synthetic patient identity. This is an optional camera geometry test, not an assessment, prescription, diagnosis or validated range-of-motion system. No standing, walking, resistance or forced range is requested. A clinician must separately approve any prescribed movement.

1. Open Patient demo and load the synthetic test plan.
2. Choose patient/caregiver, answer the symptom question, and continue through the seated setup instructions. A worse-symptom answer stops this path.
3. Run **Check this device (camera stays off)**. Continue using buttons if the engine check fails.
4. Keep the device fixed in landscape, with shoulders, elbows, wrists and hips in view. Disable camera filters, automatic framing and digital zoom. Enable the camera.
5. For another camera, turn devices off, select it in the camera list and enable again. Do this before the observation. Browser labels may appear only after permission is granted.
6. Select **Face / MSK tracking**, then **Start seated MSK tracking**. The display draws a connected upper-body skeleton and two image-plane elbow-angle traces. Side labels are model labels. A straight projected arm reads 180 degrees; values are not anatomical flexion or clinical ROM.
7. Observe framing without performing any new prescribed task. If a clinician has already approved a comfortable seated arm movement for this test, follow that instruction only. Stop for discomfort. If landmarks become cropped or unreliable, values should read unavailable and graph segments should break.
8. Stop the observation or let its 30-second limit finish. **Turn both off** closes the camera and microphone; stopping the tracker alone leaves the preview on. Finish the check-in, open Clinic demo, inspect the same traces and export the case JSON before refreshing.

What to record: camera model/label, browser/OS, actual resolution, readiness result, framing success, unavailable frames, tracking responsiveness, stop behavior, caregiver help and export contents. These results measure engineering behavior only. Do not interpret angle differences as treatment improvement.

Implemented: aspect-corrected 2D elbow geometry, required finite confidence of at least 0.7 for each angle's joints, crop/short-segment rejection, time-axis graph with missing/gap handling, versioned sample export, camera selector after initial permission and existing bounded worker lifecycle.

Pending: physical-phone/camera validation, automatic repetition counting, anatomical ROM, prescribed exercise library, baseline clinical comparison, validated gait/shoulder/knee endpoints, real patient records, durable cross-device delivery and live medical integrations. The current check-in still exists only in the open page.

## September 12 patient camera flow update
- Questionnaire and readiness lead to a separate wide camera screen; mobile stacks camera before guidance.
- Open camera, start seated MSK tracking, finish and view results. Setup/benchmark and optional microphone are in a disclosure.
- Face/body retries preserve separate attempts by start timestamp. Visible landmarks can provide framing feedback while failed-quality frames still produce no measurements.
- Preview and SVG use identical contained geometry; no mirrored transform. Experimental projected angles remain unvalidated.
- Finish snapshots attempts into the same-page clinic queue. Reviewer may record a future check-in time; it appears in the patient completion view and export. This is a demo schedule, not a prescription or reminder transmission.
- Real camera acquisition still requires seated participant acceptance testing. No new clinical exercise program, real cross-device persistence or automated reminders are claimed.

## Hands-free and pathway examples — September 12
- Opt-in English on-device Web Speech commands with a fixed allowlist; no cloud recognition fallback or transcript storage. A person must enable permission and, if supported, install the browser language pack. Browser support varies.
- Prefix ordinary commands with Wellness. Exact stop/help/mute phrases bypass the prefix. Only visible enabled controls may execute; symptom answers and readiness remain explicit actions. No prescribing, review approval or messages by voice.
- Voice ends on completion, hiding or leaving patient view. Recognition is not an emergency service or reliable substitute for a caregiver stop control.
- Synthetic coordination, gait/mobility and caregiver follow-up examples are separately labelled, never inserted into the live camera record. Gait and prescribed exercise execution remain unavailable pending therapist protocols and validation.
- Sources: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally and https://www.ninds.nih.gov/health-information/disorders/spinocerebellar-ataxias (checked September 12, 2026).
