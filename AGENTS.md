# American Wellness Patient Monitoring Smart — project memory

These instructions apply to every product, design, data, billing, and implementation change in this repository.

## Standing rule

Build this product as a remote patient monitoring and remote therapeutic monitoring platform for a physician office. Before any billing-related release, verify the current official CMS guidance, Medicare contractor guidance applicable to the office, and current code descriptors. Never assume a prior-year requirement still applies.

Every monitoring or billing requirement must be traceable through four layers:

1. a versioned requirement and effective date;
2. a captured source event or clinician action;
3. a visible workflow and reconstructable evidence record; and
4. a test or signed operational control.

Do not describe the product, a device, a communication, or a claim as compliant, qualifying, covered, or billable until the responsible compliance/coding owner has approved the applicable evidence. Eligibility responses never guarantee payment.

## CMS and billing controls

- Separate RPM, RTM, telehealth, chronic-care, and clinical-only workflows. Prevent incompatible claims and duplicate time.
- Store medical necessity, patient consent, ordering/billing practitioner, monitoring period, device identity and qualification, automatic transmissions, qualifying data days, treatment-management time, real-time interactive communications, care-plan actions, and claim status.
- Treat text, email, and push reminders as engagement events. Store consent, destination, minimal message content, delivery receipt, failure, retry, and opt-out. A reminder does not substitute for a required real-time interactive communication.
- Version the billing rules and code catalog by payer, jurisdiction, and effective date. Never hard-code a permanent assumption about days, minutes, codes, practitioner eligibility, or supervision.
- Generate a billing-ready evidence packet for human review. Do not allow an AI model to submit or approve a claim.
- Recheck official CMS sources before release, at each calendar-year code update, and whenever a denial pattern suggests a rule changed.

## Clinical and device controls

- Muse consumer data is adjunct evidence unless the office documents an applicable medical-device and licensing determination. Do not treat it as a Medicare RPM device by default.
- Every exercise or assessment is clinician assigned, versioned, and linked to safety criteria, permitted supervision, camera/device requirements, stop conditions, and escalation instructions.
- Computer vision may suggest framing, landmarks, repetitions, timing, and quality. It does not diagnose, prescribe, determine medical necessity, or interpret treatment effect without clinician review.
- Preserve source, timestamp, device, protocol version, test conditions, algorithm version, confidence/quality, manual corrections, and reviewer identity for every measurement.

## Privacy, security, and access

- Use separate patient and caregiver identities. Verify caregiver authority; scope, expire, revoke, and audit delegated access.
- Keep clinical records according to an approved retention and amendment policy. A trusted device may use passkeys or biometrics, but authenticated sessions expire.
- Require BAAs and approved configurations for every vendor that creates, receives, maintains, or transmits PHI. Apply least privilege, encryption, immutable audit logging, monitored backups, incident response, and periodic access review.
- Retain derived movement metrics by default. Retain raw video or selected clips only when the care plan, consent, medical need, and retention schedule require them.

## Product identity

The product name is **American Wellness Patient Monitoring Smart**. The user-facing experience must remain accessible to patients with cognitive, motor, vision, hearing, or speech limitations and to their caregivers on phones, tablets, and computers.

