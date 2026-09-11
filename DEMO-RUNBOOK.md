# Demo walkthrough — American Wellness Patient Monitoring Smart

This is the historical walkthrough for the earlier prototype. The current local MVP uses the three-surface walkthrough in [MVP-DEMO.md](./MVP-DEMO.md). The published site may still show the older version until explicitly deployed. Use synthetic information only.

1. Select the ataxia, mobility or cognitive-support illustrative care profile. Explain that these are workflow examples, not prescriptions or validated disease classifiers.
2. Check caregiver, framing and demo-consent boxes. Play sample session to animate the seated illustration and count simulated repetitions. Read instructions provides optional browser speech output.
3. Optional: enable microphone preview and accept the browser permission. The local sound-level meter responds to sound. It does not transcribe, record, diagnose pain or contact anyone. Denied permission leaves all manual controls usable. Hiding the page or leaving the demo shuts down media tracks.
4. Stop for discomfort, or use presenter controls to inject a simulated “ouch / stop” event. Playback pauses and the shared office activity record receives the event. Resume is held; use Reset demo for a fresh walkthrough.
5. Play another sample, then run evidence checks. Expand both retrieval collections. Normal checks require clinician review. Turn on disagreement or poor quality to demonstrate a hold.
6. Save a demonstration appointment. Choose SMS or Email, check channel consent, and simulate delivery. Opt-out disables sending. Inject delivery failure to create a staff-follow-up event. These are synchronous simulations, not a background scheduler or actual delivery receipts.
7. Preview the waiting room and emergency flow. Both are simulated. The emergency button never dials 911, sends a text, or represents that responders were notified.
8. Read the shared event log and reset. The demo state is in React memory and disappears on reload. Real identity, PHI persistence, live vision, speech recognition, model calls, clinical sign-off, telemedicine, reminders and emergency communications are not connected.

## Implemented versus specified

Implemented: responsive demo UI, condition-dependent fixture selection, safety-state controls, illustrative animation/counts, optional local microphone level, browser spoken instructions, deterministic dual-corpus retrieval with scope/expiry filters, two scripted review fixtures, disagreement holds, appointment/reminder simulations and shared event log.

Specified for production: server-authorized hybrid RAG, reranking, independent LLM providers/runs, validated vision/audio models, signed evidence storage, secure media, delivery webhooks, retry queues, verified contacts and location, staffed escalations and emergency-call provider integration.

## Verification

Run `node --test tests/demo-engine.test.mjs`, `npx tsc --noEmit`, and `npm run build`. Automated tests cover patient/organization isolation, expired sources, corpus separation, empty retrieval, disagreement/quality holds, reminder consent/opt-out and safety pause. Clinical accuracy and browser/device/media compatibility remain separate pilot acceptance tests; successful compilation does not establish medical validation.
