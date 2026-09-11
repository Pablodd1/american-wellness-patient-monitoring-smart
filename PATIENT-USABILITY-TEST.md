# Patient and caregiver usability test

Status: synthetic demonstration only. Do not enter protected health information and do not ask a participant to perform a prescribed or unsupported movement.

## Test purpose

Confirm that a patient with motor, vision, hearing or cognitive support needs—or a caregiver acting with them—can start, understand, stop and complete the guided check-in on the standardized patient endpoint. This test measures usability and acquisition behavior. It does not test clinical accuracy, emergency response, Medicare billing eligibility or HIPAA compliance.

## Setup

- Use the exact pilot tablet, browser, operating-system version and weighted stand recorded in the test sheet. Test a phone separately as a fallback configuration.
- Place the tablet in landscape at the protocol-defined height and distance. Turn off Center Stage/auto-framing, Portrait/background blur, visual filters, digital zoom and automatic camera switching.
- Mark the stand and participant positions. Lock the stand, keep its base and every cable outside the task area, and do not allow anyone to hold or move it during acquisition.
- Keep the participant seated with the caregiver or moderator present.
- Open Patient demo and select **Load synthetic test plan**.
- At **Your device check**, run **Check this device (camera stays off)** before any camera observation. Save the patient-browser result with the completed check-in.
- Ask the participant to think aloud. The moderator should not explain a control unless the participant becomes stuck or unsafe.
- If camera testing is included, obtain permission and use only the local preview/experimental hand tracker. Do not record the screen or participant unless separate consent and an approved study process exist.

## Scenarios

1. Complete the flow as the patient with no device permissions.
2. Complete it as the caregiver and confirm the record says Caregiver reported.
3. Enable Larger text, Higher contrast and Read this step; verify every task still works without speech.
4. Decline camera or microphone permission and finish with buttons.
5. If the participant elects to test the camera, first confirm the no-camera device check completed. Try hand, face-framing and seated-body-framing modes one at a time in the fixed landscape position. Confirm that turning devices off ends capture. Do not request expressions, speech, standing or walking.
6. Select Something feels worse. Confirm the device step is skipped, the stop state is clear and no notification or emergency call is implied.
7. During a routine flow, use **Stop · I need help** and confirm it stays available without speech.
8. After completion, answer Easy / Some help / Hard, then open Clinic demo and run the independent double-check.

## Record for each session

- endpoint model, asset ID, operating-system/browser versions and orientation;
- stand model, camera height, patient distance and floor-mark placement;
- selected camera label, resolution, frame rate and whether all camera effects were disabled;
- exported browser capabilities, pinned-engine initialization/round-trip timings and readiness recommendation;
- patient or caregiver role;
- completion or abandonment;
- check-in duration shown in Clinic demo;
- Easy / Some help / Hard response;
- steps requiring moderator help;
- permission errors, accidental taps and unreadable text;
- whether the participant found Stop · I need help without prompting; and
- participant wording about confusing or reassuring moments.

## Demo acceptance criteria

- Every participant can stop without enabling a microphone.
- Denied device permission does not prevent completion.
- A safety answer or stop never starts the device step and always creates a held provider record.
- Caregiver answers are visibly attributed to the caregiver.
- The active step receives keyboard/screen-reader focus after navigation.
- The clinic double-check never displays Approved; safety, disagreement and missing provenance stay held.
- Live camera evidence without a passed patient-browser engine screen stays held; the screen itself never claims camera or clinical accuracy.
- Every captured usability response and duration appears in the selected clinic record and case JSON export.
- Face/body modes only report framing/landmark quality and never label a symptom, emotion, cognition, pain, diagnosis or treatment response.
- Repositioning the stand between repeated sessions stays within the pre-specified acquisition agreement limit, and every failure to measure is retained rather than converted to a clinical result.

Clinical validation requires a separate approved protocol, representative participants, specialist reference measurements, pre-specified endpoints and prospective evaluation as described in [CLINICAL-AI-VALIDATION.md](CLINICAL-AI-VALIDATION.md).
