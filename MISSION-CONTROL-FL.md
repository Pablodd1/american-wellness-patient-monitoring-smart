# Florida Mission Control rehearsal

December 23, 2026 · Fictional data only · One clinic, four rooms and three home assignments

## Rehearse the workflow

1. Start at /admin with the doctor account. The clinic account sees assigned rooms only. The billing specialist starts with an empty review queue. Patients and authorized caregivers use / with separate identities.
2. Open a chart and follow its clinical link. Use the existing fictional baseline, consent, assessment, physician approval and disposition workflow. Morgan, Avery and Cameron illustrate three trajectories. Jordan preserves the original chart. Sam, Drew and Riley are the home cases. New records require a plan before testing.
3. Under Cameras choose an assigned room, confirm empty-space testing and simulate the display. Scene change shows the fraction of a 32 × 18 brightness grid changing by more than 25 levels. Lighting and movement of the camera affect it. It cannot identify people or detect falls. Stop before leaving. A home camera requires the participant to start it on their device.
4. In Monitoring add two fictional reading sets. Compare systolic trend, paired pressure values, weight, pulse and interval-derived RMSSD. The evaluation kit and dashboard simulator remain labeled. Open Movement to review submitted summaries. Missing data stays blank. No medical interpretation or billing credit follows from these samples.
5. Transfer to Home. Confirm the clinic now sees a vacant room and the kit requires reconfirmation. Transfer back to a vacant room. Review the setting again. A safety hold follows the chart and pauses exercises. A stale update requires a refresh.
6. File a reviewed fictional visit. Choose a task and channel, confirm permission and save a future draft. Cancel it. The time picker uses the operator's browser zone. The office date defaults to Eastern time. These actions neither start a call nor send a message.
7. In the clinical workspace review each session and prepare an internal test packet. In Mission Control save payer, service, setting and date, then route to coding review. The specialist can inspect and download a limited JSON file and return it for evidence. A new assessment, transfer, profile change or return invalidates the current download. Already downloaded copies remain local. Only test records may be used.

## Database and access

- Apply Drizzle migrations in order on a backed-up staging copy. Existing installations through 0002 require 0003_mission_control.sql and 0004_camera_access.sql. The first board read seeds an isolated fictional roster per owner. A single occupant per room is enforced at database level. Assignment changes, events and synthetic readings use guarded D1 batches. Existing evaluation charts remain the clinical source.
- Use a trusted dispatcher that strips untrusted identity headers. AW_ROSTER maps one owner to individual accounts. Doctor access spans this owner's charts. Both doctors and clinic staff need explicit numeric room grants for snapshots. Billing receives only current routed records. Caregivers require authorityVerified, patient and a future expiry. Unconfigured roster mode is an isolated demo. Never expose the local identity fixtures or raw worker to the internet.
- Set AW_CAMERAS only as a server secret keyed by room number. Each entry requires enabled, an HTTPS JPEG gateway url without embedded credentials, token, future until, and the exact patient and numeric assignment version. Reauthorize after every move. Never place a raw RTSP endpoint or secret in the browser. The gateway must enforce camera access, current images and network restrictions. Three-second polling runs for up to one minute with a 2 MB limit. Each authorized frame release writes access metadata. No frames are stored by this route. Validate clock accuracy, revocation, retention and access monitoring before a pilot.
- PoE, Wi-Fi, wired and ESP32 labels describe proposed transports. A compatible controlled gateway is required. Local Bluetooth heart rate and optional RR intervals are a foreground equipment check only. The short unfiltered estimate is unvalidated. No live Tenovi ingestion, PTZ control, continuous tracking, YOLO inference or emergency response was verified.

## Florida billing boundaries

The documentation meter counts chart items. It cannot determine eligibility or payment. All examples remain claim locked. Monitor events store review context and timestamps. Simulations, reminders, room activity and encounter duration earn zero days and minutes. The reference list is limited to 2026 Medicare FFS office/home examples. Short and standard monitoring periods and management base codes require separate selection and evidence review. No automatic stacking or claims.

- For RPM review [CMS monitoring tables](https://www.cms.gov/medicare/payment/fee-schedules/physician-fee-schedule/care-management/transitional-care-management-services) and [First Coast documentation](https://medicare.fcso.com/medical-review/checklist-remote-physiological-monitoring-rpm). Review 99453, 99445, 99454, 99470, 99457 and 99458 only against the actual episode.
- For MSK RTM review [CMS therapy guidance](https://www.cms.gov/files/document/mm14250-therapy-code-list-2026-annual-update.pdf) and [remote monitoring guidance](https://www.cms.gov/files/document/mln901705-telehealth-remote-monitoring.pdf). The reference set is 98975, 98985, 98977, 98979, 98980 and 98981. Camera exercises alone do not establish an eligible device or qualifying service.
- Verify [ICD-10-CM edition](https://www.cms.gov/medicare/coding-billing/icd-10-codes), diagnosis, medical necessity, consent, billing practitioner, initiating visit, device qualification, actual transmission days, signed clinical response, dated non-overlapping management time and interactive contact. Revalidate [2027 changes](https://www.cms.gov/newsroom/fact-sheets/calendar-year-cy-2027-medicare-physician-fee-schedule-final-rule) before using next year's codes.
- For Florida Medicaid consult [AHCA reimbursement schedules](https://ahca.myflorida.com/medicaid/rules/rule-59g-4.002-provider-reimbursement-schedules-and-billing-codes.html) and [telemedicine rule](https://flrules.org/gateway/RuleNo.asp?ID=59G-1.057&title=GENERAL+MEDICAID). Confirm plan-specific policy, provider enrollment, authorization, coverage, setting, modifiers and coordination of benefits. Obtain the contract and coding lead's sign-off. Facility payment rules, covered stays, Medicare Advantage, dual eligibility and Medicaid remain manual. Telehealth and chronic care are review prompts only.

## Verification record

| Local check | Observed |
| --- | --- |
| Existing chart upgrade and clean install | Both migrations applied. Existing Morgan chart remained accessible. |
| Build gates | Lint, TypeScript, 103 tests and production build passed. SQLite experimental warnings, bundler timing label and unknown /testing classification remain. CodeRabbit CLI unavailable. |
| Existing workflow suite | 70 checks passed on a fresh local database including six fictional flows, isolation, revision conflicts and integrity of face, hand and body model files. |
| Doctor and clinic | Seven charts, one assigned clinic room, transfer out and back, device reconfirmation, blocked occupied room and stale edit. Clinic writes denied. |
| Patient and caregiver | Separate start screens. Caregiver flag saved, both stopped on reload. Staff endpoints denied to both. |
| Monitoring | Local pattern refreshed, scene change displayed, stop cleared it. Unconfigured and stale room requests denied. One local proxy connection failed on an empty PowerShell POST. Retesting with JSON and browser-style requests returned 403. Simulated trends, visit persistence and reminder cancellation verified. |
| Billing | Medicare example, Medicaid code suppression, 2027 hold and MSK RTM packet exercised. One routed record visible. Verified attachment response, download, return, empty queue and revoked link. Clinic access denied. |
| Responsive | Browser emulation at 390 pixels showed no horizontal overflow on the provider camera list or billing panel. No physical Android verification. |

The role checks used local synthetic identities. Production login, hosting, live sensors, gateway success, real notifications, independent AI accuracy and regulatory compliance remain unverified. Before clinical use require facility and room privacy approvals, consent and revocation controls, vendor agreements as applicable, a security risk assessment, audited authorization, recovery drills, tested escalation coverage, clinical validation and a payer-specific coding review. Run the first hardware session in an empty room with test devices and fictional identities. Do not use patient information.
