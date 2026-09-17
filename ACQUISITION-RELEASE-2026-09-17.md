# Acquisition feedback release — September 17, 2026

## Scope completed

Improved the existing face/seated-body acquisition workflow without changing the pinned vision models or adding InstantHMR. This is a demo engineering release, not clinical validation or production monitoring readiness.

### Patient and caregiver

- Guidance distinguishes absent face/body, cropping, insufficient image scale, multiple people and missing required upper-body visibility.
- Instructions ask the caregiver to adjust the camera while the participant remains seated; no unsafe movement is suggested to follow landmarks.
- Rejected geometry hides the overlay. Current projected angles remain unavailable when quality fails.
- A fresh-result watchdog hides current landmarks and angles after 1,500 ms without a returned result. It does not replace the existing worker timeout or stop controls.
- Analysis sample rate and accepted/attempted frame counts are visible, separately from the camera's capture setting.
- Below 2 analysis samples/second, the UI displays a slow-update limitation. Neither this threshold nor the freshness timeout is a clinical acceptance criterion. A faster rate does not imply medical accuracy.
- Another camera observation is explicitly a setup retry, not an instruction to repeat prescribed exercise.
- No repetition count, camera-motion detector, pain diagnosis or clinical score was added. These remain outside validated functionality.

### Doctor evidence

- Explicit acquisition-only disposition and excluded-frame totals.
- Existing per-reason exclusion counts, sample timing, gaps and inference timing retained.
- Stale-display interruption count, feedback version and freshness limit stored with each new face/body evidence record and included by the existing case export.
- Comparison eligibility explicitly remains unestablished until task, setup, assistance, calibration and algorithm are matched.
- Landmark positions are labeled model estimates, not independently verified anatomical positions. The application does not fill missing joints; the underlying model still estimates positions.

### Corrected defect

Body geometry previously accepted a required joint when its visibility value was absent/nonfinite. The overlay already required a valid visibility value. The quality gate now also requires finite visibility at or above its existing 0.5 threshold for shoulders, elbows, wrists and hips. Quality algorithm version advanced to visual-framing-quality-v2. The geometric threshold is experimental, not a calibrated clinical confidence score.

## Validation completed

- Lint passed.
- TypeScript check passed.
- 41/41 tests passed, including four new cases: stale-result precedence, cropped/multiple-person rejection, slow-rate messaging, and missing required-joint visibility.
- Production build passed. Vinext reports that it cannot statically classify the route; this is a framework notice, not a failed build.
- Local HTTP request returned 200.
- Browser smoke: synthetic plan → symptom question → disabled readiness gate → confirmed readiness → dedicated camera page. Verified new guidance and retry limits, and tracking buttons disabled while camera is off.

No camera/microphone permission was requested during this release test, and no new physical-camera run was performed. Timer-to-overlay behavior is implemented but still requires live interruption testing. No representative phone/browser cohort, clinical accuracy study, InstantHMR comparison, or fresh voice-recognition test was completed. Earlier live results must not be presented as validation of this release.

## Test this release

1. Open Patient / caregiver, load the synthetic test plan, and complete the symptom/readiness steps.
2. While safely seated, open the camera and choose face framing or seated MSK tracking. Have a caregiver adjust the stand if needed.
3. Verify appropriate setup guidance when the required area is cropped or another face/body is detected. Do not interpret detection failure as impairment.
4. Confirm current estimates disappear when a frame is rejected; confirm the fresh-result watchdog during a controlled stalled-inference test. Camera hardware failure may instead trigger existing stop/timeout behavior.
5. Finish, open Doctor workspace, select the check-in, and inspect accepted/excluded samples, reasons, provenance and interruptions.
6. Export the demo case if needed. It contains derived observations, not recorded video. Refresh still clears the in-page case; it is not delivered to another clinician device.

## Outstanding release boundaries

Secure durable records, separate verified patient/caregiver/staff access, second-device delivery, production reminders/telemedicine and actual physiological-device ingestion remain pending. Acquisition feedback does not establish HIPAA compliance, billing eligibility or treatment effectiveness. Existing hand-only tracking remains a separate workflow; the new watchdog and guidance apply to face/seated-body observations.

Before clinical promotion, select one clinician-approved endpoint and prespecify error/failure acceptance, reference method, representative patients/devices, independent evaluation and response procedures. An isolated InstantHMR study remains optional research and was not installed or run here.
