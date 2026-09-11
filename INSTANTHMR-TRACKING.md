# InstantHMR research watch

**Review date:** 2026-09-11  
**Product decision:** Track the project; do not install or use it in a patient workflow yet.

InstantHMR is a legitimate, technically relevant human-mesh-recovery project. Its currently public model can estimate 70 two-dimensional and body-centred three-dimensional joints from a single person crop. That could eventually help us compare richer body representations in a controlled research study. It is not a medical device, a validated ataxia measure, or evidence that a phone camera can measure clinical change.

## What the screenshot gets right and what remains unverified

| Claim                              | Finding on 2026-09-11                                                                                                                                                                                                                                                                                                                                                                                                                        | Product implication                                                                                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full-body 3D output from one image | **Supported for model output.** The public model card lists 70 2D joints, 70 body-centred 3D joints, camera translation, pose parameters and body-shape parameters from one 224 × 224 crop.                                                                                                                                                                                                                                                  | Useful as a research representation. It does not establish accurate real-world distances or clinical endpoints from an unknown camera.                                             |
| One ONNX model                     | **Partly supported.** The HMR stage is one 80,961,622-byte ONNX file. The end-to-end demo also needs a person bounding box; the repository uses RF-DETR. Dense mesh rendering additionally needs Meta's MHR decoder and assets.                                                                                                                                                                                                              | The real bundle, runtime and license review must include detection and any decoder, not just the ONNX file.                                                                        |
| Runs on a phone                    | **Creator-reported native demonstration; no reproducible mobile release.** The original-release post reports about 150 FPS for the HMR model stage on a Samsung Galaxy S23 using Qualcomm QNN. The repository does not publish the Android/iOS app, QNN artifact, browser integration or end-to-end detector result.                                                                                                                         | Do not add it to the web patient bundle based on a model-only demonstration. Measure the entire pipeline on our supported phones and browsers after a reproducible release exists. |
| Trained on 4.2 million images      | **Plausible plan, imprecise wording and no released update.** Current repository notes describe about 3.7 million active person crops; the planned source counts total roughly 4.2 million crops. Crops are not necessarily unique images. The released model card does not identify its downloadable weight as this update.                                                                                                                 | Wait for an exact released weight, version, hash, deduplicated training-data statement and model card.                                                                             |
| Within 10 mm of state of the art   | **Narrowly supported on one developer-reported aligned metric, not as a general accuracy claim.** The visible 3DPW J14 PA-MPJPE is 41.825 mm versus 33.8 mm reported for SAM 3D Body, an 8.0 mm gap. The corresponding root-relative MPJPE gap is 14.2 mm, and visible EMDB gaps are larger. The announced weight is not tied to a released artifact or independent evaluation. “10mm from SOTA” does not mean 10 mm absolute patient error. | Do not use the broad claim in clinical or patient materials. State the exact metric and protocol in technical material and reproduce it first.                                     |
| Medical grade                      | **Not supported.** The project reports general computer-vision benchmarks; it does not provide validation for cerebral ataxia, our assessment protocol, our cameras, our users or our clinical endpoints.                                                                                                                                                                                                                                    | Medical use requires validation of the complete intended-use system, failure controls, human review and the applicable regulatory determination.                                   |

## What the current public evidence says

The [official repository](https://github.com/mohamdev/InstantHMR) describes a distilled RepViT-based model derived from Meta's SAM 3D Body teacher. At this review, GitHub `main` was observed at commit `d335da45df`, with no tagged release. The only public weights found were the three-commit Hugging Face repository last updated on 2026-04-29; no released weight was found for the September training/benchmark work. The repository reports roughly 5 ms for the HMR stage on an RTX 4070 and about 25 frames per second on an unspecified CPU, while stating that the RF-DETR detector often costs five to ten times more per frame. Those are developer measurements and do not describe a typical patient phone or mobile browser.

The [released model card](https://huggingface.co/momolesang/InstantHMR) exposes `joints_3d` as body-centred coordinates and requires a detector-derived crop and CLIFF conditioning. Camera translation depends on camera and crop assumptions. We must not reinterpret these outputs as calibrated gait speed, distance, stride length or joint range from an uncalibrated webcam.

The repository's [own benchmark notes](https://github.com/mohamdev/InstantHMR/tree/main/benchmark) are useful because they disclose limitations. The visible 3DPW result for the clean baseline is 41.83 mm PA-MPJPE and 69.03 mm MPJPE. That protocol uses projected ground-truth person boxes, so it does not test the RF-DETR-to-InstantHMR pipeline patients would actually run. The notes say the headline alignment metrics hide translation, scale and frame-to-frame jitter; their measured camera-translation acceleration is 21–33 times the ground-truth level. They also document training/test contamination in an older public checkpoint. This is repository-produced evidence rather than independent validation. No InstantHMR paper, independent reproduction, clinical validation, ataxia cohort or medical-device evidence was found. The current evidence is enough to rule out treating the present frame-by-frame model as a stable longitudinal gait measure.

Meta's [SAM 3D Body repository](https://github.com/facebookresearch/sam-3d-body) supports the teacher model's general research basis. It does not validate this distilled model or our clinical use.

## License and privacy finding

- InstantHMR source code is Apache-2.0.
- The released model weights use Meta's SAM license, according to both the repository notice and the model card.
- RF-DETR has its own license and must be reviewed if it remains in the pipeline.
- Dense-mesh use adds Meta MHR code/assets and their terms.
- The current model does not return per-keypoint confidence, so our existing confidence-based quality controls cannot be transferred without a new validated uncertainty method.
- The released ONNX file currently has SHA-256 `f717558094f57d7c9cd084d7981874dbcc3f08e7308501eb98c12844e2cce3b7`. A future 4.2-million-image release must receive a new frozen record.

Legal/product review must approve the exact code, weights, detector and decoder before redistribution. Do not initially retain `shape_params`: they encode identity-related body and head shape and are unnecessary for the proposed acquisition-quality study. Keep processing local and retain only the minimum approved, versioned derived observations.

## Suitable role in American Wellness Patient Monitoring Smart

The first possible role is an **offline research challenger** for richer body landmarks and qualitative 3D visualization. It may help the study team see whether a controlled single-camera view adds useful acquisition information around turns, limb visibility or occlusion. Its whole-body 224 × 224 crop does not replace a dedicated high-detail hand model, and its face anchors do not provide the mouth detail our guided face/mouth acquisition would need. The clinician-approved assessment remains the reference.

It must not produce or influence any of these outputs without separate intended-use validation:

- diagnosis, symptom recognition or ataxia severity;
- SARA or other clinical scale scores;
- fall-risk, emergency, pain, cognition, swallowing or medication-response decisions;
- absolute gait speed, distance, stride length or joint angles from an uncalibrated camera; or
- a patient-facing pass/fail or exercise progression decision.

The current patient app should continue to use the small pinned MediaPipe models for framing and acquisition checks. MoveNet/MediaPipe Pose Full remain the first body comparison because they are closer to the present 2D browser task. RTMPose remains the independent lab candidate. InstantHMR should not be downloaded into the patient bundle or silently loaded from a third-party host.

## Release watch gate

Reopen the decision only when all of the following are available:

1. the announced 4.2-million-image weight is publicly released and explicitly identified;
2. the repository revision, model revision, file hash, model card and full training-data statement are frozen;
3. the exact code, weight, detector and optional decoder licenses pass review;
4. the claimed accuracy has a named dataset, metric, joint convention, crop/detector protocol and full comparison table;
5. a reproducible mobile implementation specifies device, runtime, backend, preprocessing, detector, latency, memory, heat and battery behavior; and
6. an independent evaluation or our pre-registered internal reproduction confirms the relevant findings.

Do not auto-update a production model when the upstream project changes. Every candidate version needs a new provenance and validation record.

## Controlled evaluation after the gate opens

1. Run the frozen model only on synthetic or properly consented validation media in an isolated, self-hosted lab path. Keep raw media outside application logs and analytics.
2. Compare it on the same frames with the pinned MediaPipe baseline, MoveNet/MediaPipe Pose Full, the selected RTMPose checkpoint and specialist/reference measurements. Never average two model results to create truth.
   If MediaPipe supplies the person crop, the results share an upstream dependency and are not independent end to end. Use a separately reviewed detector or a fixed validated capture crop for the independent comparison, and report crop/detector failures separately.
3. Use patient-level held-out splits and representative camera distance, clothing, skin appearance, mobility aids, occlusion, caregiver setup, motion blur and target-condition presentations.
4. Measure failure-to-measure, per-landmark and clinical-endpoint error, repeatability, frame-to-frame jitter, crop and focal-length sensitivity, subgroup performance and disagreement with the specialist reference.
5. Measure the full phone/browser path: download size, cold start, p50/p95 latency, memory, heat, battery, frame loss and recovery. ONNX Runtime Web WASM can be the broad-browser baseline; WebGPU is an optional profile only where supported.
6. Have the clinical and quality owners set acceptance thresholds before results are opened. A low-confidence, poor-quality or disagreeing result stays held for clinician review.
7. If it passes, deploy in prospective silent mode first. It must remain unable to diagnose, approve, change treatment or trigger an emergency action.

## Sources to monitor

- [InstantHMR repository](https://github.com/mohamdev/InstantHMR)
- [InstantHMR benchmark folder](https://github.com/mohamdev/InstantHMR/tree/main/benchmark)
- [InstantHMR dataset pipeline](https://github.com/mohamdev/InstantHMR/tree/main/datasets_pipeline)
- [InstantHMR model card and released weights](https://huggingface.co/momolesang/InstantHMR)
- [Released ONNX file record](https://huggingface.co/momolesang/InstantHMR/blob/main/instanthmr.onnx)
- [Creator's original release and phone-performance post](https://www.linkedin.com/posts/mohamed-adjel-56a011141_computervision-machinelearning-deeplearning-activity-7455212208181039104-C11A)
- [Meta SAM 3D Body](https://github.com/facebookresearch/sam-3d-body)
- [SAM 3D Body CVPR 2026 paper](https://openaccess.thecvf.com/content/CVPR2026/papers/Yang_SAM_3D_Body_Robust_Full-Body_Human_Mesh_Recovery_CVPR_2026_paper.pdf)
- [Meta MHR body decoder](https://github.com/facebookresearch/MHR)
- [ONNX Runtime Web](https://onnxruntime.ai/docs/get-started/with-javascript/web.html)
