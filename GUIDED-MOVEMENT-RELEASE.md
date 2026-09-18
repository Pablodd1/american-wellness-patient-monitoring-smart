# Guided movement demo — 2026-09-18

Implemented seated elbow demo cues (5-second preparation, three 4-second bend / 4-second return cycles), live projected angles beside camera, pause/resume/stop, cue progress and completion provenance. Timer advances only with usable bilateral angles and a capture timestamp within 500 ms. This engineering freshness guard is not a clinically validated threshold. Timers pause during tracking loss; wall-clock session capped at two minutes. Cues are not detected repetitions.

Removed deliberate 200 ms post-inference delay. Frames resize proportionally to maximum 640 pixels, one inference outstanding, with a bounded sample count. Existing local MediaPipe model and quality gates remain. Graph dots show individual observations even across sampling gaps; lines still exclude gaps over 500 ms. Body results include cue duration and completion in the existing same-page doctor review flow.

Validation: lint, TypeScript, 43 unit tests, production build passed. Browser synthetic patient workflow reaches the updated camera instructions. Physical camera requested permission; no live motion accuracy or speed claim was verified. Further patient-device camera testing is required. Records remain in page memory; cross-device clinical delivery and persistence are not implemented.

Try: Patient / caregiver → Load synthetic test plan → check-in → camera practice → Open camera → Start seated MSK tracking. Remain seated, keep shoulders through hips and both wrists visible, follow comfortable cues. Confirm dots/angles change, pause freezes cue time, loss of framing pauses cues, stop ends processing, and Finish carries observations to the same-page doctor workspace. No gait, SARA or treatment-effect inference is provided by this demo.
