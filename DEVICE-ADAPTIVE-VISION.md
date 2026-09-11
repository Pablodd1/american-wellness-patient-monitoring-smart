# Device-adaptive camera and vision plan

Status: implementation plan for the engineering demonstration. The video-frame-callback scheduler, labeled timer fallback, per-frame worker inference timing, callback cancellation, and browser-presented-frame-gap provenance described below are implemented in the current working tree. Camera negotiation, live profile benchmark/lock, structured failure records, and challenger models remain planned. This does not establish clinical accuracy, a medical-device determination, Medicare qualification, or a production privacy/security release.

Implemented in the current demonstration: a camera-free browser capability screen; one generated-frame warm-up plus three timed generated frames for each pinned hand, face and pose engine; deterministic standard/reduced/manual engineering recommendations; versioned JSON export; a permissive ideal 1280 × 720 at 30 fps camera request whose actual delivered settings are recorded; frame-callback scheduling with a labeled timer fallback; and local worker-inference timing. Camera selection, live-camera benchmarking and baseline profile locking remain the next slice.

## Decision

Keep the current MediaPipe hand, face, and pose landmarkers as the first browser engine. Add a small capability, camera-selection, live-benchmark, and profile-lock layer around them before adding another model runtime.

This is the lowest-cost path because the current application already has the right core boundaries:

- pinned same-origin model/WASM assets with SHA-256 verification;
- one frame in flight and no inference backlog;
- inference in module workers so synchronous MediaPipe calls do not block the interface;
- deterministic measurement and acquisition-quality code separated from landmark detection;
- bounded derived evidence rather than raw video retention;
- explicit start/stop, page-hidden cleanup, failed-measurement behavior, and manual completion; and
- model, algorithm, protocol, camera label, actual resolution, facing mode, frame-rate setting, and acquisition results in the exported evidence.

The next release should adapt **capture resolution and sampling rate** to a tested browser/camera configuration. It must not silently change landmark model, clinical task, feature formula, or thresholds. Select the highest pre-approved profile the device can sustain during setup, save that profile with the baseline, and use it for every comparable follow-up. A camera, browser, model, or profile change creates a comparability hold and may require a new baseline.

No general webcam or open model is “medical grade” by itself. The intended task, patient population, camera setup, model, feature calculation, failure behavior, and clinician workflow become a validated system only after representative testing against the specialist reference method.

## Current implementation audit

| Area                | What the code does now                                                                                                      | Gap to close                                                                                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Camera request      | `app/care-workspace.tsx` asks for `{ facingMode: 'user' }`                                                                  | It does not request an ideal size/rate, inspect supported constraints/capabilities, let the user select among cameras, or distinguish virtual cameras from physical ones.      |
| Negotiated settings | Reads width, height, and frame rate after permission                                                                        | Evidence omits requested constraints, aspect/resize mode, browser feature path, device configuration ID, orientation, and a setup-profile decision.                            |
| Frame scheduling    | Prefers `requestVideoFrameCallback`; labels and retains the 100 ms hand/200 ms face-body `currentTime` timer fallback       | The current callback count describes browser-presented frames between sampled callbacks. It includes intentional rate limiting/inference time and is not a camera-drop metric. |
| Runtime             | MediaPipe Tasks Vision 1.0.1 with CPU delegate in dedicated workers; each returned sample records worker inference duration | No live-camera benchmark, delegate/runtime decision, warm-up separation for observation timings, or thermal-duration check.                                                    |
| Model selection     | Fixed Hand float16 v1, Face float16 v1, and Pose Lite float16 v1                                                            | This is consistent, which is good. There is no versioned policy that locks the selected model/profile to a patient baseline.                                                   |
| Quality             | Rejects multiple/missing/cropped/small detections and low pose visibility                                                   | It does not measure basic acquisition conditions such as luma clipping, blur, camera motion, or orientation change. These must remain acquisition checks, not health scores.   |
| Engine check        | Loads each pinned model and checks a generated blank frame                                                                  | It proves integration and expected no-detection behavior only. It does not test a real camera, throughput, accuracy, quality, or device stability.                             |
| Failure             | Times out or returns to the manual check-in                                                                                 | The failure reason is user-facing but not yet a structured `failure_to_measure` record with stage, code, attempted profile, and corrective action.                             |

## Proposed pipeline

```mermaid
flowchart LR
  A[Secure-context and API check] --> B{Camera API available?}
  B -- no --> M[Manual check-in or staffed video visit]
  B -- yes --> C[Permission and camera chooser]
  C --> D[Request ideal constraints]
  D --> E[Read actual settings and capabilities]
  E --> F[Live setup and framing check]
  F --> G[Warm-up plus short inference benchmark]
  G --> H{Approved profile sustained?}
  H -- no --> M
  H -- yes --> I[Lock profile to baseline]
  I --> J[Task-specific local landmark worker]
  J --> K[Deterministic quality and feature code]
  K --> L{Quality and provenance complete?}
  L -- no --> N[Failure to measure and clinician queue]
  L -- yes --> O[Derived evidence and clinician review]
```

### 1. Static browser gate

Create `lib/vision/capabilities.ts` with one pure, testable collector. Check:

- `window.isSecureContext`, `navigator.mediaDevices?.getUserMedia`, and `navigator.mediaDevices?.getSupportedConstraints()`;
- `Worker`, `WebAssembly`, `crypto.subtle`, and `createImageBitmap`;
- `OffscreenCanvas` for the camera-free engine check;
- `HTMLVideoElement.prototype.requestVideoFrameCallback` and `cancelVideoFrameCallback`;
- WebAssembly SIMD with a tiny inline validation module or the Apache-2.0 [`wasm-feature-detect`](https://github.com/GoogleChromeLabs/wasm-feature-detect) package; and
- `navigator.gpu` only as an experimental runtime flag. WebGPU has limited cross-browser availability and cannot be the default patient requirement.

Do not infer performance from device brand, user-agent string, CPU count, or memory alone. These can inform troubleshooting, but the live benchmark makes the decision.

### 2. Camera negotiation and selection

Start with permissive ideals so a lower-capability camera still opens:

```ts
const requested: MediaStreamConstraints = {
  audio: false,
  video: {
    facingMode: { ideal: protocol.facingMode },
    width: { ideal: profile.width },
    height: { ideal: profile.height },
    frameRate: { ideal: profile.cameraFps, max: profile.cameraFps },
    aspectRatio: { ideal: profile.aspectRatio },
  },
};
```

After permission, call `enumerateDevices()` so labels are available and show a large, simple camera chooser when more than one `videoinput` exists. A caregiver should be able to choose the built-in/front, rear, or attached webcam and see a preview before benchmarking. Re-open with the selected `deviceId` and apply only supported constraints. Treat `OverconstrainedError`, track `ended`, dimension changes, and camera switching as explicit failure codes.

Read actual values from `track.getSettings()` after opening and again at observation start/end. `getCapabilities()` describes ranges, not what the browser actually chose. Persist only clinically relevant normalized settings. The Media Capture specification identifies device/capability information as a fingerprinting surface, so do not retain raw `deviceId`, `groupId`, or a full high-entropy capability dump. In production, map an origin-scoped device choice to a random server-side `cameraConfigurationId` after authentication and consent.

Camera effects cannot be reliably detected on every OS/browser. Keep the caregiver confirmation that Center Stage/auto-framing, background blur, filters, automatic lens switching, and digital zoom are off. Where a browser exposes a relevant setting, record it; absence of the property does not prove the effect is disabled.

### 3. Declarative acquisition profiles

Add `lib/vision/profiles.ts`. The values below are starting engineering profiles; clinical/quality owners must approve thresholds before a validation study.

| Profile            | Camera request             | Submitted sample rate      | Current engines                         | Use                                                                                                                  |
| ------------------ | -------------------------- | -------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `manual-v1`        | None                       | None                       | None                                    | Permission denied, unsupported browser, failed integrity/load, failed quality, or insufficient sustained throughput. |
| `local-2d-480-v1`  | Ideal 640 × 480 at 24 fps  | Hand 5 Hz; face/body 4 Hz  | Current MediaPipe Hand/Face/Pose Lite   | Compatibility pilot only; its baseline and follow-ups form a separate measurement stratum.                           |
| `local-2d-720-v1`  | Ideal 1280 × 720 at 30 fps | Hand 10 Hz; face/body 5 Hz | Current MediaPipe Hand/Face/Pose Lite   | Preferred fixed-camera pilot profile.                                                                                |
| `research-body-v1` | Protocol-specific          | Benchmark-defined          | A challenger such as MoveNet or RTMPose | Offline/silent comparison only until licensing, intended-use validation, and release approval are complete.          |

The policy chooses a profile only from measured output. A practical initial performance rule is: after warm-up, at least 30 successful inferences; no worker error; p95 inference round-trip below 70% of the chosen sample interval; no dimensions/orientation change; and a pre-specified maximum gap/error rate. These are engineering guardrails, not clinical performance limits, and should remain versioned configuration rather than scattered constants.

Adaptive sampling may prevent device overheating, but it changes temporal resolution. Save effective sampled rate and gaps, and never calculate a high-frequency endpoint such as tremor from a profile that was not designed and validated for it.

### 4. Frame scheduler and benchmark

The current tracking components now implement the bounded scheduler/timing slice directly. A shared utility can follow when another capture mode needs it:

1. **Implemented:** prefer `requestVideoFrameCallback` and retain cumulative `presentedFrames` metadata.
2. **Implemented:** keep one frame in flight; the next callback is requested only after the worker result.
3. **Implemented for the current fixed protocol:** cap hand submissions at 10 Hz and face/body submissions at 5 Hz.
4. **Implemented:** use and label `timer-currentTime-v1` when video-frame callbacks/cancellation are unavailable.
5. **Implemented:** each worker times its synchronous `detectForVideo()` call and returns `inferenceMs` with the source timestamp and presented-frame value.
6. **Planned for the live setup benchmark:** exclude warm-up and record model initialization independently.
7. **Partly implemented:** observations retain per-frame inference duration, median/p95 timing, sample gaps, scheduler and browser-presented-frame gaps. Submitted/error counters and a live benchmark decision remain planned. The browser-presented-frame gap count includes intentionally unsampled frames and is not a camera-hardware drop count.

Benchmark mode should have two distinct tests:

- **Camera-free integration:** retain the current blank-frame test for model load/integrity.
- **Live setup benchmark:** five to ten seconds of the actual selected camera with no frame retention. It checks negotiated settings, local throughput, frame delivery, and current framing. It still does not test landmark accuracy.

The engineering harness should also replay versioned, consented or synthetic reference clips with expected landmark/quality outputs in CI. Use actual target phones, iPads, Windows laptops, Macs, browsers, orientations, and camera types for device acceptance; browser emulation alone cannot validate camera behavior.

The application does not upload raw camera frames, and the current MediaPipe documentation states that input processing happens on-device. That is narrower than a claim that the whole dependency is fully local/offline: the [MediaPipe APIs Terms of Service](https://developers.google.com/edge/mediapipe/legal/tos) also describes update contacts and performance/utilization telemetry. Production release gates must include exact browser network-egress tests, an approved and tested Content Security Policy, operation with external connections blocked, and privacy notice/consent review.

### 5. Evidence contract

Extend `HandEvidence` and `FaceBodyEvidence` through one common `VisionProvenanceV1` object:

```ts
type VisionProvenanceV1 = {
  schemaVersion: 'vision-provenance-v1';
  cameraConfigurationId: string;
  cameraLabel: string;
  requested: { width: number; height: number; cameraFps: number };
  actual: {
    width: number;
    height: number;
    frameRate: number | null;
    facingMode: string | null;
    aspectRatio: number | null;
    resizeMode: string | null;
  };
  orientation: 'landscape' | 'portrait' | 'unknown';
  acquisitionProfileId: string;
  profileDecisionVersion: string;
  frameScheduler: 'video-frame-callback-v1' | 'timer-currentTime-v1';
  runtime: string;
  delegate: 'CPU' | 'GPU';
  modelId: string;
  modelSha256: string;
  algorithmVersion: string;
  protocolVersion: string;
  benchmark: {
    initMs: number;
    warmupFrames: number;
    submitted: number;
    returned: number;
    errors: number;
    p50InferenceMs: number | null;
    p95InferenceMs: number | null;
    presentedFrameGaps: number | null;
  };
  effectsDisabledConfirmed: boolean;
};
```

Record a structured failure instead of inventing zero or a poor health score:

```ts
type VisionFailureV1 = {
  schemaVersion: 'vision-failure-v1';
  stage:
    | 'capability'
    | 'permission'
    | 'camera'
    | 'model'
    | 'benchmark'
    | 'quality'
    | 'interrupted';
  code: string;
  attemptedProfileId: string | null;
  occurredAt: string;
  correctiveAction:
    'retry_setup' | 'manual_check_in' | 'staffed_visit' | 'clinician_review';
};
```

If the current camera configuration differs from the configuration used for baseline, finish safely, save the mismatch, and route the record for clinician decision. Do not automatically normalize scores between cameras or model tiers.

### 6. Safe user flow

The patient/caregiver screen should show one decision at a time:

1. **Check this camera** — no clinical task begins.
2. Select the camera if more than one is present.
3. Confirm the device is fixed and camera effects are off.
4. Follow large framing prompts; permit one guided retry.
5. Show either **Camera ready for this check-in** or **Continue without camera**.

Permission denial, low performance, poor framing, network loss after model load, device interruption, and model errors must leave self-report and the stop/help controls usable. For assigned movement assessments, the alternative is a clinician-approved manual measure or staffed video visit. The browser must never infer diagnosis, pain, cognition, emotion, swallowing safety, fall risk, medication response, or an emergency from camera appearance.

## Open-source options to benchmark

| Project                                                                                                             | Best fit here                                                                                                         | License finding                                                                                                                                                                                                         | Decision                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Google MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe/tree/master/mediapipe/tasks/web/vision) | Separate hand, face, and 33-point pose landmarks in-browser                                                           | Repository/code is Apache-2.0. Keep a release-time record for the exact downloaded model binaries and their applicable terms; a code license should not be assumed to cover every weight artifact without verification. | **Keep as the production-engineering baseline.** It already works in workers in this repo.                                                                                                                                                           |
| [TensorFlow.js pose-detection / MoveNet](https://github.com/tensorflow/tfjs-models/tree/master/pose-detection)      | Fast 17-point single-person body-pose challenger with Lightning and Thunder variants                                  | Repository is Apache-2.0. Confirm and archive the exact model-weight license before redistribution.                                                                                                                     | **Benchmark for body/gait acquisition only.** It does not replace detailed hand or face landmarks.                                                                                                                                                   |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime/tree/main/js/web)                                       | Runtime for an approved ONNX challenger; WASM across major browsers and optional WebGPU on supported Chromium devices | MIT runtime. Every loaded model and training dataset still requires its own license review. The official support matrix shows WASM is broad while WebGPU is not available across iOS/Safari/Firefox.                    | **Use as the second runtime only when a specific challenger wins the offline/device evaluation.** Do not add it as an unused abstraction.                                                                                                            |
| [MMPose / RTMPose](https://github.com/open-mmlab/mmpose)                                                            | Strong research candidate, including ONNX export through MMDeploy                                                     | MMPose code is Apache-2.0, but exact checkpoints can inherit dataset/weight restrictions.                                                                                                                               | **Lab candidate.** Require exact checkpoint, preprocessing, postprocessing, weight license, and representative-task evaluation before bundling.                                                                                                      |
| [InstantHMR](https://github.com/mohamdev/InstantHMR)                                                                | Single-image 70-joint 2D/3D research challenger; current ONNX weight is about 81 MB and still needs a person crop     | Code is Apache-2.0; released weights use Meta's SAM license; RF-DETR and the optional MHR mesh decoder add separate terms.                                                                                              | **Track; do not install.** The announced 4.2M-image update is not yet identified in the public model card, and current temporal stability, mobile-browser and clinical evidence are insufficient. See [the evidence record](INSTANTHMR-TRACKING.md). |
| [OpenCV.js](https://github.com/opencv/opencv)                                                                       | Calibration-board, luma, sharpness, and deterministic image-quality experiments                                       | OpenCV 4.x repository is Apache-2.0.                                                                                                                                                                                    | **Optional benchmark tool.** For the first release, simple Canvas math is smaller for luma/blur/motion gates.                                                                                                                                        |
| [Ultralytics YOLO Pose](https://github.com/ultralytics/ultralytics)                                                 | General person/pose challenger                                                                                        | Repository and models are offered under AGPL-3.0, with an enterprise path for proprietary use. The standard pose head has 17 keypoints.                                                                                 | **Do not make it the default.** It adds license obligations and does not solve detailed hand/face acquisition.                                                                                                                                       |

Recommended combination for the first patient-device test:

- **hands:** current MediaPipe Hand Landmarker;
- **face/mouth-area framing:** current MediaPipe Face Landmarker, without expression, pain, cognition, speech, or swallowing inference;
- **seated body:** current MediaPipe Pose Lite;
- **camera quality:** small deterministic Canvas routines for luma clipping, blur proxy, motion, crop, scale, and person count;
- **runtime:** current local MediaPipe WASM worker on CPU for broad consistency;
- **challenger study:** MoveNet Lightning/Thunder and MediaPipe Pose Full first, then one license-cleared RTMPose ONNX model if the first comparison leaves a meaningful gap;
- **research watch:** keep InstantHMR outside the patient bundle until a frozen released update passes its detector, license, mobile-performance, temporal-stability and representative clinical validation gates; and
- **clinical comparison:** specialist reference ratings and approved timed/standardized assessments, never agreement between two open models as truth.

The [Auto-Gait cerebral-ataxia research repository](https://github.com/ROC-HCI/Automated-Ataxia-Gait) and its [peer-reviewed report](https://pmc.ncbi.nlm.nih.gov/articles/PMC11571898/) are relevant to study design and target-population failure analysis. No license file was found in the repository during this review, so its code and model artifacts must not be copied, bundled or treated as an open-source dependency without written permission and an exact rights review.

## Minimal implementation sequence

### Slice 1 — capability and live benchmark

1. Add `lib/vision/capabilities.ts`, `lib/vision/profiles.ts`, `lib/vision/benchmark.mjs`, and their unit tests.
2. Add ideal camera constraints, actual settings/capabilities, multi-camera selection after permission, and structured camera errors to `app/care-workspace.tsx` or a new focused `app/camera-setup.tsx`.
3. **Partly complete:** both existing workers now return/store per-frame inference duration; live-benchmark warm-up and model-init provenance remain.
4. **Complete:** use `requestVideoFrameCallback` with the current timer as a labeled fallback, cancel pending callbacks on stop, and retain browser-presented-frame-gap provenance.
5. Add a five-to-ten-second live setup benchmark and save the selected profile in page memory/export.
6. Add the common provenance/failure objects and make incomplete profile/camera/benchmark provenance a review hold.

This slice changes no clinical feature formula and adds no second ML dependency.

### Slice 2 — acquisition-quality gates

1. Add deterministic luma, clipping, blur-proxy, motion, orientation, and camera-change checks with synthetic unit fixtures.
2. Add one guided reposition/retry and keep every rejection reason.
3. Test real camera permission denial, camera unplug/switch, page hide, orientation change, dimensions change, slow inference, worker failure, and manual fallback.

### Slice 3 — controlled model bake-off

1. Freeze a reference-video manifest and patient-level evaluation split before comparing models.
2. Compare the current MediaPipe Pose Lite, MediaPipe Pose Full, and MoveNet Lightning/Thunder on the exact target tasks and devices.
3. Add RTMPose through ONNX Runtime Web only if it has a resolved weight license and a pre-specified expected benefit.
4. Measure failure-to-measure, landmark error against annotated reference, endpoint error against specialist/reference measurement, repeatability, subgroup performance, load time, p50/p95 latency, heat/battery behavior, bundle size, and caregiver usability.
5. Keep the winner in silent mode first. A model update creates a new version and validation record; it does not overwrite prior evidence.

## Tests required before patient pilot

- Unit tests for capability normalization, profile selection, percentile/gap calculations, camera/profile mismatch, and structured failure records.
- Browser tests with a deterministic fake video device for permission success/denial, camera selection, frame-callback and timer paths, no frame backlog, stop/hide cleanup, and export provenance.
- Repeat the browser tests in current Chrome, Edge, Safari, and Firefox where supported; mark unsupported feature paths explicitly.
- Physical-device acceptance on at least the intended Windows laptop class, Mac laptop class, Android phone class, iPhone/iPad class, and attached USB webcam. Record browser/OS/camera configuration and do not substitute emulation for this step.
- Ten-minute engineering soak per profile for memory growth, device heat, battery drain, dimension changes, worker stalls, and late-frame behavior. Use the separate clinically approved task duration for validation.
- Representative clinical validation only after the acquisition build passes: independent patient split, specialist reference, repeatability/agreement with confidence intervals, subgroup and failure-to-measure reporting, human-factors testing, and prospective silent mode.

## Primary technical sources

- [W3C Media Capture and Streams](https://www.w3.org/TR/mediacapture-streams/) — constraints, capabilities, actual settings, device lifecycle, and fingerprinting considerations.
- [MDN `getUserMedia`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) and [`getSupportedConstraints`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getSupportedConstraints) — secure-context capture and feature checks.
- [MDN `requestVideoFrameCallback`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback) — frame metadata and `presentedFrames`, with a fallback needed for older clients.
- [Google MediaPipe Hand Landmarker for Web](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js), [Face Landmarker for Web](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js), and [Pose Landmarker for Web](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker/web_js) — synchronous detection calls and the recommendation to use workers for video.
- [MediaPipe APIs Terms of Service](https://developers.google.com/edge/mediapipe/legal/tos) — on-device input-processing statement, permitted update contacts and performance/utilization telemetry, and consent responsibility.
- [ONNX Runtime Web documentation and browser/backend matrix](https://onnxruntime.ai/docs/get-started/with-javascript/web.html) — WASM, WebGPU, WebGL, and WebNN support boundaries.
- [FDA Good Machine Learning Practice](https://www.fda.gov/medical-devices/software-medical-device-samd/good-machine-learning-practice-medical-device-development-guiding-principles) — representative data, reference standards, human factors, monitoring, and change control for an eventual clinical release.
