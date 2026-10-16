# Jev fictional-note evaluation pilot

Implemented October 16, 2026. This is a development tool, not a patient-facing feature or clinical validator. It makes no changes to records, treatment plans, notifications, billing or the live Site.

## Purpose and boundary

Compare a reference note with a draft using three independent questions:

| Flag | Pilot definition |
| --- | --- |
| Missing sections | Any required draft section is absent or blank. An explicit unknown or unperformed examination counts as present. |
| Contradiction | A known fact, reporter, value or plan restriction conflicts with the reference for the same concept and time. |
| Unsupported claim | A new finding, measurement, diagnosis or treatment benefit has no reference support. Unknown does not become normal. A conflicting known fact belongs under contradiction instead. |

The six sections are history, symptoms, findings, observations, plan and follow-up. These are evaluation fixtures, not a mandatory medical-note template. This pilot cannot assess whether the underlying medical record or treatment is correct.

There are 12 frozen fictional cases in `tests/fixtures/jev-note-cases.mjs`, including faithful paraphrases, negation, changed numbers, changed reporter, invented camera measurements, invented medication benefit, reversed plan restrictions, instruction injection, mixed errors and an empty draft. Labels were written by the developer; they are not specialist-adjudicated, independent clinical reference ratings or a held-out test set.

## Run

```sh
npm run eval:jev
npm run eval:jev:live
```

The default command runs the deterministic section-presence baseline without loading a vendor client or making a network request. CI runs this mode only. The explicit live command requires `TYPESAFE_API_KEY` in the process environment, supplied through approved secret handling. Never place a key in a command argument, source file, report or chat. A key previously exposed in chat should be revoked and replaced before use.

Both modes write `artifacts/jev-note-eval.json`, which Git ignores. The CLI accepts only no arguments or `--live`; it has no patient/file/URL input. Do not extend it to patient records without a separately approved data flow and vendor agreement.

Live mode sends only the fixed fictional reference/draft sections, section names and evaluation questions. It excludes case names and expected answer keys. It pins `jev-1.13.0`, uses the existing SDK, disables SDK logging and retries, allows at most one call per fixture (12 calls), and stops the remaining batch on the first provider error. The client timeout is five seconds and the request abort signal is ten seconds. Unexpected model IDs and malformed probabilities count as unavailable, never successful checks. Test doubles are labelled simulated.

## Interpreting the report

Each label has true positives, true negatives, false positives, false negatives, abstentions and abstentions on positive cases. Coverage and accuracy among decided cases are separate; unknown answers do not count as correct. A probability at or below 0.2 maps to false, at or above 0.8 maps to true, and anything between them abstains. These are unvalidated engineering thresholds, not calibrated clinical certainty.

Deterministic missing-section flags cannot be cleared by a model. Every evaluated note requires human review, including those with no pilot flags. `adoptionEligible` and `clinicalActionsEnabled` always remain false. A synthetic fixture pass is only a perfect match to this small developer-labelled set; it does not authorize deployment.

The report records dataset version/hash, prompt/model version, probabilities, per-case successful-call latency and reported input-token usage. Cost estimates use the checked vendor list price ($0.042 per million input tokens); missing usage and failed-call costs remain unknown. No end-to-end latency or medical accuracy is assumed from vendor marketing.

CLI exit codes: offline completion 0; explicitly requested live mode without a key 2; completed live fixture run with every expected answer correct 0; other live outcomes 1. A successful offline command is not a Jev accuracy pass.

## Verified local baseline

The section-presence rule decides 12 of 36 labels: all 12 presence decisions match the fixture labels (three missing-section cases, nine complete-section cases). It abstains on all 24 semantic decisions. Coverage is therefore 33.3%, not 100% overall accuracy. The fixture set has six contradiction-positive and three unsupported-claim-positive cases.

The explicit live attempt on October 16 was blocked because no local API key was configured. No request was sent; model sensitivity, false alarms, response time and actual cost are unmeasured. Unit tests use simulated provider responses and do not establish vendor performance.

## Engineering verification — October 16, 2026

- Lint and TypeScript checks passed. The new pilot script and existing monitor also passed a separate script lint check.
- All 103 local tests passed with zero failures or skips. Five cover unrelated, uncommitted Tenovi work; the scoped Jev change adds nine tests to the previously committed 89-test suite (98 tests in the committed tree).
- The production build completed. Node printed its existing experimental SQLite warning during tests; the bundler printed plugin timing information and vinext still reports `/testing` route classification as unknown. This is not a zero-warning claim.
- The offline pilot completed. The requested live pilot returned missing-key status without a provider call.
- Scoped diff review and credential-pattern checks passed. CodeRabbit CLI is unavailable; no CodeRabbit review is claimed.
- No browser retest or Site deployment was needed for these development-only scripts. This does not change the prior live-access or clinical-validation limitations.

## Before considering a real integration

1. Run the fixed live pilot using a newly provisioned secret; inspect every error and abstention. Compare with the presence-rule baseline, including the extra problems caught and extra false alarms introduced.
2. Have qualified clinicians define the task, label representative examples independently and resolve disagreements. Keep development and evaluation patients separate. Establish acceptance criteria and calibrate thresholds before evaluating the independent set.
3. Verify vendor data handling, retention, access, incident response and an appropriate signed BAA/configuration before any PHI flow. None is established by this pilot.
4. If justified by independent results, add a separately reviewed silent-mode integration with record-level evidence, clinician review, audit events, timeouts and a non-vendor fallback. Do not use Jev to approve notes, determine treatment effect or certify billing eligibility.

## Official references checked October 16, 2026

- [TypeSafe models](https://docs.typesafe.ai/models): text-only inputs, versioned IDs, stable alias currently pointing at `jev-1.13.0`, preview `jev-1.14.0`, input-token list pricing and data-handling overview. Version pinning avoids silent alias changes.
- [TypeSafe question primitives](https://docs.typesafe.ai/primitives): independent focused questions and Noul probabilities from 0 to 1. This does not establish calibration in this medical-note task.

The existing HTTP smoke monitor remains optional and separate; see `MONITORING.md`. Its deterministic checks and authentication-coverage rules are unchanged.
