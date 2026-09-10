# Clinical intelligence and computer-vision validation plan

## Safety position

American Wellness Patient Monitoring Smart will not call an AI system a doctor or specialist. The system can measure, organize, compare, explain, and flag. A licensed clinician remains responsible for diagnosis, medical necessity, treatment, escalation, interpretation of change, and signed documentation.

Two AI agents can reduce some errors, but agreement between them is not clinical truth. They may share training biases or misunderstand the same input. The design therefore combines independent AI review with deterministic checks, specialist reference ratings, prospective studies, auditability, and human adjudication.

## Multidisciplinary clinical team

The knowledge and validation program requires named participation from:

- a neurologist with movement-disorder or ataxia expertise;
- a neurological physical therapist for gait, balance, transfers, falls and exercise safety;
- an occupational therapist for upper-limb, hand and daily-function tasks;
- a speech-language pathologist for dysarthria, oral-motor and swallowing scope;
- a neuropsychologist or similarly qualified clinician for cognitive assessments;
- a clinical informaticist and biostatistician;
- quality/regulatory, privacy/security and Medicare coding specialists; and
- patient and caregiver representatives for usability and burden.

Each clinical rater follows a task manual, training cases, certification threshold, periodic recalibration, and inter-rater reliability monitoring. Difficult cases receive blinded double rating and specialist adjudication.

## Versioned clinical knowledge releases

The agents retrieve from an approved knowledge collection instead of relying on model memory. Each `knowledge_release` records sources, citations, retrieval date, intended condition, population, task, exclusions, reviewer credentials, approval, effective date, expiry, and superseded versions.

Approved source classes are:

1. the signed office protocol and its amendments;
2. official regulatory and payer guidance;
3. validated scale manuals and licensing terms;
4. specialty-society guidelines and consensus statements;
5. peer-reviewed validation and natural-history studies; and
6. approved device labeling and technical documentation.

Unreviewed web pages, model recollection, marketing claims, and patient-generated social content cannot become clinical knowledge automatically.

## What computer vision may observe

The first ataxia-focused feature dictionary should be limited to observable, task-specific signals:

| Domain | Candidate observable signals | Clinical comparison | Limits and safety |
|---|---|---|---|
| Gait | walking speed, step/stride timing, step width, lateral variability, trunk sway, turning time and extra steps | specialist-rated gait task, 10-meter walk, Timed Up and Go and approved SARA elements | caregiver/live supervision when required; stop on instability, obstruction or frame loss |
| Stance and sitting | base of support, trunk displacement, sway proxy, support use and task duration | specialist-rated stance/sitting task and approved SARA elements | phone video is not a force plate; no unsupported balance challenge |
| Upper limb | finger trajectory, endpoint error proxy, movement time, path smoothness and oscillation | finger chase, finger-to-nose and clinician reference measurements | depth ambiguity and occlusion must produce failure or uncertainty, not a guessed result |
| Alternating hands | cycle rate, amplitude consistency, missed reversals and rhythm variability | fast alternating hand movement rating | affected side and camera orientation must be explicit |
| Heel-shin or lower limb | trajectory, task completion, interruptions and visible deviation | specialist rating of the same approved task | seated/supine setup and full-limb framing required |
| Face and speech | visible mouth-range and symmetry candidates; speech rate, pauses and acoustic features in a separate audio model | SLP-approved oral-motor or dysarthria protocol | do not infer cognition or emotion; no swallow/aspiration determination from ordinary video |
| Safety and quality | person count, whole-body framing, occlusion, lighting, camera motion, assistive-device use and caregiver presence | acquisition protocol | low quality blocks interpretation and creates a recollection or live-review task |

The application must not infer cognitive impairment, psychiatric condition, emotional state, pain credibility, motivation, truthfulness, or medication adherence from face, voice, or movement. Those require validated instruments, patient/caregiver reports, and qualified clinical evaluation.

## Dual-agent workflow

### Agent A — evidence-grounded clinical synthesis

Input: signed task definition, structured measurements, acquisition quality, necessary patient context, prior comparable results, patient report, and retrieved approved knowledge passages.

Output schema:

```json
{
  "observations": [],
  "comparison_to_baseline": [],
  "evidence_ids": [],
  "knowledge_citations": [],
  "missing_data": [],
  "quality_limitations": [],
  "red_flags": [],
  "uncertainty": "low|moderate|high",
  "prohibited_conclusions_avoided": true
}
```

### Agent B — independent verifier and critic

Agent B completes an independent structured reading before seeing Agent A. After its independent result is frozen, it compares the outputs and returns supported agreements, disagreements, unsupported claims, overlooked red flags, missing evidence, source conflicts, and the required review level.

The comparator applies deterministic rules:

- missing or invalid citations block approval;
- low acquisition quality blocks clinical comparison;
- prohibited cognitive, emotional, diagnostic, causal, or treatment claims block approval;
- clinically meaningful disagreement routes to specialist adjudication;
- new or severe safety signals route to the office’s urgent escalation workflow;
- agent agreement never auto-signs a clinical note or claim.

## Reference labels and dataset design

- Define one intended use and one patient population before dataset collection.
- Use the exact patient tasks, camera placements, assistive devices, instructions and supervision conditions expected in practice.
- Include the intended range of diagnosis/subtype, severity, age, sex, body size, skin tone, mobility aids, caregiver help, clothing, home environment, phone hardware, network quality and lighting.
- Keep all sessions from one patient in only one of training, validation or test partitions.
- Reserve a locked external test set from clinical sites that did not contribute training data.
- Use two trained clinical raters for a representative subset, measure inter-rater reliability and adjudicate disagreements without showing the model output.
- Preserve negative and failure cases: occlusion, unsafe setup, multiple people, interrupted gait, falls/near falls, fatigue, network loss and incorrect task performance.
- Record dataset lineage, consent, permitted use, annotation version, exclusions, missingness and every transformation.

## Accuracy and safety endpoints

Report confidence intervals and pre-specified acceptance thresholds for:

- acquisition success and failure-to-measure rate;
- landmark accuracy or agreement against an appropriate reference system;
- task/event sensitivity, specificity, precision, recall and F1;
- continuous measurement error using MAE/RMSE and Bland–Altman bias/limits of agreement;
- reliability using ICC for continuous measures and weighted kappa for ordinal ratings;
- test-retest and inter-rater reliability;
- red-flag sensitivity and false-alert rate;
- calibration and uncertainty coverage;
- subgroup performance and worst-group results;
- clinician override, disagreement and unsafe-recommendation rates;
- patient/caregiver task completion, burden and adverse events; and
- clinician-only versus clinician-with-AI accuracy, time, confidence and automation-bias errors.

Do not choose a sample size from a generic rule. A biostatistician calculates it from the primary endpoint, expected error or sensitivity, confidence interval width, prevalence, repeated measures and subgroup objectives.

## Staged medical-grade evaluation

1. **Analytical verification:** controlled videos, reference motion measurements, deterministic unit tests, repeatability and device/environment stress tests.
2. **Retrospective clinical validation:** locked patient-level external set, blinded specialist reference ratings, pre-specified analysis and subgroup/failure reporting.
3. **Prospective silent mode:** collect data in the intended workflow while clinicians remain blinded to AI output; measure generalization, workflow failures and drift without affecting care.
4. **Early live clinical evaluation:** limited sites and trained users, human factors, overrides, safety events and workflow utility reported using DECIDE-AI principles.
5. **Comparative prospective study:** if the intended use affects decisions or outcomes, prospectively register the protocol and use SPIRIT-AI/CONSORT-AI reporting as applicable.
6. **Regulatory and local acceptance:** determine whether each software function is a medical device or CDS function, complete required submissions/quality controls, and validate the released configuration at each site.
7. **Post-deployment monitoring:** drift, subgroup failures, overrides, complaints, adverse events, new devices, knowledge changes and retraining/change-control risks.

## Initial ataxia evidence base

- Schmitz-Hübsch et al., the original SARA development study, established an eight-item clinician-rated scale and reported strong inter-rater and test-retest reliability in its study population.
- Camera studies have explored objective gait, nose-finger and other ataxia features, including step width, speed, stability, smoothness and truncal sway. These support feasibility and feature selection; they do not validate this product, camera setup, population or intended use.
- FDA/IMDRF guidance requires representative intended-use data, independent test sets, clinically relevant testing, human-AI team evaluation, transparency and lifecycle monitoring.

### Primary references

- [FDA/IMDRF Good Machine Learning Practice](https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles)
- [FDA transparency principles for ML-enabled medical devices](https://www.fda.gov/medical-devices/software-medical-device-samd/transparency-machine-learning-enabled-medical-devices-guiding-principles)
- [IMDRF SaMD clinical evaluation](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation)
- [FDA device software and mobile applications](https://www.fda.gov/medical-devices/digital-health-center-excellence/device-software-functions-including-mobile-medical-applications)
- [Original SARA development and validation](https://pubmed.ncbi.nlm.nih.gov/16769946/)
- [Camera-based SARA gait and nose-finger assessment study](https://pubmed.ncbi.nlm.nih.gov/32218767/)
- [Auto-Gait multi-site computer-vision study](https://pubmed.ncbi.nlm.nih.gov/39558922/)
- [Digital motor biomarkers using RGB-depth motion analysis](https://pubmed.ncbi.nlm.nih.gov/37721679/)
- [DECIDE-AI early clinical evaluation guideline](https://www.bmj.com/content/377/bmj-2022-070904)
- [SPIRIT-AI reporting guideline](https://www.equator-network.org/reporting-guidelines/spirit-artificial-intelligence/)

