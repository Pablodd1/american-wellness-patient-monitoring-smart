'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  recommendVisionProfile,
  REQUIRED_VISION_CAPABILITIES,
  summarizeTimings,
  VISION_READINESS_VERSION,
} from '@/lib/vision-readiness.mjs';

const engines = [
  {
    id: 'hand',
    label: 'Hand Landmarker',
    worker: '/hand-worker.js',
    init: { type: 'init' },
  },
  {
    id: 'face',
    label: 'Face Landmarker',
    worker: '/face-body-worker.js',
    init: { type: 'init', mode: 'face' },
  },
  {
    id: 'body',
    label: 'Pose Landmarker Lite',
    worker: '/face-body-worker.js',
    init: { type: 'init', mode: 'body' },
  },
] as const;

const repositories = [
  {
    state: 'Selected browser baseline',
    name: 'Google MediaPipe Tasks Vision',
    fit: 'Separate 21-point hand, 478-point face and 33-point body landmarkers. Already pinned, self-hosted and running in local workers here.',
    decision:
      'Keep for the first device test. The model is an acquisition component; clinical validity still requires the full workflow study.',
    url: 'https://github.com/google-ai-edge/mediapipe',
  },
  {
    state: 'Independent body challenger',
    name: 'TensorFlow.js MoveNet Thunder',
    fit: 'A different fast 17-point single-person body model for comparison on laptop, phone and tablet.',
    decision:
      'Benchmark in silent mode. Lightning is a possible weak-device fallback only after a fixed device-profile study.',
    url: 'https://github.com/tensorflow/tfjs-models/tree/master/pose-detection',
  },
  {
    state: 'Independent lab validator',
    name: 'OpenMMLab RTMPose + RTMLib',
    fit: 'A separate model family with detailed hand and 26-point body candidates that can run through ONNX.',
    decision:
      'Start offline on consented validation frames. Resolve the exact checkpoint and training-data rights before bundling any weights.',
    url: 'https://github.com/Tau-J/rtmlib',
  },
  {
    state: 'Tracked · offline research only',
    name: 'InstantHMR monocular 3D candidate',
    fit: 'A single-image 70-joint 2D/3D body model distributed as ONNX. Its full demo also needs person detection, and dense mesh rendering needs a separate decoder.',
    decision:
      'Not installed. The incoming 4.2-million-image update and 10 mm gap-to-SOTA claim are not clinical evidence. Do not show depth, stride, body shape, joint angles, scores or treatment response from it.',
    url: 'https://github.com/mohamdev/InstantHMR',
  },
  {
    state: 'Reference workflow',
    name: 'OpenCap Core',
    fit: 'Open multi-camera biomechanics software and a useful research reference for calibrated gait validation.',
    decision:
      'Use to inform the reference study, not as proof that one uncalibrated patient webcam measures biomechanics.',
    url: 'https://github.com/opencap-org/opencap-core',
  },
  {
    state: 'Compatibility comparison only',
    name: 'TensorFlow.js Hand Pose Detection',
    fit: 'Browser hand package with 21 landmarks and MediaPipe or TensorFlow.js runtime choices.',
    decision:
      'Do not use as the independent hand double-check because it shares the MediaPipe Hands model family.',
    url: 'https://github.com/tensorflow/tfjs-models/tree/master/hand-pose-detection',
  },
  {
    state: 'Later research option',
    name: 'MediaPipe Holistic Landmarker',
    fit: 'One newer bundle for face, pose and both hands. It may simplify synchronization but is heavier and shares MediaPipe lineage.',
    decision:
      'Keep outside tomorrow’s test until bundle size, browser support and task accuracy are compared with the separate workers.',
    url: 'https://github.com/google-ai-edge/mediapipe-samples-web/blob/main/src/workers/holistic-landmarker.worker.ts',
  },
] as const;

type TimingSummary = {
  samples: number;
  medianMs: number | null;
  p95Ms: number | null;
  minMs: number | null;
  maxMs: number | null;
};

type EngineResult = {
  id: string;
  label: string;
  ok: boolean;
  model: string;
  runtime: string;
  initMs: number | null;
  blankDetections: number;
  timings: TimingSummary;
  detail: string;
};

type CapabilitySnapshot = {
  checkedAt: string;
  required: Record<string, boolean>;
  optional: {
    offscreenCanvas: boolean;
    webGl2: boolean;
    videoFrameCallback: boolean;
  };
  device: {
    logicalProcessors: number | null;
    memoryGiB: number | null;
    viewport: { width: number; height: number; devicePixelRatio: number };
    cameraConstraintsAdvertised: string[];
    userAgent: string;
  };
};

type Recommendation = {
  id: string;
  label: string;
  detail: string;
  missingCapabilities: string[];
  slowestMedianMs?: number;
  readyForClinicalUse: false;
};

export type VisionReadinessRecord = {
  schemaVersion: typeof VISION_READINESS_VERSION;
  purpose: 'camera-free-browser-engine-screen';
  syntheticInput: 'generated-white-640x480';
  framesPerEngine: { warmup: 1; measured: 3 };
  capabilities: CapabilitySnapshot;
  engines: EngineResult[];
  recommendation: Recommendation;
  limitations: string[];
};

function readCapabilities(): CapabilitySnapshot {
  let webGl2 = false;
  try {
    webGl2 = Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    webGl2 = false;
  }
  const supported = navigator.mediaDevices?.getSupportedConstraints?.() ?? {};
  const extendedNavigator = navigator as Navigator & { deviceMemory?: number };
  return {
    checkedAt: new Date().toISOString(),
    required: {
      secureContext: window.isSecureContext,
      mediaDevices: Boolean(
        navigator.mediaDevices && 'getUserMedia' in navigator.mediaDevices,
      ),
      workers: typeof Worker !== 'undefined',
      webAssembly: typeof WebAssembly !== 'undefined',
      subtleCrypto: Boolean(globalThis.crypto?.subtle),
      imageBitmap: typeof createImageBitmap === 'function',
    },
    optional: {
      offscreenCanvas: typeof OffscreenCanvas !== 'undefined',
      webGl2,
      videoFrameCallback:
        'requestVideoFrameCallback' in HTMLVideoElement.prototype,
    },
    device: {
      logicalProcessors: navigator.hardwareConcurrency || null,
      memoryGiB: extendedNavigator.deviceMemory ?? null,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio,
      },
      cameraConstraintsAdvertised: Object.entries(supported)
        .filter(([, value]) => value)
        .map(([name]) => name)
        .toSorted(),
      userAgent: navigator.userAgent,
    },
  };
}

async function blankFrame() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser cannot create a test image.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return createImageBitmap(canvas);
}

function downloadBenchmark(record: VisionReadinessRecord) {
  const blob = new Blob([JSON.stringify(record, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `vision-readiness-${record.capabilities.checkedAt.replace(/[:.]/g, '-')}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function VisionEngineCheck({
  patient = false,
  onComplete,
}: {
  patient?: boolean;
  onComplete?: (record: VisionReadinessRecord) => void;
}) {
  const [status, setStatus] = useState('Not checked on this browser');
  const [running, setRunning] = useState(false);
  const [record, setRecord] = useState<VisionReadinessRecord | null>(null);
  const worker = useRef<Worker | null>(null);
  const timer = useRef(0);
  const generation = useRef(0);

  useEffect(
    () => () => {
      generation.current++;
      worker.current?.terminate();
      clearTimeout(timer.current);
    },
    [],
  );

  function runEngine(
    engine: (typeof engines)[number],
    ticket: number,
  ): Promise<EngineResult> {
    return new Promise((resolve) => {
      const startedAt = performance.now();
      const roundTrips: number[] = [];
      let initMs: number | null = null;
      let frameSentAt = 0;
      let returnedFrames = 0;
      let blankDetections = 0;
      let model = 'Pinned model';
      let runtime = '@mediapipe/tasks-vision@1.0.1';
      let settled = false;

      const finish = (result: EngineResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer.current);
        worker.current?.terminate();
        worker.current = null;
        resolve(result);
      };

      const fail = (detail: string) =>
        finish({
          id: engine.id,
          label: engine.label,
          ok: false,
          model,
          runtime,
          initMs,
          blankDetections,
          timings: summarizeTimings(roundTrips) as TimingSummary,
          detail,
        });

      const sendFrame = async () => {
        try {
          const bitmap = await blankFrame();
          if (settled || ticket !== generation.current) {
            bitmap.close();
            return;
          }
          frameSentAt = performance.now();
          worker.current?.postMessage(
            { type: 'frame', bitmap, timeMs: frameSentAt },
            [bitmap],
          );
        } catch (error) {
          fail(error instanceof Error ? error.message : 'Test image failed.');
        }
      };

      try {
        worker.current = new Worker(engine.worker, { type: 'module' });
        timer.current = window.setTimeout(
          () => fail(`${engine.label} did not finish within 45 seconds.`),
          45000,
        );
        worker.current.onerror = () =>
          fail(`${engine.label} worker could not start on this browser.`);
        worker.current.onmessage = async (event) => {
          if (settled || ticket !== generation.current) return;
          if (event.data.type === 'ready') {
            initMs = Math.round(performance.now() - startedAt);
            const descriptor = event.data.asset ?? event.data.manifest ?? {};
            model = descriptor.model ?? descriptor.file ?? model;
            runtime =
              event.data.runtime ?? event.data.manifest?.runtime ?? runtime;
            await sendFrame();
            return;
          }
          if (event.data.type === 'result') {
            const roundTrip = performance.now() - frameSentAt;
            returnedFrames++;
            blankDetections += Array.isArray(event.data.landmarks)
              ? event.data.landmarks.length
              : 0;
            if (returnedFrames > 1) roundTrips.push(roundTrip);
            if (returnedFrames < 4) {
              await sendFrame();
              return;
            }
            finish({
              id: engine.id,
              label: engine.label,
              ok: blankDetections === 0,
              model,
              runtime,
              initMs,
              blankDetections,
              timings: summarizeTimings(roundTrips) as TimingSummary,
              detail:
                blankDetections === 0
                  ? 'Loaded and returned no landmarks for four generated blank frames.'
                  : 'Unexpected landmarks were returned for a generated blank frame.',
            });
            return;
          }
          fail(
            event.data.detail ?? `${engine.label} returned an engine error.`,
          );
        };
        worker.current.postMessage(engine.init);
      } catch {
        fail(`${engine.label} is unavailable on this browser.`);
      }
    });
  }

  async function check() {
    const ticket = ++generation.current;
    setRunning(true);
    setRecord(null);
    const capabilities = readCapabilities();
    const missing = REQUIRED_VISION_CAPABILITIES.filter(
      (name) => capabilities.required[name] !== true,
    );
    const results: EngineResult[] = [];

    if (missing.length === 0) {
      for (const engine of engines) {
        if (ticket !== generation.current) return;
        setStatus(`Loading and timing ${engine.label}…`);
        results.push(await runEngine(engine, ticket));
      }
    }

    if (ticket !== generation.current) return;
    const recommendation = recommendVisionProfile({
      capabilities: capabilities.required,
      engines: results,
    }) as Recommendation;
    const nextRecord: VisionReadinessRecord = {
      schemaVersion: VISION_READINESS_VERSION,
      purpose: 'camera-free-browser-engine-screen',
      syntheticInput: 'generated-white-640x480',
      framesPerEngine: { warmup: 1, measured: 3 },
      capabilities,
      engines: results,
      recommendation,
      limitations: [
        'No camera or patient data was used.',
        'The screen checks integration and rough local round-trip time, not landmark accuracy.',
        'A real-camera setup test, physical-device acceptance and representative clinical validation are still required.',
        'The recommendation never establishes clinical use, medical-device status or billing eligibility.',
      ],
    };
    setRecord(nextRecord);
    onComplete?.(nextRecord);
    setStatus(recommendation.label);
    setRunning(false);
  }

  return (
    <section
      className={patient ? 'care-patient-devices' : 'care-card'}
      aria-label={patient ? 'Device vision check' : undefined}
    >
      {patient ? (
        <h3>Check this phone or computer</h3>
      ) : (
        <h2>Camera and vision suitability</h2>
      )}
      <p>
        Screen this browser with locally generated white frames. The camera
        stays closed and no patient data is used. This measures model loading
        and rough round-trip speed; it is not an accuracy or clinical test.
      </p>
      {!patient && (
        <div className="care-device-pipeline">
          <strong>First test combination</strong>
          <p>
            MediaPipe handles the live hand, face-framing and seated-body
            checks. MoveNet is the independent body challenger; RTMPose is the
            independent hand/body lab validator. Deterministic quality rules
            check both, and disagreement creates a clinician hold instead of an
            averaged answer.
          </p>
        </div>
      )}
      <Button variant="outline" onClick={check} disabled={running}>
        {running
          ? 'Checking this device…'
          : patient
            ? 'Check this device (camera stays off)'
            : 'Benchmark this browser (no camera)'}
      </Button>
      <p aria-live="polite">
        <output>
          {patient && record
            ? record.recommendation.id === 'manual-check-in-v1'
              ? 'Camera analysis is unavailable here. Continue without the camera and contact the clinic for help.'
              : 'This device completed the local engine check. Continue to the camera setup.'
            : status}
        </output>
      </p>

      {record && !patient && (
        <>
          <div className="care-device-results">
            {record.engines.map((engine) => (
              <article key={engine.id}>
                <strong>{engine.label}</strong>
                <span>{engine.ok ? 'Integration passed' : 'Unavailable'}</span>
                <span>
                  {engine.timings.samples
                    ? `${engine.timings.medianMs} ms median · ${engine.timings.p95Ms} ms p95`
                    : 'No measured timing'}
                </span>
                <small>
                  {engine.model} · init {engine.initMs ?? 'not measured'} ms
                </small>
              </article>
            ))}
          </div>
          <div className="care-device-pipeline">
            <strong>{record.recommendation.label}</strong>
            <p>{record.recommendation.detail}</p>
            <p className="care-footnote">
              Candidate engineering profile only. A live camera test must save
              actual settings and lock the same approved profile to baseline and
              follow-up visits.
            </p>
            <Button variant="outline" onClick={() => downloadBenchmark(record)}>
              Export readiness JSON
            </Button>
          </div>
        </>
      )}

      {!patient && (
        <details className="care-settings">
          <summary>Open-source options and selection reasoning</summary>
          <div className="care-device-grid care-endpoint-grid">
            {repositories.map((repository) => (
              <article key={repository.name}>
                <small>{repository.state}</small>
                <h3>{repository.name}</h3>
                <p>{repository.fit}</p>
                <p>{repository.decision}</p>
                <a href={repository.url} target="_blank" rel="noreferrer">
                  Open GitHub source
                </a>
              </article>
            ))}
          </div>
          <p className="care-footnote">
            Repository code licenses and pretrained model-weight rights are
            separate release checks. Ultralytics YOLO is not selected for this
            proprietary path because its public AGPL terms add obligations and
            its standard pose points do not replace detailed hand or face
            landmarks.
          </p>
        </details>
      )}
    </section>
  );
}
