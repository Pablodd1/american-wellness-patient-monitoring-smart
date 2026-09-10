# Remote Wellness Monitoring — UI/UX direction

## Product shape

This first design joins two surfaces in one responsive prototype:

1. **Patient phone:** one daily checklist combining safety preparation, Muse recording, an approved exercise, medication confirmation, symptoms, and the next guided evaluation.
2. **Doctor’s office:** a patient panel organized around due work, exceptions, adherence, device evidence quality, comparable measurements, and provider review.

All names and measurements in the prototype are synthetic. Muse files are presented as source evidence, not as diagnoses. Medication dosage, exercise progression, interpretation, and plan changes remain clinician controlled.

## Consolidated care flow

**Enroll and approve protocol → baseline assessment → daily exercises and check-ins → scheduled evaluation windows → Muse and functional evidence review → provider-approved report → 2–4 week follow-up.**

The supplied proposal’s draft checkpoints are baseline, Days 3–5, Day 10, Day 20, Day 27, and follow-up. They remain draft until the office confirms the original clinical protocol, test variants, safety requirements, and responsible clinician.

## What the market references contributed

- [Muse developer program](https://choosemuse.com/pages/developers): Muse exposes sensor data through licensed SDK paths; commercial and clinical/research use require the appropriate relationship. The UI therefore shows connection, receipt, provenance, and quality review rather than treating a consumer device as an autonomous medical interpretation engine.
- [Myndlift for practitioners](https://www.myndlift.com/for-mental-health-practitioners): at-home Muse-compatible EEG, assessments, clinician monitoring, and a clinical dashboard support the two-surface patient/provider model.
- [Physitrack patient reporting](https://support.physitrack.com/article/631-monitor-your-patients-progress-patient-reporting): practice-wide views of incomplete outcomes and low adherence informed the office’s due-work and review queues.
- [Kaia Motion Coach](https://kaiahealth.com/motion-coach/): phone-based setup and real-time exercise guidance informed the simple, one-step patient flow. Any automated movement feedback for this neurological population would still need task-specific validation.
- [Hinge Health experience](https://www.hingehealth.com/how-it-works/experience/): one app combining guided exercises, progress, messaging, and a care team informed the patient’s unified daily hub.
- [Sword digital physical therapy](https://sword.com/articles/what-is-digital-physical-therapy): clinician review of session data and adjustment of the plan reinforced the provider approval boundary.

These references supply workflow patterns only. Their clinical claims, exercise content, branding, and technical methods are not carried into this design.

## Proposed information architecture

### Patient phone

- Today’s plan and time remaining
- Safety and caregiver requirement
- Muse recording
- Clinician-approved exercise
- Medication confirmation
- Symptoms and patient notes
- Upcoming guided evaluation
- Progress and care-team access

### Doctor’s office

- Active patient and due-work summary
- Patient roster with protocol day and adherence
- Evaluation and review queues
- Protocol timeline
- Muse evidence receipt and quality state
- Compatible longitudinal measures
- Evidence-linked draft note and provider sign-off in the next implementation slice

## Next design slice

Add the patient record, live guided evaluation, synchronized evidence review, and editable provider note. Connect real data only after identity, consent, access control, retention, vendor agreements, clinical procedures, and device licensing are approved.
