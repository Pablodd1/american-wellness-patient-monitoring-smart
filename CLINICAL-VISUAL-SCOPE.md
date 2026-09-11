# Clinical visual-assessment scope — September 11, 2026

Status: product and validation scope for clinician-supervised neurological monitoring. Current face, hand and body code provides experimental local landmark/framing evidence only.

## Defensible workflow

Use computer vision as a capture, quality-control and measurement-assistance layer:

**approved task → local landmarks and deterministic measurements → independent evidence/quality checks → trained clinician scores the validated assessment → clinician approves any plan**

SARA is a trained-clinician coordination instrument. Remote studies support clinician-led video assessment, but they do not validate autonomous webcam scoring. SARAhome evaluated remotely recordable gait, stance, speech, nose-finger and fast-alternating-hand items using trained raters; a telehealth SARA study used a licensed physical therapist and had important exclusions. [Original SARA validation](https://pubmed.ncbi.nlm.nih.gov/16769946/) · [SARAhome](https://movementdisorders.onlinelibrary.wiley.com/doi/10.1002/mds.28478) · [Telehealth SARA](https://academic.oup.com/ptj/article/104/3/pzad166/7458944)

## What the clinician may evaluate remotely

| Domain                | Approved source task                                                   | Candidate objective evidence                                                                                | Clinician responsibility                                               |
| --------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Face/mouth and speech | SARA speech or SLP-assigned speech/oral-motor task                     | face present/framed, visible lip/jaw trajectories, task duration and separately validated acoustic features | dysarthria/oral-motor interpretation, intelligibility and item score   |
| Hands and upper limb  | SARA nose-finger or fast alternating hands; clinician-defined reaching | task time, repetitions, pauses, regularity, visible 2D trajectory and quality/missingness                   | dysmetria, tremor, decomposition, dysdiadochokinesia and item score    |
| Seated body           | clinician-defined sitting or supported task                            | support use, visible task phase/time, torso trajectory candidates and acquisition quality                   | trunk ataxia, strength, tone, sensation, safety and score              |
| Gait and stance       | SARA gait/stance, 10MWT or TUG with approved setup                     | total time, measured-distance speed, cadence, step/turn counts and experimental trajectory features         | fitness to perform, guarding, fall risk, grading and meaningful change |

For 10MWT, keep one approved distance and timing convention and compute speed only from measured distance/time. For TUG, preserve the chair, 3 m route, turn, return, sitting, aid and assistance. TUG alone must not determine fall risk. [10MWT guideline](https://pmc.ncbi.nlm.nih.gov/articles/PMC6023606/) · [Original TUG study](https://pubmed.ncbi.nlm.nih.gov/1991946/) · [APTA TUG guidance](https://www.apta.org/patient-care/evidence-based-practice-resources/test-measures/timed-up-and-go-test-tug)

Face tracking must not be used to infer cognition, emotion, pain, adherence, diagnosis or emergency state. Ordinary webcam video cannot determine swallow safety or aspiration; ASHA notes that silent aspiration may lack visible signs and instrumental assessment is needed to visualize relevant physiology. [ASHA adult dysphagia guidance](https://www.asha.org/practice-portal/clinical-topics/adult-dysphagia/) · [ASHA dysarthria guidance](https://www.asha.org/Practice-Portal/Clinical-Topics/Dysarthria-in-Adults/)

## Safety and failure-to-measure

The clinician assigns the exact task, variant, required live supervision/guarding, caregiver role, allowed aid/assistance, footwear, chair/walkway/camera setup and stop conditions. Caregiver presence alone does not establish that a standing or walking task is safe.

Mark a trial invalid, skipped or pending review when framing is incomplete; more than one person creates identity ambiguity; a caregiver, furniture, clothing or mobility aid occludes required points; the camera or calibration moves; frame rate/light/audio is inadequate; the aid or assistance changes; helper contact, interruption or near-fall occurs; instructions cannot be followed; or the task/variant is not approved. Missing measurements remain missing, never zero.

## Clinician-assigned treatment support

The patient application may guide and monitor an exercise already assigned by a neurologist, PT, OT or SLP, including seated reaching, alternating hand practice, supported trunk control, clinician-approved sit-to-stand, supported walking/turning, prescribed strength/aerobic/ADL practice or SLP-assigned pacing and articulation work.

Every exercise record needs the assigning clinician, protocol/version, effective dates, demonstration, setup, dose, rest, supervision, permitted aid, precautions, stop rules and next review. Vision may assist with framing, visible repetitions and timing after validation. It cannot choose the treatment, increase difficulty, change dose, clear a hold or claim NAD+/medication efficacy. A multicenter rehabilitation trial supports individualized, goal-directed rehabilitation while also reporting fatigue, pain and falls as frequent adverse events, reinforcing the need for clinician assignment and safety tracking. [Goal-directed rehabilitation trial](https://pubmed.ncbi.nlm.nih.gov/39520242/)

Use repeated compatible observations and display numerical change with acquisition conditions and uncertainty. Never infer causation from a single before/after session.
