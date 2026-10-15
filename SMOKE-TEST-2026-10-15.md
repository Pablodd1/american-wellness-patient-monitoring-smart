# Doctor and patient smoke test — October 15, 2026

## Result

The isolated application workflow passed after the fixes below. This is an engineering demonstration result, not clinical validation or production approval. All entered records were fictional. No camera or microphone was opened, no real patient data was used, and no external messages or claims were sent.

The hosted browser test reached an actual access denial: the private Site belongs to aimedicalassistance@gmail.com, while the browser used jasmelacosta@gmail.com. The user chose to finish isolated testing. Hosted doctor/patient behavior behind that boundary therefore remains unverified. Access permissions were preserved.

## Tested environment and evidence

- Built Worker served through Wrangler on 127.0.0.1:8787 with an isolated local D1 database under `.wrangler/smoke-20261015`.
- `scripts/smoke-harness.mjs` bound only to 127.0.0.1:4173 and supplied a fictional dispatcher identity. This is a development fixture, never a production sign-in implementation.
- In-app Chromium browser: doctor first, then patient/caregiver, followed by doctor review and failure/recovery tests.
- Screen widths: normal desktop, 390 pixels, and 320 pixels. Patient and doctor pages had no horizontal document overflow. Larger-text plus higher-contrast settings also passed the 320-pixel overflow check. A keyboard Tab check moved to the next patient action.
- `npm run check`: lint, TypeScript, 94 local tests and production build passed. Five tests are preexisting uncommitted Tenovi work; they are excluded from this release. The committed suite contains 89 tests.
- `node scripts/smoke-workflow.mjs`: 40 HTTP/DB/asset assertions passed, zero failed. This script explicitly uses the isolated loopback fixture.
- Local artifacts: `artifacts/workflow-smoke.json`, `artifacts/vision-readiness-smoke.json`, `artifacts/npm-audit-20261015.json`. These are ignored test outputs.
- Browser screenshots are saved beside the repository in the task outputs folder: `patient-smoke-mobile.jpg`, `doctor-smoke-mobile.jpg`, `doctor-smoke-desktop.jpg`.

## Workflow verification matrix

| Area | Observed result | Evidence / limit |
| --- | --- | --- |
| Initial evaluation | Fictional baseline loaded, consent/history/supervision gates completed, test plan approved and server receipt shown | Browser; API rejects unreviewed approval |
| Medical-note assembly | Reviewed typed passage kept “no new falls” and “Denies dizziness”; missing exam findings stayed “Not assessed” | Browser and note tests; actual audio recognition not tested |
| Draft protection | Patient selector and record reload disabled while evaluation had unsaved changes; saving restored access | Browser |
| Patient identity | Patient/workspace links reopen the selected fictional record; initial loading state uses the correct alias | Browser and server props |
| Caregiver workflow | Six daily domains, reported source and seated-readiness step reached camera instructions | Browser |
| Uncertainty | “I need help answering” paused practice; saved assessment appeared as “Needs review” | Browser plus shared-rule regression tests |
| Worsening patient | Existing clinician hold disabled new practice and explained the next step | Cameron browser case; API hold test |
| Camera instructions | Arm, face and head/shoulder tasks had setup/stop guidance; body start disabled with camera off | Browser; actual landmarks and live movement not tested |
| Missing measurements | Completing with camera off saved explicit missing evidence, without invented angles or clinical scores | Browser/API |
| Save outage | Injected one local 503; page retained summary, said “Not yet saved”, and offered retry | Browser using isolated fault fixture |
| Concurrent edit | A second synthetic HTTP caller advanced the revision before submission; first submit retained the summary and refreshed revision; retry saved it | Browser plus real local HTTP/DB concurrency path |
| Doctor review | Review choices stayed independent for different rows; dispositions persisted | Before fix, one choice changed every row; after fix, only the selected row changed |
| Billing-review handoff | Disabled before all assessments reviewed; internal handoff persisted on reload; claimEnabled stayed false | Browser and API; no claim generation/payment eligibility verification |
| Account/patient separation | Other fictional owner received no saved record; crossed patient/plan submissions rejected | HTTP and unit tests |
| Duplicate submission | Repeating the same assessment ID did not add another session or revision | HTTP and unit tests |
| System Health | Failure simulation appeared, repeats were suppressed, recovery marked resolved | Browser and HTTP; no notifications dispatched |
| Cognitive planning | Export disabled until indication, selection and all preparation checks completed | Browser; CNS tests themselves are not integrated |
| Layout/accessibility subset | No overflow at tested widths; large text/contrast and one keyboard path exercised | Manual browser checks, not a full WCAG or screen-reader certification |
| Browser diagnostics | No console errors in the final inspected browser session | Intentional failed HTTP responses are part of the fault tests |

## Vision-engine check

The real local workers loaded the pinned MediaPipe hand, face and body assets. The browser camera-free screen used generated white 640×480 frames and reported all three integrations passed, with no invented detections. HTTP checks independently verified all three served model SHA-256 hashes against the manifest.

| Engine | Observed blank-input round-trip median / p95 | Initialization |
| --- | --- | --- |
| Hand Landmarker | 29 / 30 ms | 921 ms |
| Face Landmarker | 4 / 5 ms | 298 ms |
| Pose Landmarker Lite | 5 / 6 ms | 339 ms |

These are one desktop run on synthetic blank input. The pixel guard can short-circuit blank inference. These numbers are not patient-video inference performance, mobile FPS, landmark accuracy, clinical reliability or motion-validation results. The unit suite separately tests stale/rejected frames, overlay visibility, projected angles and the timer's pause behavior. A live person/device test remains necessary for actual joints, occlusion, camera motion, timer behavior and media release.

The final release also preserves the October 5 GitHub monitoring fix (PR #1), merged after a non-fast-forward push rejection. Its six additional tests pass; no remote work was overwritten.

## Fixed findings

1. **Uncertainty bypass:** shared `checkInNeedsReview` now gates the patient flow and stored status consistently.
2. **Shared clinician disposition:** per-assessment selections replace the single shared value that changed every row.
3. **Wrong/misleading patient context:** selected patient and workspace are retained in URLs; initial loading uses that patient; task names match the approved task list instead of an unrelated hand check.
4. **Patient clutter:** care-plan detail and demo record controls are expandable; camera measurement explanation is optional; current connected evidence is prominent while historical sample charts remain a clearly separate expandable section.
5. **False save-completion impression:** pending summaries say “Not yet saved”; restart/provider-result actions wait for receipt; a failed summary can be downloaded. Concurrent revision conflicts refresh the saved record without discarding the pending summary. Changed plans cannot silently accept old-plan evidence.
6. **Unsaved evaluation loss:** switching patients and reloading are blocked until draft changes are saved.
7. **Health-check false positive:** the panel validates the structured readiness response rather than treating any HTTP 200 as healthy.
8. **Storage diagnostic exposure:** unexpected database failures return a fixed retryable 503 response; validated user errors remain actionable.
9. **Outdated testing instructions:** the testing page now distinguishes persisted summaries from tab-local detailed charts/checklists.
10. **Vision-review overclaim:** the interface now states that MoveNet/RTMPose are research candidates and independent model review is not integrated.
11. **Critical dependency findings:** updated oxfmt 0.61.0 → 0.73.0 (tinypool 2.2.0), and compatible proxy-addr 2.0.7 → 2.0.8. Subsequent audit reports zero critical advisories.

## Remaining production blockers / untested behavior

- Correct-account hosted browser verification remains pending. The private owner account is required; no access expansion was made.
- Separate patient, caregiver and staff authorization is not implemented by the workspace-view buttons. Caregiver authority verification and production clinical signatures need implementation.
- Actual camera, microphone transcription, spoken voice commands, telemedicine, reminder delivery, automatic BP/scale ingestion and clinical escalation were not verified in this run. Device/vendor statuses remain explicit; no live vendor integration is claimed.
- Joint landmarks, projected angles and generated cue timing require representative live-device and specialist-reference validation. No gait, swallowing-safety, cognition, treatment-effect or clinical accuracy claim follows from these tests.
- Detailed frame charts remain tab-local; connected storage retains bounded summaries. Durable structured metric series and provider trend charts need a defined validated measurement contract before production use.
- Dual AI/RAG clinical review is a test-fixture concept here, not two deployed independent clinical models.
- No BAA/production PHI deployment, device qualification, current payer/MAC determination or billable CPT eligibility was verified. Billing progress remains internal evidence preparation, not payment probability.
- npm audit after targeted fixes: **23 advisories: 15 high, 8 moderate, zero critical**. Remaining chains include development tools and vinext/commonjs/glob dependencies. No forced downgrade or blanket audit-fix was applied. Production security approval remains blocked.
- CodeRabbit CLI was not available; no CodeRabbit review pass is claimed. Lint/type checks and direct diff review ran.
- Build retains the existing `/testing` route-classification advisory. Full Lighthouse/Core Web Vitals, screen-reader testing, broad device coverage, backup/restore and load testing were not performed.

## Reproduce the isolated test

Use Node 22.13+ and installed dependencies. Use a fresh local persistence folder for the first migration run; these commands never target remote D1.

```powershell
npm run build
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/smoke --file drizzle/0000_noisy_barracuda.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/smoke --file drizzle/0001_boring_kitty_pryde.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/smoke --file drizzle/0002_mighty_flatman.sql
npx wrangler dev --config dist/server/wrangler.json --ip 127.0.0.1 --port 8787 --persist-to .wrangler/smoke
```

In separate terminals:

```powershell
node scripts/smoke-harness.mjs
node scripts/smoke-workflow.mjs
```

Open http://127.0.0.1:4173/ for fictional doctor/patient testing. The harness injects only the fixed fictional identity and is not a real login test. To arm exactly one failed save during a patient test:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:4173/__smoke__/fail-next-save -Method Post
```

Stop both local servers after testing. Do not use real patient data in this fixture.
