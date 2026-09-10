# American Wellness Patient Monitoring Smart — UI/UX direction

## Product shape

This design joins three surfaces in one responsive prototype:

1. **Patient phone:** one daily checklist combining safety preparation, Muse recording, an approved exercise, medication confirmation, symptoms, and the next guided evaluation.
2. **Doctor’s office:** a patient panel organized around due work, exceptions, adherence, device evidence quality, comparable measurements, and provider review.
3. **Care journey:** identity, delegated caregiver access, insurance eligibility, consent, baseline gates, monitoring-pathway review, daily care, telemedicine, and launch readiness.

All names and measurements in the prototype are synthetic. Muse files are presented as source evidence, not as diagnoses. Medication dosage, exercise progression, interpretation, and plan changes remain clinician controlled.

## Standards decisions reflected in the interface

- **Access:** patient and caregiver have separate verified accounts. A trusted device may use a passkey or biometric, but sessions expire. Caregiver authority is verified, scoped, auditable, and revocable. Clinical records follow an approved retention and amendment policy rather than an undefined “store forever” rule.
- **HIPAA readiness:** the future service needs a documented risk analysis, role-scoped access, audit logs, incident response, encryption, and business associate agreements with cloud, video, messaging, analytics, and other vendors that handle PHI. The prototype does not claim that a future production system is already HIPAA compliant.
- **Telemedicine:** the patient confirms identity, current location, support person, and camera setup before joining. The office must choose a video provider willing to sign a BAA, document consent and practitioner requirements, and apply the correct Medicare place-of-service and claim rules.
- **Medicare remote monitoring:** RPM and RTM are separate billing pathways. The office selects a pathway per patient and documents the required connected device, data days, treatment-management time, real-time communication, and medical necessity. RPM and RTM are not billed together for the same patient in the same 30-day period.
- **Muse:** Muse’s own legal notice says its consumer headband and software are not medical devices. This design therefore labels Muse as adjunct evidence. The office needs an appropriate medical device and coding review before representing a Muse-based workflow as Medicare RPM, plus any commercial SDK or clinical/research agreement Muse requires.
- **Insurance:** eligibility uses the HIPAA-adopted X12 270/271 transaction where available. The response is displayed as eligibility information, never a guarantee of coverage or payment.
- **Assessment and exercise:** questionnaires are provider-selected, versioned, and license-checked. Each remote movement task has an explicit safety gate, camera placement instructions, support-person rules, a visible stop control, source/quality labels, and provider review. Speech or swallowing exercises require a specialist-approved module; the product should not introduce unsupervised food or liquid challenges.
- **Accessibility:** the product targets WCAG 2.1 AA with large touch targets, keyboard support, captions, plain language, and alternatives to fine motor input.

## Primary standards references

- [CMS Remote Patient Monitoring](https://www.cms.gov/medicare/coverage/telehealth/remote-patient-monitoring)
- [CMS Telehealth & Remote Monitoring booklet](https://www.cms.gov/files/document/mln901705-telehealth-remote-monitoring.pdf)
- [CMS 2026 therapy code update](https://www.cms.gov/files/document/mm14250-therapy-code-list-2026-annual-update.pdf)
- [CMS Telehealth FAQ, February 2026](https://www.cms.gov/files/document/telehealth-faq-updated-02-26-2026.pdf)
- [HHS HIPAA Security Rule summary](https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html)
- [HHS business associate guidance](https://www.hhs.gov/hipaa/for-professionals/privacy/guidance/business-associates/index.html)
- [HHS HIPAA and cloud computing](https://www.hhs.gov/hipaa/for-professionals/special-topics/health-information-technology/cloud-computing/index.html)
- [CMS eligibility transaction](https://www.cms.gov/priorities/key-initiatives/burden-reduction/administrative-simplification/transactions/health-plan-eligibility-benefit-inquiry-response)
- [Muse legal notice](https://choosemuse.com/pages/legal)
- [Google MediaPipe Pose Landmarker for Web](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker/web_js)
- [Google MediaPipe Hand Landmarker for Web](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js)
- [Google MediaPipe Face Landmarker for Web](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js)
- [AWS HIPAA Eligible Services](https://aws.amazon.com/compliance/hipaa-eligible-services-reference/)
- [OpenAI API model catalog](https://developers.openai.com/api/docs/models)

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
