# Continue on another computer

## Setup

Clone `Pablodd1/american-wellness-patient-monitoring-smart`, or pull `main` in an existing clean checkout. Use Node.js 22.13+ and run:

```sh
npm ci
npm run dev
```

The first start downloads the pinned MediaPipe hand model and copies its runtime assets from the installed package. Internet access is required for initial setup. Model integrity is verified against a fixed SHA-256. Generated `public/vision/` assets, dependencies, build output and secrets are intentionally excluded from Git; the source script recreates the assets.

The local server and records held in a browser page do not transfer through Git. Export any demo evidence you want to keep before closing the original page. No credentials or real patient records are needed to run this demonstration.

## Current implementation

- Main route: About the service, Patient demo, Clinic demo.
- Clinic: synthetic baseline import/approval, enrollment checklist, plan assignment, follow-up comparison, review queue, disposition and JSON exports.
- Patient: accessible step-by-step check-in, caregiver reporting, manual safety stop, optional local camera/microphone.
- Coordination profile: experimental MediaPipe hand observation in a local worker, dimensionless aperture feature, missingness and acquisition-quality analytics. Raw video/audio are not retained or uploaded.
- Clinic engine check loads the real model and processes a blank test frame without camera access. This passed in the original desktop browser; it does not establish hand accuracy.
- Fifteen deterministic tests passed, TypeScript validation passed, and the production build passed before this handoff.
- GitHub source synchronization is separate from hosted website deployment. The latest changes have not been published to the hosted Site.

## Resume here

Read AGENTS.md, MVP-DEMO.md, VISION-MVP.md, RAG-VISION-SAFETY.md and CLINICAL-AI-VALIDATION.md. Preserve the distinction between the implemented demonstration and the target production architecture.

Next priority: test the real camera workflow on target phones, including permission denial, rotation, loading/inference interruptions, manual stop, hidden-page cleanup, battery/thermal behavior and caregiver usability. Then define the first clinician-approved assessment and its reference measurements before adding clinical interpretation or comparing against a baseline.

Model recommendation: MediaPipe for this narrow hand workflow; evaluate YOLO26 later for body/object tasks. Consider self-hosted Qwen3.8-27B as a separate evidence-summary candidate. Neither YOLO nor a cloud LLM is connected. General model benchmarks do not establish medical-grade performance. Do not send PHI to unapproved services or represent scripted AI fixtures as live inference.

Still absent: authenticated patient/caregiver/provider identities, durable shared records, EHR integrations, clinical validation, live dual-model interpretation, outbound notifications and telemedicine. Do not claim clinical, regulatory or billing readiness.
