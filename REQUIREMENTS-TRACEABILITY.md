# Remote monitoring billing and compliance traceability

## Vision engineering slice, effective 2026-09-11

| Requirement | Source event/evidence | Visible workflow | Verification |
| --- | --- | --- | --- |
| VIS-001 local opt-in capture | Explicit camera and tracking start; versioned source record | Coordination-profile optional observation | Manual permission/phone testing required; no-camera worker smoke check passed |
| VIS-002 deterministic missingness | One-hand/framing checks and null rejected values | Usable/attempted frames and exclusion reasons | tests/hand-metrics.test.mjs |
| VIS-003 provenance | Model hash, runtime, protocol/algorithm, times, image size and sample rate | Provider details and session JSON export | Pinned hash checked on preparation and worker startup; source contract in VISION-MVP.md |
| VIS-004 immediate stop and bounded acquisition | Explicit end reason; maximum 60-second worker lifetime after loading | Stop tracking, stop/help, finish and page-hidden shutdown | Synchronous stop hook and timer implemented; live device acceptance still required |
| VIS-005 no unsupported clinical conclusions | Dimensionless projected features, incompatible baseline not compared | Descriptive analytics; no score/diagnosis | Calculation tests; specialist clinical validation not performed |
| UX-TEST-001 direct synthetic launch | Versioned synthetic baseline and assigned plan in page memory | Patient demo opens first; one-button test-plan load | Manual patient/caregiver scenarios in PATIENT-USABILITY-TEST.md |
| UX-TEST-002 task burden | Check-in elapsed time and Easy / Some help / Hard response | Completion-screen question and clinic summary | Export inspection plus moderated usability test |
| AI-REV-001 independent evidence-state checks | Separate pass A/pass B records, source fields, comparator reason and hold state | Clinic double-check panel; no approval action | demo-engine tests cover routine review, safety hold, forced disagreement and incomplete provenance |

The new hand slice is experimental. Historical disconnected-model references below describe the earlier prototype; clinical AI interpretation, body tracking and speech analysis are still not connected.

This matrix is a product specification and test plan. It is not a claim that the current prototype is HIPAA compliant, clinically validated, or billable. Requirements must be confirmed against current CMS, payer, state, and contractual rules before production use.

| Requirement area | Stored evidence | Product representation | Verification |
|---|---|---|---|
| Medical necessity and order | signed care plan, diagnosis/condition, ordering practitioner, effective dates | activation gate and patient record | block activation without signed version; coding review |
| Patient consent | consent type/version, signer, timestamp, method, withdrawal | intake gate and consent history | signature, withdrawal, and re-consent tests |
| Patient/caregiver identity | verified identity, authority, scope, expiration, revocation | separate accounts and delegate banner | authorization and revocation tests |
| Eligible device | device identity, qualification source, firmware/model, setup date | device status and pathway gate | approved-device registry and negative tests |
| Automatic transmission | source timestamp, received timestamp, device ID, payload hash, quality | daily evidence and missing-data queue | no manual entry counted as automatic data |
| Data days | unique qualifying dates and rule version | monitoring-period meter | boundary, duplicate, timezone, offline, and late-arrival tests |
| Education/setup | trainer, trainee, date, method, competency and device | onboarding checklist | completed evidence required before supply period |
| Treatment-management time | practitioner/auxiliary actor, start/end, activity, period | staff timer and period summary | overlap and duplicate-time rejection |
| Real-time communication | patient/caregiver participant, start/end, synchronous channel, outcome | call/visit record | reminder events cannot satisfy communication requirement |
| One billing practitioner / exclusivity | organization, practitioner, code family, period, other programs | claim hold and conflict warning | RPM/RTM conflict and duplicate practitioner tests |
| Reminders | consented channel, minimal template version, destination token, delivery/failure/opt-out | reminder status and escalation queue | delivery, retry, opt-out, wrong-destination and minimal-PHI tests |
| Telemedicine | identity, location, consent, participants, modality, start/end, note | secure visit gate and appointment record | connection, failure, location, consent and documentation tests |
| Clinical review | source evidence, algorithm version, corrections, reviewer, signature | exception queue and signed note | unsigned and stale-algorithm blocks |
| Dual-agent review | independent Agent A/B outputs, evidence links, knowledge release, comparison, disagreement reason | verification panel and specialist queue | blinded independence, contradiction, hallucination and forced-disagreement tests |
| Clinical knowledge | source citation, version, intended condition, reviewer credentials, approval and expiry | evidence drawer and knowledge badge | expired, withdrawn, conflicting and out-of-scope source tests |
| Vision validity | camera/device, landmark model, feature algorithm, protocol task, confidence and failure reason | framing, quality and measurement status | reference-motion, specialist-rated and subgroup validation |
| Human-AI performance | AI-only, clinician-only and clinician-with-AI decisions plus time and overrides | study dashboard | prospective silent-mode and human-factors analysis |
| Billing evidence | payer, jurisdiction, code catalog, rule version, evidence links | billing-ready packet and hold reasons | deterministic reproduction and manual parallel review |
| Claim lifecycle | submitted claim, acknowledgment, remittance, denial, appeal | revenue-cycle dashboard | clearinghouse contract and reconciliation tests |
| Audit and amendments | actor, action, timestamp, before/after or immutable reference | audit history | tamper, access, export and amendment tests |
| Accessibility | device capability, accommodations, alternative workflow | accessible patient/caregiver flows | WCAG 2.1 AA and assistive-technology testing |

## Demonstration MVP coverage — 2026-09-11

Baseline import is implemented in `lib/evaluation-import.mjs` and `app/clinic-intake.tsx`: versioned synthetic JSON, assigned-patient check, duplicate detection, source/time/setup/method/units/quality preservation, explicit approval and export. `tests/evaluation-import.test.mjs` verifies rejection and comparability boundaries. The patient surface can also load that synthetic fixture directly for usability tests, then records completion time and an ease response. The clinic surface exposes a scripted two-pass evidence check; pass agreement still requires clinician review, while safety stops, disagreement and incomplete device provenance remain held. Enrollment confirmations and reviewer names are simulated operational actions, not verified identities or signatures. See `MVP-DEMO.md` for remaining production controls.

## Source-check cadence (production)

The product owner must recheck official CMS remote monitoring, telehealth, therapy, annual code-update, and administrative-simplification sources before a billing release; at the beginning of each code year; and after a denial trend, payer bulletin, or contractor update. Record the URL, retrieved date, effective date, reviewer, decision, and affected rule version.
