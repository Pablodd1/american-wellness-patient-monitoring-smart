# KENT rehearsal · American Wellness

**Decision — proceed with a supervised, fictional desktop demonstration.** Defer hosted multi-account, real room, patient and clinical accuracy claims. The private URL reached sign-in. The rehearsal used the production build on loopback with local storage and four separate browser contexts using simulated identities. No private-site permissions changed.

## What to show in five minutes

1. **Doctor.** Open fictional Morgan Reed in Initial evaluation. With test consent, select the clinician speaker. Dictate “This is a test. The patient reports no new falls. Follow up in two weeks.” Stop, check the negation and timing, review the transcript, build the note, inspect the plan and approve. Keep the typed history available if local English recognition is unavailable.
2. **Patient.** Open the assigned check-in, read the plan, report no change and confirm the fictional seated setup. Use the demo feed for the arm task. Show the projected angles and the pause when framing is poor. Finish and wait for a storage receipt. A timer measures cue time. It cannot confirm movement or count repetitions.
3. **Caregiver.** Open the same assigned record and select “Something feels worse.” Confirm practice is skipped. Finish and flag for review. The user must contact the clinic directly. No alert is sent.
4. **Admin.** Refresh Room overview. Show Morgan’s review hold and simulated device labels. Demonstrate local preview using an approved test feed only. Changing rooms should stop the preview. Omit remote snapshots until a gateway is verified.
5. **Doctor.** Reload Mission Control. Check who reported each entry, the plan version, accepted frames and camera source. Record an explicit fictional review. Refresh the patient plan to show the resulting state. Keep billing and treatment claims out of this demonstration.

## Evidence from the desktop rehearsal

| Area | Observed result | Limit |
| --- | --- | --- |
| Physician and scribe | Typed encounter and synthetic English speech reached the reviewed note. Recognition retained “no new falls” and rendered the interval as “two weeks” or “2 weeks”. Approval saved at revision 10. Save, review and approval were blocked during capture. | Browser microphone reached listening and returned no speech in a silent check. Synthetic audio was routed directly to the browser recognizer. Room acoustics, multiple speakers and clinical transcription accuracy remain untested. |
| Physical webcam | Windows captured three frames to a null sink. The app reported 1280 × 720 at 30 fps and stopped on request. Insufficient framing withheld angles and paused cues. | Reported video settings differ from inference throughput. No patient footage was saved. |
| Body and face | Public static inputs yielded 289/289 body and 136/136 face samples in the saved summary. A static pose advanced all 29 seconds of cues. Moving video produced changing elbow values and gaps, including an observation of 122 accepted samples out of 206. | These are frame acceptance counts, never accuracy scores. The moving sample was a video fixture. A live person performing the prescribed movement was not evaluated. |
| Head and shoulders | The corrected record at revision 12 showed 88/88 accepted frames from a static pose, projected tilt and the ear/shoulder algorithm. | Previous test records retain old labels. Show a fresh record. No swallowing, strength or cervical function assessment. |
| Caregiver and clinician | Worsening report saved at revision 13. Reapproval at 14 kept the hold. Explicit clinician disposition at 15 restored patient access and admin showed three other pending reviews. | A hold is visible in the app. External delivery and emergency dispatch were outside this run. |
| Recovery | A simulated storage failure left the summary open. Retry saved at revision 11. A same-plan conflict allowed retry. A different approved plan blocked stale submission and offered download. An old home screen rechecked the plan before start. | No continuous mid-task monitoring for plan revocation. Keep the tab open until receipt or export. |
| Admin and access | A simulated 576 × 576 local feed disconnected on room change. Test case API returned 401 without identity and 403 for both home roles requesting another case and for an admin write. Doctor preview prevented patient submission. | Identity headers came from a local fixture. There is no hosted login evidence. An unconfigured authorized camera returned 503. A bodyless room request hit a local proxy error once. Rechecks with an explicit empty body and JSON returned 403 for the unassigned room. Repeat on the target gateway. |

## Before a client or patient session

- **Site owner** — arrange a private staging build with the test roster, four authorized accounts, caregiver authorization and expiration. Confirm sign-in and sign-out on independent devices. Never expose the loopback identity fixture.
- **Clinic IT** — provision a permitted empty-room HTTPS snapshot gateway, time-limited room access and a test device. Confirm the assigned feed, denied room, revocation, stale-feed handling and disconnect. Configure credentials through private settings only.
- **Presenter** — rehearse with an authorized volunteer, fictional script, designated microphone, meeting camera and actual demo phone. Repeat with poor framing, interruptions and camera permission denied. Android hardware was unavailable in this run. Keep the typed fallback and prerecorded test input ready.
- **Clinical and operations leads** — validate measurement repeatability against an independent reference, review safety and escalation, verify staff coverage, data handling and access logging, and separately approve any patient-facing use. No outcome, reimbursement or compliance certification follows from these checks.

## Engineering record

The final build passed lint, type checking and all 103 existing tests. Build output included experimental SQLite notices, a bundler naming diagnostic and unresolved static route classification for /testing. CodeRabbit CLI review was unavailable. No real room feed, Bluetooth monitor, cuff, scale, outbound message or live account was verified. The branch was tested locally. Production was unchanged.

Public test inputs included [MediaPipe pose](https://storage.googleapis.com/mediapipe-assets/pose.jpg), [MediaPipe portrait](https://storage.googleapis.com/mediapipe-assets/portrait.jpg) and [TensorFlow.js pose video](https://github.com/tensorflow/tfjs-models/blob/master/pose-detection/test_data/pose_1.mp4). The demo fixtures, simulated identities and recorded state are excluded from the commit.
