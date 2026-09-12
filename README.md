# American Wellness Patient Monitoring Smart

Interactive, synthetic-data prototype for a physician-office remote patient and remote therapeutic monitoring workflow. It demonstrates patient/caregiver guidance, safety stops, scoped evidence retrieval, independent review fixtures, care coordination, and an auditable in-session event trail.

This repository is **not** a production clinical system. It now includes experimental local hand, face-framing and seated-body-framing checks plus synthetic connected-device adapters, but no validated clinical interpretation, live vendor connection, telemedicine, messaging, emergency dispatch, PHI storage, claim submission, or determination that an event is compliant, covered, qualifying, or billable. See [VISION-MVP.md](VISION-MVP.md) for the implemented pipeline and [DEVICE-ADAPTIVE-VISION.md](DEVICE-ADAPTIVE-VISION.md) for the laptop, phone and tablet camera plan.

## Run locally

Requires Node.js 22.13 or newer.

```bash
npm ci
npm run dev
```

Open the local URL shown by the development server. The MVP opens with **About the service**, **Patient demo** and **Clinic demo**. Follow [MVP-DEMO.md](./MVP-DEMO.md) for the complete baseline import → plan assignment → check-in → review → export walkthrough. The earlier layouts remain in `app/legacy-prototype.tsx` for reference and are not part of the main navigation.

For a patient or caregiver test, the app opens on **Patient demo**. Select **Load synthetic test plan**, complete the guided check-in, answer the ease question, and then inspect the two-pass evidence check in **Clinic demo**. Use [PATIENT-USABILITY-TEST.md](./PATIENT-USABILITY-TEST.md) as the moderator script.

## Verify changes

```bash
npm run check
```

The check runs application linting, TypeScript validation, the deterministic safety-policy tests, and a production build.

## Product and safety documentation

- [MSK-TEST-TODAY.md](./MSK-TEST-TODAY.md) — seated skeleton and experimental 2D elbow-angle test, camera selection and limitations

- [CTO-REVIEW.md](./CTO-REVIEW.md) — September 12 readiness assessment, office test walkthrough and ordered delivery backlog

- [ARCHITECTURE.md](./ARCHITECTURE.md) — target production architecture and phased delivery plan
- [RAG-VISION-SAFETY.md](./RAG-VISION-SAFETY.md) — retrieval, camera, microphone, discomfort, and emergency controls
- [CLINICAL-AI-VALIDATION.md](./CLINICAL-AI-VALIDATION.md) — human-AI validation strategy
- [REQUIREMENTS-TRACEABILITY.md](./REQUIREMENTS-TRACEABILITY.md) — requirements-to-evidence test matrix
- [DESIGN-NOTES.md](./DESIGN-NOTES.md) — experience and accessibility decisions
- [PATIENT-USABILITY-TEST.md](./PATIENT-USABILITY-TEST.md) — phone/caregiver test script and acceptance criteria
- [PATIENT-DEVICE-KIT.md](./PATIENT-DEVICE-KIT.md) — exact tablet, stand, phone, camera and pilot purchasing plan
- [DEVICE-INTEGRATION-DECISION.md](./DEVICE-INTEGRATION-DECISION.md) — blood-pressure/scale shortlist and normalized ingestion contract
- [CLINICAL-VISUAL-SCOPE.md](./CLINICAL-VISUAL-SCOPE.md) — clinician-supervised face, hand, body and gait scope
- [DEVICE-ADAPTIVE-VISION.md](./DEVICE-ADAPTIVE-VISION.md) — camera negotiation, benchmark, model comparison and profile-lock plan
- [INSTANTHMR-TRACKING.md](./INSTANTHMR-TRACKING.md) — verified claim ledger, product decision and future validation gate for the tracked 3D-body model

Before any billing-related release, verify current official CMS guidance, the applicable Medicare contractor guidance, payer rules, jurisdiction, and current code descriptors. Human compliance, coding, and clinical owners remain responsible for approval.
