# Cognitive assessment section — CNS Vital Signs review

Reviewed September 29, 2026. A separate planning-only clinician section is implemented: catalog selection, preparation checklist and fictional draft export. No licensed tests, scoring, norms, API connection or report import are installed. No patient data was transmitted. The section is prepared for publication in the existing doctor workspace.

## Publicly described inventory

The official FAQ lists seven core tests: Verbal Memory, Visual Memory, Finger Tapping, Symbol Digit Coding, Stroop, Shifting Attention, and Continuous Performance. Three additional specialist tests are Perception of Emotions, Non-Verbal Reasoning, and Four-Part Continuous Performance. These are names, not reproductions of test items. The vendor also describes more than 50 rating instruments; obtain the current account-specific catalog and instrument permissions rather than assuming all can be copied.

Source: https://www.cnsvs.com/FAQs.html

## Recommended product workflow

Physician decides indication and suitability -> clinician selects a licensed assessment -> patient receives vendor-issued testing instructions/code -> testing occurs on the authorized vendor platform -> original report is linked to the correct patient -> clinician verifies validity and context -> reviewed findings appear in longitudinal care planning.

The vendor documents a remote-code workflow using desktop/laptop computers with working keyboards. Keep appointment coordination and results viewing mobile-friendly; do not substitute a phone/touchscreen/voice response for the specified test input. No public automated integration was verified in this review.

Sources:
- https://www.cnsvs.com/RemoteTest.html
- https://www.cnsvs.com/WhitePapers/CNSVS-WebQuickStartSetupGuide.pdf
- https://www.cnsvs.com/Products.html

## Proposed separate clinician section

Title: Cognitive assessments.
States: Not ordered; preparation needed; externally administered; report awaiting review; reviewed; repeat deferred.
Display the clinician-selected battery, order date, indication, last assessment, next clinician-approved date, testing conditions and report source. Do not show a completion status without confirmation.

Initial integration should support a vendor-issued code workflow and controlled report import only after licensing, privacy and storage requirements are resolved. Do not invent an API, expose access codes in analytics/URLs, or automatically send patient details to an external link.

## Important gaps for American Wellness

- Separate cognitive testing from daily movement practice. Clinician determines retest timing and accounts for practice effects.
- Document input device, language, vision/hearing limitations, hand/motor limitations, fatigue, medications, interruptions and assistance. In ataxia, clinician interpretation must consider motor demands in timed tests. This is a proposed clinical review safeguard, not a validated adjustment formula.
- Caregiver assistance with setup must not become answering or coaching during testing. Follow authorized administration instructions.
- Preserve vendor validity flags. Do not equate an invalid result with cognitive decline, deception or poor effort.
- Preserve the original report, source/version, date, clinician review, amendments and permitted retention. Never fabricate percentiles, normative scores or a neurocognition index.
- Trend only comparable tests and versions. Label missing or noncomparable results clearly. Changes alone do not establish treatment benefit.
- Keep automated camera observations, reported symptoms and licensed cognitive scores distinct.
- Record review and follow-up responsibility. Cognitive testing does not substitute for assessment of an acute change.
- Separate billing review from RPM/RTM evidence; no automatic device-day credit or claim approval.

## Activation prerequisites

Confirm an office CNS Vital Signs account, permitted remote administration, test/content/report reuse rights, BAA/data arrangements, supported report exports or documented integration, approved hosting and role-based access. Public availability of descriptions is not a license to reproduce proprietary materials. An original test implementation would need its own validation and must not be presented as CNS Vital Signs.

## Acceptance checks for future implementation

Verify patient/report matching; wrong-patient rejection; access separation; safe external link handling; no PHI in browser analytics; immutable source report and review history; missing/invalid score handling; version-aware comparisons; approved retest interval; keyboard/device suitability; recovery from interrupted imports; no billing eligibility inferred from completion.

## Implementation verification

The existing Sites connector became available on the implementation turn. The separate Cognitive assessments navigation entry renders a patient-keyed planning component. Drafts reset on leaving the section, switching patients or reloading; they are not clinical orders or server-persisted records. Export is enabled only after a reason, test selection and preparation checks. The links open official public guidance without patient parameters. Lint, typecheck, the current 73-test suite and production build passed. No browser interaction test or real CNS test was performed in this turn.
