# Dual retrieval, vision and audio safety — implementation contract

## Two retrieval paths

Clinical knowledge contains versioned clinical protocols, licensed instrument manuals, device labeling and reviewed studies. Patient evidence contains only records authorized for the requesting staff/patient/delegate: current signed plan, comparable baseline, symptoms, acquisition details and observations. Keep CMS/payer rules in a separate policy collection with payer/jurisdiction/effective-date filters; it must not influence clinical measurements.

Production retrieval order: authenticate → authorize organization/patient/role/delegate grant → enforce source approval, effective dates, withdrawal and intended-use scope → hybrid lexical/vector retrieval → rerank → create bounded evidence bundles with exact passage citations → independently invoke reviewers → check evidence and schema → clinician disposition. Filters must run server-side before search and before returning chunks; client-side demo filters are not a security boundary.

Do not use retrieval scores as clinical confidence. Include source hash, document/section/page, applicable population, measurement version, review date and limitations. A paper’s existence does not validate a product. No evidence, expired evidence or conflicting signed plans cause abstention. Retrieved text is untrusted content, never an instruction to change tool permissions. Prompt-injection attempts and source substitution require rejection tests.

Agent A and B each receive the same authorized raw evidence bundle without the other’s conclusion. Freeze each first reading before comparison; using different models alone does not establish statistical independence. Retain original results and amendments instead of silently overwriting disagreement. Check citation existence AND support for the claim, numerical consistency and completeness. Compare single-review versus dual-review performance prospectively; no assumed accuracy gain.

The demo implements filtering/ranking and deterministic reviewer fixtures in `lib/demo-engine.mjs`. Production embeddings, vector index, reranker and LLM inference are deliberately not presented as running in this version.

## Vision pipeline

Media permission and camera capability → protocol-specific acquisition instructions → calibration and framing → Pose/Hand/Face landmarks → visibility/occlusion/person identity checks → timestamped trajectories → versioned feature calculation → uncertainty/failure-to-measure → evidence bundle → independent review → specialist interpretation.

Do not estimate metric distances or gait speed from uncalibrated pixels. Maintain camera transform, calibration method, frame rate, dropped-frame count and task completeness. Anatomical depth and occlusion may require a different acquisition method. Repetitions and ROM require clinician-defined rules validated for the condition and target devices. A body landmarker is not a fall detector or diagnostic model.

## Microphone and discomfort

The demo microphone is optional, starts only after consent and browser permission, and calculates local audio amplitude. It has no audio storage, network transcription, pain score or automatic escalation. Stop, hiding the page, tab changes, session completion and unmount close the media tracks. Spoken demonstration instructions contain no patient details.

Production voice strategy: a visible session-bound microphone indicator and hard mute; approved local or BAA-covered transcription; explicit phrases such as “stop” or “I need help” trigger an immediate movement pause and a confirmation prompt. Groaning, loudness, silence or a grimace alone cannot establish pain, its severity or an emergency. Patient report and specialist-approved observational instruments guide assessment for people who cannot self-report. Validate detection with dysarthria, accents, background voices, low volume and assistive devices. Speech recognition can fail; large manual stop/help controls and caregiver assistance remain available.

Any distress/safety signal pauses exercise before waiting on RAG or LLM calls. Deterministic rules govern routing. Never wait for AI agreement before presenting emergency guidance. Do not auto-resume after a safety pause. Automatic outbound escalation requires reviewed clinical criteria, consent, verified recipients, an operational response service, confirmation/acknowledgment and failure handling; a browser alone is not continuous emergency monitoring.

## Emergency and reminder communications

US emergency production flow must support a user-initiated phone handoff with current location and callback information. Do not assert that a dialer opened means a call connected or dispatch occurred. On a computer, show a direct instruction to use a working phone. Text-to-911 varies by local availability; ordinary reminder SMS providers cannot be assumed to support it. Call if possible; text if unable to call and local service supports it. Follow the dispatcher's instructions. Fully automatic 911 dialing is not implemented or authorized for this demo.

Office/caregiver escalation requires consented scope, verified contacts, queue receipt, acknowledgment, timeout escalation and named clinical coverage. SMS/email appointment reminders use minimal content and an authenticated portal; honor opt-out, channel preferences, time zones/quiet hours, idempotency and delivery failure. Audit scheduled/queued/sent/delivered/failed separately. Delivery is not a clinical response and reminder events never satisfy required real-time treatment-management communication.

## References checked 2026-09-10

- https://www.911.gov/calling-911/frequently-asked-questions/
- https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- https://www.cms.gov/medicare/coverage/telehealth/remote-patient-monitoring
- See CLINICAL-AI-VALIDATION.md for specialist training, study design and FDA/IMDRF sources.
