# American Wellness • 23 December 2026

**Decision.** Demonstrate the prototype with fictional cases. Defer use in patient care. The desktop rehearsal used a local production build and four synthetic identities behind loopback-only dispatchers. No production identity, camera, microphone, claims system or outside recipients were used.

## Rehearsal evidence

| Area | Observed result | Boundary |
| --- | --- | --- |
| Doctor | Loaded the signed-off demo plan. A new concern prompted a refresh of the selected record. Acknowledgment preserved the pause. Hold, reassessment and continue were recorded separately. | The visible doctor workspace checks the selected patient every 15 seconds and asks the reviewer to reload. No background paging or delivery receipt. |
| Caregiver | Spanish question two marked worse and later unsure. Both overrode a general answer of “igual”. The last receipt confirmed saving in Spanish. | Typed commands exercised the shared parser. No spoken-language accuracy measurement. The camera lesson and portions of the interface remain in English. |
| Patient | A hold disabled start after refresh. After review, seated readiness gated the camera page. Finishing without a camera reported zero usable frames. An English uncertainty report paused practice. An ambiguous command was rejected. | Acknowledgment alone did not resume the plan. This does not remotely interrupt an already running camera session. |
| Scribe | The default transcript destination originally stranded typed text. After correction, pending text blocked saving, adding required passage review, and note assembly required full transcript review. “No falls reported” and “seven days” survived with the typed source label. | Rehearsed on an unsaved draft. English microphone recognition needs a separate recording-free rehearsal. Recheck and update the note after every change. |
| Room | Room 101 displayed an advancing synthetic clock. Switching to 102 cleared the display. Missing gateway returned an unavailable message. Unassigned room access returned HTTP 403. | The local pattern exercises display controls only. A real gateway needs an empty-room test, verified capture time and loss-of-feed exercise. |
| Tenovi | Simulated cuff 123/76 mmHg, pulse 72 bpm, scale 156.4 lb. Reload retained three separate events. Replay left the revision unchanged. The home record omitted the batch. | Server-generated preview only. No hardware or incoming webhook. Zero verified device days. |
| Review integrity | Repeating a prior decision during rehearsal produced an additional history row. After the fix, identical replay left revision 27 and the single decision on the selected report unchanged. The UI disables the existing decision. Final release verified at revision 30 with no open concerns for Morgan. | The earlier duplicate remains in historical fictional data. Patient acknowledgment and caregiver device writes each returned HTTP 403. |

## Movement evidence and study plan

In the doctor workspace open **Movement quality · practice lab**. Three synthetic 29-second traces shared the live projection summarizer. Still input produced 0 patterns, moving input produced 3 per side and interrupted input produced 0 with 3 tracking breaks. With a fictional reference of 90° and a projection of 87°, the comparison showed 3° mean absolute error. Adding a missed frame left one pair, one missing and 3° error. This arithmetic example says nothing about actual camera error.

Version 1 requires both arms in view. A median of three projected values establishes a starting angle with at most 6° spread. A decrease of at least 12° and return within 6° must each persist for 250 ms. Missing points, nonincreasing time and gaps over 500 ms break continuity. The parameters are provisional. Camera motion, occlusion, asymmetric movement and model jitter can fool this check. It does not establish liveness, exercise adherence, cue alignment, a verified repetition count, a diagnosis or treatment effect.

1. Nominate a PT or neurologist and an independent measurement reviewer. Agree on the task, stop rules, same-side angle definition, reference method, timing tolerance and acceptable errors before collecting data.
2. Rehearse with authorized actors, fictional histories and approved equipment first. Include a static target, movement, a moving camera, low light, occlusion, a second person and tracking loss across Android, iPhone, desktop and Mac. Record model version, device, assistance and setup for each attempt.
3. Count all attempts, including setup failures. Compare paired frames only for angle error. Report missingness separately, both signed and absolute error, false patterns on static input and differences between reviewers. Split by participant and device. Keep tuning cases separate from final evaluation.
4. Compare clinician decisions in matched fictional cases with and without evidence detail. Record time, missed concerns and misinterpretation of missing data. Set the study size with a statistician. Obtain applicable institutional, consent, privacy and regulatory approvals before involving participants.
5. For devices, obtain a test account and assigned cuff and scale. Verify authentication, patient assignment, timestamps, units, retries, deduplication, disconnects and reconciliation against source readings. Confirm a named escalation owner, response coverage and fallback contacts before testing outside notifications.

## Engineering checks

Lint, type checking, 103 existing tests, build and 40 existing workflow checks passed. The workflow suite used a fresh local database and a separate synthetic dispatcher with port remapping. Manual browser and API checks above supplement that suite. No Android target was attached. No new automated mobile tests were authored. CodeRabbit CLI was unavailable. Node reported experimental SQLite, the bundler suggested a debug label, and the build could not classify /testing statically. No production rollout or compliance determination followed.

Tenovi source contracts for later verification include the [scale](https://docs.tenovi.com/devices/tenovi-scale/) and [measurement webhook](https://docs.tenovi.com/hwi-api/webhooks/measurement-webhooks/).
