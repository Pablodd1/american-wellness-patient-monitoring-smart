# Clinician mission control — implementation and test report

American Wellness Patient Monitoring Smart · September 19, 2026

## Delivered

Open **Doctor workspace → Mission control**. Five independent fictional patients demonstrate different trajectories. The default selection is the worsening case so the most pressing clinical concern appears first.

The selected-patient workspace includes:

- Outcomes: separate TUG and SARA trend charts, reported-fall bars, exact-value table, source/method labels, physician goal and next clinical action.
- Clinical assessment completion: due/completed percentage, overdue assessments and upcoming appointments. Recording a simulated assessment does not manufacture a device-data day, score or practitioner minute.
- Billing readiness: monthly documentation percentage, separate device-data and treatment-management checklists, missing evidence, ICD-10 context, source links and rule dates.
- Medical note: deterministic source-linked draft, editing and simulated review. No paid AI model or external transcription service is called.
- Plan and follow-up: physician-assigned task, safety instructions, simulated patient/caregiver check-in and reminder/appointment drafts.
- Evidence log: patient-scoped source events, excluded activities, documentation owners and exportable JSON packet.
- Live camera demonstration: a separate link to the existing Jordan Ellis workflow and its actual captured-session review. Live camera evidence is never merged into fictional TUG/SARA histories.

The design adapts to narrow screens with stacked charts, compact patient cards and scrollable evidence tables. Visual browser verification is pending because the browser-control service failed before providing access to any tab.

## Five reproducible cases

All values, people, device transmissions, reviews and diagnoses below are fictional. Dates are fixed to a September 19 snapshot; this is not a continuously operating patient service.

| Patient | Scenario | TUG baseline → latest | SARA baseline → latest | Device days | Human management minutes | Monthly checklist |
|---|---|---|---|---|---|---|
| Morgan Reed | Improving | 24 → 20 seconds | 18 → 16 | 17 | 24 | 92% |
| Avery Brooks | No change | 22 → 22 seconds | 17 → 17 | 9 | 12 | 84% |
| Cameron Lee | Worsening | 21 → 29 seconds | 16 → 21 | 16 | 42 | 84% |
| Riley Parker | Recovering after setback | 27 → 24 seconds | 20 → 19 | 5 | 8 | 60% |
| Quinn Taylor | Excellent progress scenario | 25 → 17 seconds | 19 → 14 | 18 | 40 | 100% |

Scores are synthetic clinician-entered full assessments under the same fictional test conditions, not computer-vision outputs. The fall chart uses the preceding seven days at each visit; overlapping windows are explicitly not summed. Observed changes do not establish medication efficacy. The existing camera system remains experimental framing/landmark acquisition, not automated SARA, swallowing safety, cognition or clinical gait evaluation.

## Billing logic and boundaries

Rule release: `medicare-msk-rtm-demo-2026.09.19`. CPT year 2026; the selected ICD-10 release stops September 30, 2026. The demonstration data window is September 1–30; practitioner time is September calendar-month time. Evidence later than September 19 is excluded from this snapshot.

Candidate thresholds:

- MSK device data: 98985 for 2–15 distinct days; 98977 for 16–30 days. These are alternatives for the same window.
- Treatment management: 98979 for 10–19 minutes; 98980 from 20 minutes. The two base codes are not stacked.
- 98981: each complete additional 20 minutes after 98980, shown only as potential units subject to further review.
- A synchronous patient/caregiver communication is separately required for management readiness. Patient exercise, reminders, AI time and camera elapsed time do not substitute for practitioner work or interaction.
- 98975 setup/education is tracked separately as initial episode work. It is not automatically added to monthly charges. The applicable setup-day threshold and episode eligibility are explicitly deferred to the coding owner.

The percentage is the fraction of completed checks across the two displayed candidate-code cards, rounded to a whole percent. Shared requirements therefore appear once on each code card. It is **not** a probability of payment or an exhaustive coverage determination. Clinical outcomes and clinical assessment completion do not create reimbursement eligibility.

The checklist covers physician baseline/medical necessity/goals, diagnosis linkage, MSK plan, consent/caregiver authority, device qualification, practitioner eligibility, coverage/MAC/modifiers, conflicting services, rule validity, data days or time/interaction, note review and final packet review. Device qualification and local coverage are simulated review records only.

The fixture uses R27.0 (ataxia, unspecified) as a documented example. There is no automated diagnosis-to-CPT eligibility mapping. No separate facial-tracking charge is generated. Claim submission remains disabled even at 100%.

Official sources reviewed:

- [CMS 2026 therapy code update](https://www.cms.gov/files/document/r13431cp.pdf): new RTM codes, revised data-day descriptors and therapy-plan requirements.
- [CMS remote-monitoring booklet](https://www.cms.gov/files/document/mln901705-telehealth-services.pdf): medical-device requirement, remote-monitoring distinctions and restrictions.
- [2026 Physician Fee Schedule final rule](https://public-inspection.federalregister.gov/2025-19787.pdf): current-year policy context. Proposed 2027 policy is not activated.
- [CMS ICD-10 releases](https://www.cms.gov/medicare/coding-billing/icd-10-codes): effective-date boundary. A versioned catalog and applicable exclusion edits still need production implementation.
- [CMS outpatient therapy coding article](https://www.cms.gov/medicare-coverage-database/view/article.aspx?articleId=53065&ver=70): code-label cross-check only; not treated as RTM coverage approval for this office.

The office state/MAC and billing practitioner type have been requested. Local contractor rules, payer contracts, fees, therapy modifiers and supervision cannot be finalized without those details and coding-owner approval.

## Test workflow

1. Select each of the five people. Charts, note content, evidence and counters should follow that person.
2. Open Avery → Outcomes. One past assessment is overdue; upcoming dates are not counted as overdue. Record its simulated completion. Clinical progress updates, billing days/minutes stay unchanged, and prior note/biller review reopens.
3. Open Riley → Billing readiness. It begins with 5 device days, 8 minutes and no synchronous interaction. Record a simulated 10-minute management event with interaction. It should now show 18 minutes and candidate 98979; device days remain 5.
4. Record missing document reviews for Riley. Review the note and then the final evidence packet last. A new upstream record must invalidate downstream reviews. Even after 100%, claim submission remains disabled.
5. Open Cameron → Plan & follow-up. Submit a worsening synthetic caregiver check-in. A clinical concern is recorded without inventing new clinical scores, device days or billable time.
6. Generate/edit a medical note. It must identify the selected patient and source dates. Editing invalidates its previous simulated review and the final billing review.
7. Save a portal/text/email/appointment draft. It is visible only for that patient and clearly unsent/unbooked. No message or appointment is transmitted.
8. Export a packet. It contains the selected patient's sources, rules, period, note and checklist, with `synthetic: true` and claim submission disabled.
9. Open the separate live camera demonstration, complete the existing setup/safety steps and perform only the assigned seated task. Finish and use Live demo review. No camera permission or physical movement was exercised during this release test.

## Verification results

| Control | Evidence / test | Result |
|---|---|---|
| Build, types and lint | `npm run check` | Passed |
| Automated suite | 54 tests, including 10 mission-control tests | Passed |
| Code alternatives and thresholds | 0/1/2/15/16/19/30 days; 0/9/10/19/20/39/40/60 minutes | Passed |
| Duplicate/missing/wrong-patient evidence | Duplicate IDs/days, explicitly duplicate work, ineligible work, invalid dates, wrong patient | Passed |
| Period and rule bounds | Other-month time, future data/documents, outside ICD release | Passed |
| Communication requirement | Messages/exercise/AI do not replace synchronous interaction or human minutes | Passed |
| Review invalidation | New evidence clears note/final review; wrong-patient events rejected | Passed |
| Five-patient completion rehearsal | Each fixture can reach checklist completion; none enables claims | Passed |
| Local route | HTTP 200 for root route | Passed |
| Browser click-through and responsive visual review | Browser-control request-header policy failed twice before any tab access | Not verified |
| Live physical camera accuracy | Requires patient/device test and clinical reference measurements | Not verified |

The duplicate-work control currently respects explicit duplicate flags and event identities. It does not reconcile overlapping real practitioner time intervals, other practices' claims or external billing systems. This remains a production integration requirement, not a completed billing safeguard.

## Remaining production work

This release is a testable workflow prototype. Records exist in the open page only and reset on refresh; export preserves a demonstration snapshot. There is no production patient authentication, durable clinical database, caregiver authorization service, EHR/clearinghouse, device feed, appointment service, SMS/email delivery or live AI medical-note integration added here.

Before real patient use: complete authenticated roles and caregiver delegation, PHI storage/retention/audit/backup design and BAAs, approved device qualification, representative clinical validation, clinician-approved protocols, local MAC/payer rules and ICD/CPT catalog controls, overlapping-time reconciliation, signed notes, consent/opt-out/delivery handling, and end-to-end security and operational acceptance. No HIPAA compliance, medical-grade accuracy or reimbursement guarantee is claimed.

## Main implementation locations

- `app/mission-control.tsx`: patient panel, charts, clinical schedule, note and workflow interfaces.
- `app/mission-control.css`: desktop and mobile presentation.
- `lib/mission-control.mjs`: fictional histories, versioned demo rules, counters, evidence mutation and note generation.
- `tests/mission-control.test.mjs`: threshold, isolation, stale-review and workflow tests.
- `app/care-workspace.tsx`: clinician navigation and separate live-assessment integration.
