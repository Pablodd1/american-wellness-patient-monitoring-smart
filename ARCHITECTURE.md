# American Wellness Patient Monitoring Smart — production architecture

## Decision

Status clarification, 2026-09-12: this document specifies a proposed production target, not the deployed implementation. The current application is a React/vinext synthetic demo with page-memory state. The AWS services, monorepo layout and API model IDs below are not provisioned or verified selections. API availability and vendor contracts must be checked before selecting production models. See CTO-REVIEW.md for implemented capabilities and delivery priorities.

Use one TypeScript monorepo and one event model for the patient PWA, caregiver access, clinical portal, APIs, background workers, integrations, and billing evidence. Deploy to an independent HIPAA-eligible AWS environment covered by the office’s AWS Business Associate Addendum. The current Sites deployment remains the interactive design prototype; it is not the production PHI environment.

```mermaid
flowchart LR
    P[Patient or caregiver PWA] --> E[Edge: CloudFront + WAF]
    C[Clinical portal] --> E
    E --> I[Cognito identity]
    E --> A[TypeScript API on ECS Fargate]
    A --> D[(Aurora PostgreSQL)]
    A --> O[(Encrypted S3 evidence)]
    A --> Q[SQS + EventBridge workers]
    A --> V[Chime SDK telemedicine]
    A --> N[BAA-covered notification adapter]
    A --> X[FHIR / X12 / clearinghouse adapters]
    Q --> B[Billing evidence engine]
    B --> D
    D --> R[Provider review and signed record]
```

## Application structure

```text
apps/
  patient-web/        # installable Next.js PWA for patient and caregiver
  clinic-web/         # responsive clinical and administrative portal
  api/                # NestJS HTTP API and authorization policies
  workers/            # reminders, ingestion, quality, reports, billing periods
packages/
  clinical-schema/    # versioned protocol, assessment and safety definitions
  event-schema/       # append-only clinical and operational event contracts
  billing-rules/      # payer/jurisdiction/effective-date rules and evidence tests
  vision/             # on-device landmarks and validated feature extraction
  integrations/       # devices, FHIR, X12, telehealth, SMS/email and clearinghouse
  ui/                 # accessible shared components and design tokens
infra/
  cdk/                # repeatable AWS accounts, networking, services and alarms
docs/
  adr/                # architecture decisions
  controls/           # HIPAA, billing, clinical safety and validation evidence
```

## Model policy

| Layer                      | Initial model or method                        | Purpose                                                          | Boundary                                                                      |
| -------------------------- | ---------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Body and gait              | MediaPipe Pose Landmarker                      | Framing and body landmarks on device                             | Does not produce a diagnosis or clinical conclusion                           |
| Hands                      | MediaPipe Hand Landmarker                      | Hand landmarks and task timing                                   | Requires task-specific validation and manual correction                       |
| Face and mouth             | MediaPipe Face Landmarker                      | Face landmarks and movement candidates                           | Specialist-approved tasks only; no unsupervised swallow challenges            |
| Counts and metrics         | Deterministic, versioned TypeScript/WASM rules | Repetitions, duration, angles, cadence and quality               | Clinically validated per device, task and population                          |
| Routine language           | `gpt-5.6-terra` through the Responses API      | Plain-language instructions and draft summaries                  | PHI only under an applicable OpenAI BAA and eligible retention configuration  |
| Complex review             | `gpt-6-astra` through the Responses API        | Complex provider-facing synthesis                                | Human review required; no autonomous diagnosis, plan change or claim approval |
| Independent clinical check | `gpt-5.6-sol` in an isolated review context    | Blinded second reading, red-flag and unsupported-claim checks    | Must complete its own findings before receiving Agent A’s output              |
| Billing                    | Deterministic rules and tests                  | Evidence completeness, period calculations and claim edit checks | AI may explain a failure but cannot make the billing determination            |

Model names are configuration, not constants in clinical records. Store `model_provider`, `model_id`, `model_version`, `prompt_version`, `input_hash`, `output_hash`, reviewer, and disposition for every AI-assisted artifact.

### Dual-agent clinical pipeline

1. The vision layer produces landmarks and quality signals; a versioned rules engine calculates candidate measurements.
2. **Agent A — clinical synthesis** receives only approved measurements, patient context needed for the task, the signed protocol, and retrieved passages from the approved clinical knowledge release. It returns structured observations, evidence links, uncertainty, missing data, and red flags.
3. **Agent B — independent verifier** first reviews the same source evidence in a separate context without seeing Agent A’s conclusions. It then receives Agent A’s structured result and identifies agreement, contradictions, unsupported statements, missed safety signals, and out-of-scope reasoning.
4. A deterministic comparator checks schemas, citations, thresholds, prohibited inferences, and agreement. It cannot average conflicting conclusions into a result.
5. A qualified clinician sees source evidence, both agent outputs, the comparison, quality limitations, and any model disagreement. Only the clinician can approve the note, assessment, intervention, escalation, or billing relevance.

Store the two outputs independently with `run_id`, `agent_role`, `model_id`, `knowledge_release_id`, `evidence_ids`, `prompt_version`, `started_at`, `completed_at`, `confidence`, `limitations`, `red_flags`, and `clinician_disposition`.

## Durable memory and variables

Aurora PostgreSQL is the clinical source of truth. S3 stores encrypted device files, documents, and approved media. Use an append-only event ledger plus current-state projections so the office can reconstruct what happened at the time of a claim.

Core records:

- `organization`, `location`, `staff_user`, `role`, `patient`, `caregiver`, `delegate_grant`;
- `payer`, `coverage`, `eligibility_request`, `eligibility_response`;
- `consent`, `communication_preference`, `emergency_contact`;
- `care_episode`, `protocol_version`, `care_plan`, `assignment`, `safety_rule`;
- `device`, `device_qualification`, `device_session`, `transmission`, `measurement`;
- `assessment`, `exercise_session`, `algorithm_result`, `manual_correction`;
- `reminder`, `delivery_attempt`, `opt_out`, `escalation`;
- `appointment`, `telehealth_session`, `communication_event`, `staff_time_entry`;
- `monitoring_period`, `billing_rule_version`, `billing_evidence`, `claim`, `remittance`, `denial`;
- `clinical_note`, `signature`, `amendment`, `audit_event`, `retention_hold`.

Required event fields include `event_id`, `organization_id`, `patient_id`, `care_episode_id`, `event_type`, `occurred_at`, `received_at`, `actor_id`, `source_system`, `device_id`, `protocol_version`, `algorithm_version`, `quality_status`, `correlation_id`, and an encrypted payload. Never use mutable reminder or dashboard state as billing evidence; generate it from the ledger.

Runtime configuration belongs in a secrets manager or deployment environment. Recommended keys include:

```text
APP_ENV
AWS_REGION
DATABASE_URL
EVIDENCE_BUCKET
KMS_KEY_ARN
COGNITO_USER_POOL_ID
COGNITO_CLIENT_ID
CHIME_REGION
NOTIFICATION_PROVIDER
FHIR_BASE_URL
X12_CLEARINGHOUSE_URL
BILLING_RULESET_VERSION
OPENAI_ROUTINE_MODEL
OPENAI_COMPLEX_MODEL
OPENAI_PROJECT_ID
OBSERVABILITY_ENDPOINT
```

Secrets, tokens, connection strings, signing keys, and patient identifiers never enter source control or client-side environment variables.

## Event pipeline

1. Verify patient identity, caregiver authority, coverage information, consent, communication preference, location, and emergency contact.
2. The clinician selects the clinical-only, RPM, or RTM pathway and signs the versioned care plan.
3. Register and qualify the device; train the patient or caregiver; record setup evidence.
4. Assign a baseline and daily plan with explicit safety, supervision, stop, and escalation rules.
5. Capture automatic device transmissions and manual patient events with source timestamps and quality checks.
6. Run on-device vision; transmit derived metrics and permitted evidence; quarantine incomplete or low-quality sessions.
7. Route exceptions, missed readings, symptoms, reminder failures, and safety events to the clinical queue.
8. Conduct and document telemedicine or required real-time communication without double-counting staff time.
9. Create a signed clinical record and a separate billing evidence packet for the monitoring period.
10. Send an approved claim through the clearinghouse; ingest remittance and denial data; update rules only through a reviewed effective-dated release.

## Verification before launch

- Clinical protocol validation with synthetic and supervised pilot cases.
- Unit and property tests for data-day, time, exclusivity, effective-date, and evidence rules.
- Contract tests for devices, FHIR, X12, telehealth, notifications, and clearinghouse adapters.
- End-to-end tests for patient, caregiver, clinical review, failed reminder, offline recovery, emergency stop, claim hold, and amendment flows.
- Accessibility testing against WCAG 2.1 AA with keyboard, screen reader, zoom, captions, large targets, and reduced-motion behavior.
- Security threat modeling, automated dependency and infrastructure scanning, penetration testing, access review, backup restore, audit alert, and incident-response exercises.
- Parallel billing validation against manually prepared records before enabling claim generation.
- Production dashboards for ingestion latency, missing data, low-quality sessions, reminder delivery, queue aging, signed-note lag, billing holds, denials, availability, and backup health.

## Scale plan

- **Pilot:** one office, synthetic data followed by a small supervised cohort; claims remain manual.
- **Controlled launch:** production AWS account, BAAs, validated devices, one payer/jurisdiction, parallel billing checks and named clinical coverage.
- **Multi-office:** organization isolation, payer-specific rules, autoscaling workers, data warehouse exports, disaster recovery and formal change control.
- **National expansion:** state telehealth/licensure matrix, MAC and payer policy matrix, device fleet operations, independent security assessment, clinical performance monitoring and regulatory review.
