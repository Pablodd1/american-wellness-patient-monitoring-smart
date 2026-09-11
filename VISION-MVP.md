# Vision and analytics MVP — 2026-09-11

Status: engineering demonstration only; no clinical accuracy claim, no diagnostic interpretation, no new hosted deployment.

## What is implemented

The existing Clinic → baseline approval → assigned coordination plan → Patient workflow now includes optional hand observation. Start the camera explicitly, then select **Start local hand tracking**. Stay seated with caregiver support; no exercise or speed target is prescribed. Other profiles remain manual-only.

MediaPipe Hand Landmarker float16 v1 detects up to two hands so a second detected hand invalidates the one-hand acquisition. The browser worker calculates landmarks; the separate deterministic module calculates projected thumb-to-index aperture divided by palm width. No raw video, audio or landmark trajectories are retained. A bounded derived sample series, timestamps, missingness reasons, acquisition settings, model hash and algorithm version remain in page memory and enter the selected check-in's JSON export. The patient identity is synthetic; these optional device observations are LIVE, not fabricated. Do not use real patient records in this demo.

The clinic evidence view includes sample coverage, sample span, effective sampling rate, gaps over 500 ms, mean/range of aperture and exclusion counts. These are descriptive, frame-weighted engineering summaries. No improvement is inferred and no comparison with the imported clinician-timed baseline is made: methods and protocols are incompatible.

The **Check vision engine (no camera)** button loads the actual model and processes a blank test frame, without camera permission. This tests integration and missing-hand behavior, not hand accuracy. Browser smoke test passed in the desktop in-app browser. Real-camera, phone, permission-denied and patient accuracy tests still require device testing.

## Code architecture

| Layer | Implementation | Boundary |
| --- | --- | --- |
| Consent/readiness and devices | app/care-workspace.tsx | Explicit start, caregiver/readiness, manual stop, page-hidden cleanup |
| Local inference | public/hand-worker.js | Native ES-module worker, same-origin model and WASM, CPU delegate, SHA-256 check |
| Acquisition lifecycle | app/hand-tracking.tsx | Single frame in flight, no backlog, maximum 60 seconds after load, stop terminates worker |
| Deterministic features | lib/hand-metrics.mjs | Aspect-corrected pixel ratios; invalid measurements stay null |
| Provider evidence | HandAnalytics in app/hand-tracking.tsx | Counts, missingness, descriptive summaries and provenance; no AI diagnosis |
| Model assets | scripts/prepare-vision.mjs | Pinned package 1.0.1; model version 1 and fixed SHA-256; npm predev/prebuild prepares ignored assets |
| Interpretation | Not connected | Future server-authorized evidence bundle → blinded reviewers A/B → comparison → clinician |

No model API keys, cloud frame upload, YOLO runtime, LLM API, durable patient database or cross-device synchronization was added. Existing scripted dual-review fixtures are not live model calls.

## Measurement contract

- Protocol `seated-hand-observation-v1`, algorithm `hand-aperture-2d-v1`, effective 2026-09-11.
- Ratio: distance between landmarks 4 and 8 / distance between landmarks 5 and 17, using x×image width and y×image height. Projected and dimensionless, not anatomical ROM or physical distance.
- Basic checks: exactly one detected hand, 21 finite coordinates, every point inside a 3% frame margin, projected palm width at least 4% of the smaller image dimension. These heuristic engineering thresholds are not clinically validated, and do not reliably detect all occlusion.
- Detector/presence/tracking thresholds are 0.7. Handedness scores are NOT measurement accuracy or clinical confidence. Identity and anatomical side are not verified; hand swaps are not detected.
- Coverage denominator is returned sampled frames, not all camera frames. Camera dropped frames are unavailable; gaps are reported separately. A failed/stalled frame is not assigned a zero aperture. No tremor frequency is estimated from this low-rate stream.
- Samples are at most approximately 10 Hz, slower on constrained devices; at most 600 derived samples. Monotonic performance timestamps accompany samples, with UTC observation start/end. Inference and sampling delays are not clinical task-duration measurements.
- Uncalibrated and perspective-sensitive; lighting, rotation, movement blur, skin visibility, assistive devices and occlusion can bias results. Mean and range do not establish function, impairment or treatment response.
- Stop/help synchronously terminates tracking before the session snapshot, then closes device tracks. Finishing, leaving the view, hiding the document and unmount also stop processing; no automatic restart. The hand-only stop leaves the separately enabled camera preview on; **Turn both off** closes devices.

## Model selection decision

1. **Hand tracking now: MediaPipe Hand Landmarker.** Its dedicated 21 landmarks fit the narrow hand workflow, run locally and avoid a per-session inference API charge. This is the most economical implementation choice for the present usability and acquisition study. It is an engineering fit, not evidence of medical validity or regulatory clearance for this intended use. [Google guide](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js).
2. **Body/object tracking later: evaluate YOLO26n-pose and a larger YOLO26 pose candidate on target devices.** YOLO26 is the current Ultralytics family checked on this date. Benchmark accuracy/latency are not medical accuracy; standard body keypoints do not replace detailed finger tracking. Review applicable AGPL/commercial terms before adoption. Not installed for this hand-only slice. [YOLO26](https://docs.ultralytics.com/models/yolo26/) · [Licensing](https://www.ultralytics.com/legal).
3. **Interpretation: a separate, replaceable language/vision-language layer.** Start with evidence-linked structured summaries and approved clinical references, not diagnoses from camera appearance. Do arithmetic in code. Freeze two blinded first readings before comparison, require supported citations and abstention, and retain clinician responsibility. No universally best or medical-grade general model can be selected without the task-specific evaluation set.
4. **Chinese-developed model candidate: self-hosted Qwen3.8-27B.** Evaluate for evaluation-document extraction, multilingual instructions drafted for human review, and structured evidence synthesis. The official open model supports text/image/video input; larger is not automatically better for our task. Qwen3-VL is an older comparison candidate, not the latest Qwen family. [Official model card](https://huggingface.co/Qwen/Qwen3.8-27B).
5. **DeepSeek V4 Flash: non-PHI sandbox candidate, not clinical default.** The official V4 Flash API entered public beta on 2026-07-31; an experimental multimodal Vision variant followed on 2026-08-21. The API alias can change underneath an application; pin/version and revalidate before any clinical deployment. Useful to evaluate development assistance and synthetic evidence summarization. Do not assume its hosted service is approved for US patient records. [Official changelog](https://api-docs.deepseek.com/updates/).

The phrase **medical grade** applies to the released system and its evidence, not to a generic pose or language model. The intended task, hardware, instructions, thresholds and failure behavior must be locked and validated with representative patients against specialist reference measurements. The release also needs documented quality controls, change management, human-factors testing, transparency and the applicable regulatory determination. Buying a larger model does not create that evidence.

The current double-check button demonstrates the control flow at low cost: pass A summarizes only structured evidence; pass B independently checks priority and provenance; a deterministic comparator allows either **held** or **review**. Neither pass can approve, diagnose or infer treatment effect. Production agents must be isolated until both first readings are frozen, use an approved versioned knowledge release and record exact input/output/model provenance.

Nationality is not a proxy for performance or security. For every model review weight provenance, license, hosting region, vendor contracts/BAAs where required, logging/retention, access, update controls, local operating costs and representative task performance. Self-hosting reduces some disclosure risks but does not establish compliance or correctness.

## Gate before clinical use

The responsible clinician must define one intended population, assessment, device/camera setup, supervision and stop protocol; clinical/quality owners must set acceptable error and failure-to-measure thresholds before collecting validation data. Use representative consented participants, independent patient-level test splits, specialist reference measurements, subgroup analysis, repeatability/agreement with confidence intervals, and prospective silent-mode evaluation. Complete regulatory/device and privacy review. For a Medicare RPM pathway, the office must also verify that the selected connected device and data flow satisfy current CMS and payer requirements; phone video alone must not be presented as qualifying RPM data without that determination. Generic benchmarks and a successful demo are insufficient. [FDA good machine learning practice](https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles) · [FDA transparency principles](https://www.fda.gov/medical-devices/software-medical-device-samd/transparency-machine-learning-enabled-medical-devices-guiding-principles) · [CMS remote patient monitoring](https://www.cms.gov/medicare/coverage/telehealth/remote-patient-monitoring).

Engineering verification: tests/hand-metrics.test.mjs covers aspect ratio/resolution, missing/multiple/cropped/invalid/edge-on inputs and coverage denominator. Existing import and safety tests remain applicable. Manual device acceptance must additionally check supported phones, rotation, permission denial, interruption while loading/inferencing, caregiver usability, heat/battery and network loss after assets load.
