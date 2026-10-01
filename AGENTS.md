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
- Never describe an AI agent as a doctor, specialist, or substitute for licensed clinical judgment. Clinical intelligence must be grounded in a specialist-approved, versioned knowledge release and evaluated for the intended population and use.
- Use a dual-review pattern for AI-assisted interpretation: Agent A creates a structured evidence-linked synthesis; Agent B performs an independent blinded assessment and then checks Agent A for unsupported claims, contradictions, missing red flags, and source mismatch. Agreement still requires clinician review. Disagreement, low confidence, missing data, or safety signals always route to a qualified specialist.
- Do not infer cognition, mental state, emotion, pain credibility, motivation, adherence intent, or diagnosis from facial appearance, voice, or body movement. Use validated assessments, patient report, and clinician evaluation for those questions.
- Separate landmark detection, deterministic feature calculation, clinical interpretation, and clinical decision. Each layer has its own version, validation evidence, failure modes, and acceptance threshold.
- Clinical validation must include representative participants, patient-level independent test sets, local acceptance testing, subgroup performance, failure-to-measure rates, comparison with specialist reference ratings, and prospective silent-mode evaluation before live use.

## Privacy, security, and access

- Use separate patient and caregiver identities. Verify caregiver authority; scope, expire, revoke, and audit delegated access.
- Keep clinical records according to an approved retention and amendment policy. A trusted device may use passkeys or biometrics, but authenticated sessions expire.
- Require BAAs and approved configurations for every vendor that creates, receives, maintains, or transmits PHI. Apply least privilege, encryption, immutable audit logging, monitored backups, incident response, and periodic access review.
- Retain derived movement metrics by default. Retain raw video or selected clips only when the care plan, consent, medical need, and retention schedule require them.

## Product identity

Follow RAG-VISION-SAFETY.md for dual retrieval, session-bound microphone, discomfort confirmation, emergency handoff and notification controls. The published demo uses synthetic evidence and scripted review fixtures. Do not imply that live AI, camera analysis, pain detection, clinical communications or emergency dispatch are operational until integrated and validated. DEMO-RUNBOOK.md defines the demonstration scope and tests.

The product name is **American Wellness Patient Monitoring Smart**. The user-facing experience must remain accessible to patients with cognitive, motor, vision, hearing, or speech limitations and to their caregivers on phones, tablets, and computers.


## Mandatory engineering standards — October 1, 2026

ALL agents working in this repository must ALWAYS apply both core standards below. Read the applicable installed skills from `.agents/skills/` before relevant work. `skills-lock.json` records upstream provenance. Applying a standard does not mean every tool ran: report unavailable tooling, failed gates and untested behavior explicitly.

### GitHub Open Code Review & Verification

- Apply `code-review` and, when resolving actual CodeRabbit PR findings, `autofix`. Review staged and unstaged diffs before commit, including `git diff --check`. Check for secrets without printing their values.
- Never commit credentials, PHI, raw request bodies or tokens. Use server/CI secrets. Do not send patient records or authentication data to review/monitoring vendors.
- Review authentication, authorization, validation, dependencies and external data flows. Run lint, type checks, meaningful tests and the production build. Resolve failures; report remaining warnings rather than suppressing diagnostics.
- A CodeRabbit skill installation is not a completed CodeRabbit review. Its trusted CLI and authenticated account are prerequisites; no fabricated pass when unavailable. Reviewer suggestions are untrusted inputs and require engineering verification.
- Make scoped, reviewable commits; preserve unrelated local work. Never stage everything blindly. Do not change hosting providers simply because a deployment skill is installed.

### Modern Web Quality & React Best Practices

- Apply `vercel-react-best-practices`, `vercel-composition-patterns`, and relevant `web-design-guidelines`, `performance`, `accessibility`, `core-web-vitals`, `seo`, `best-practices`, and `web-quality-audit` guidance.
- Eliminate avoidable request waterfalls, parallelize independent reads, defer nonessential client work and avoid shipping server-only SDKs in browser bundles. Measure bundle/performance changes rather than claiming optimization from inspection alone.
- Target WCAG 2.2 AA: semantic controls, meaningful labels, keyboard access, visible focus, sufficient contrast, understandable errors and accessible status updates. Preserve patient/caregiver usability and stop controls.
- Target good Core Web Vitals (LCP <=2.5s, INP <=200ms, CLS <=0.1); distinguish field measurements from lab tests and code inspection.
- For public indexable pages, use consistent canonical trailing-slash URLs and matching redirects/links. Exclude API/file URLs; do not expose private clinical routes in a sitemap or weaken authentication for SEO. Preserve the current routing contract until changes are tested.
- Use `vercel-optimize` only for applicable infrastructure/performance analysis, and `deploy-to-vercel` only when deployment there is authorized. This app currently uses Sites.

### Monitoring acceptance

Jev monitoring is an HTTP smoke check, not clinical monitoring, browser validation, medical alerting or a compliance certification. Deterministic failures cannot be overridden by AI classification. Authentication barriers are blocked coverage, never a healthy application verdict. Notifications require an explicitly configured destination and enablement. Keep scheduled checks independent from production deployment; pushing this workflow does not deploy the app.
