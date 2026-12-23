'use client';
import {reportTechnical} from './technical-telemetry';

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { overlayPointVisible } from '@/lib/overlay-visibility.mjs';
import { acquisitionFeedback, STALE_RESULT_MS, ACQUISITION_FEEDBACK_VERSION } from '@/lib/acquisition-feedback.mjs';
import { Button } from '@/components/ui/button';
import {
  measureMskProjection,
  measureHeadAlignment,
  MSK_ALGORITHM,
  UPPER_BODY_EDGES,
} from '@/lib/msk-projection.mjs';
import {
  measureVisualQuality,
  summarizeVisualQuality,
  VISUAL_QUALITY_ALGORITHM,
} from '@/lib/visual-quality.mjs';

import CameraTaskBrief from './camera-task-brief';
import { CAMERA_TASKS } from '@/lib/camera-task.mjs';
import GuidedMovement from './guided-movement';
import { movementEvidence } from '@/lib/motion-evidence';

type Mode = 'face' | 'body';
type FrameScheduler = 'video-frame-callback-v1' | 'timer-currentTime-v1';
type PresentedFrameMetadata = { presentedFrames?: number };
type VisualSample = {
  timeMs: number;
  inferenceMs: number | null;
  presentedFrames: number | null;
  usable: boolean;
  reason: string;
  centerOffset: number | null;
  frameScale: number | null;
  landmarkCount: number;
  headAlignment?: number | null;
  msk?: { left: number | null; right: number | null };
};
export type FaceBodyEvidence = {
  source: 'Live local camera';
  clinicalUse: false;
  mode: Mode;
  protocol: 'face-framing-v1' | 'seated-body-framing-v1' | 'head-shoulder-observation-v1';
  algorithm: string;
  startedAt: string;
  endedAt: string | null;
  model: string;
  runtime: string;
  sha256: string;
  width: number;
  height: number;
  cameraLabel: string;
  facingMode: string | null;
  cameraFps: number | null;
  inferenceMaxDimension?: number;
  frameScheduler: FrameScheduler;
  presentedFrameCallbackSamples: number | null;
  presentedFrameGapsBetweenSamples: number | null;
  calibration: 'None; normalized image coordinates only';
  endReason: string;
  summary: ReturnType<typeof summarizeVisualQuality>;
  samples: VisualSample[];
  taskBrief?: typeof CAMERA_TASKS.body | typeof CAMERA_TASKS.face | typeof CAMERA_TASKS.neck;
  guidedTask?: { protocol: string; elapsedMs: number; completed: boolean };
  mskAlgorithm?: string;
  alignmentAlgorithm?: string;
  feedbackVersion?: string;
  pixelGuard?: string;
  staleResultLimitMs?: number;
  staleDisplayEvents?: number;
};

function summarizeInference(samples: VisualSample[]) {
  const values = samples
    .flatMap((sample) =>
      sample.inferenceMs !== null && Number.isFinite(sample.inferenceMs)
        ? [sample.inferenceMs]
        : [],
    )
    .sort((left, right) => left - right);
  const percentile = (fraction: number) =>
    values.length
      ? values[
          Math.min(values.length - 1, Math.ceil(values.length * fraction) - 1)
        ]
      : null;
  return {
    samples: values.length,
    medianMs: percentile(0.5),
    p95Ms: percentile(0.95),
  };
}

const copy = (row: FaceBodyEvidence, samples: VisualSample[]) => ({
  ...row,
  summary: summarizeVisualQuality(samples),
  samples: [...samples],
});

export default function FaceBodyTracking({
  video,
  cameraOn,
  evidence,
  shutdown,
  overlay,
  allowedTasks,
}: {
  allowedTasks?: string[];
  overlay?: RefObject<HTMLDivElement | null>;
  video: RefObject<HTMLVideoElement | null>;
  cameraOn: boolean;
  evidence: RefObject<FaceBodyEvidence[]>;
  shutdown: RefObject<(reason: string) => void>;
}) {
  const [selectedTask, setSelectedTask] = useState<'body'|'face'|'neck'>(!allowedTasks||allowedTasks.includes('body')?'body':allowedTasks?.includes('neck')?'neck':'face');
  const [taskReady, setTaskReady] = useState(false);
  const taskRef = useRef({ protocol: 'seated-elbow-demo-v2', elapsedMs: 0, completed: false });
  const [active, setActive] = useState<Mode | null>(null);
  const [stale, setStale] = useState(false);
  const [latestSample, setLatestSample] = useState<VisualSample | null>(null);
  const [status, setStatus] = useState(
    'Optional framing checks. Enable your camera, then choose one view.',
  );
  const [snapshots, setSnapshots] = useState<
    Partial<Record<Mode, FaceBodyEvidence>>
  >(
    () =>
      Object.fromEntries(
        evidence.current.map((item) => [item.mode, item]),
      ) as Partial<Record<Mode, FaceBodyEvidence>>,
  );
  const [points, setPoints] = useState<{ x: number; y: number; visibility?: number }[]>([]);
  const visible = (point: {x:number;y:number;visibility?:number} | undefined) => overlayPointVisible(active, point);
  const stop = useRef<(reason: string) => void>(() => {});
  useImperativeHandle(
    shutdown,
    () => (reason: string) => stop.current(reason),
    [],
  );

  useEffect(() => {
    if (!active || !cameraOn) return;
    const mode = active;
    let worker: Worker;
    let cancelled = false;
    let timer = 0;
    let timeout = 0;
    let maximum = 0;
    let freshness = 0;
    let videoFrameCallback: number | null = null;
    let lastVideoTime = -1;
    let lastPresentedFrames: number | null = null;
    let row: FaceBodyEvidence | null = null;
    const samples: VisualSample[] = [];
    const publish = () => {
      if (!row) return;
      if (mode === 'body' && selectedTask !== 'neck') row.guidedTask = { ...taskRef.current };
      const snapshot = copy(row, samples);
      const index = evidence.current.findIndex((item) => item.startedAt === row!.startedAt && item.mode === mode);
      evidence.current =
        index < 0
          ? [...evidence.current, snapshot]
          : evidence.current.map((item, itemIndex) =>
              itemIndex === index ? snapshot : item,
            );
      setSnapshots((old) => ({ ...old, [mode]: snapshot }));
    };
    const halt = (reason: string) => {
      if (cancelled) return;
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(timeout);
      clearTimeout(maximum);
      clearTimeout(freshness);
      const element = video.current;
      if (
        videoFrameCallback !== null &&
        element &&
        typeof element.cancelVideoFrameCallback === 'function'
      ) {
        element.cancelVideoFrameCallback(videoFrameCallback);
        videoFrameCallback = null;
      }
      worker?.terminate();
      if (row) {
        row.endedAt = new Date().toISOString();
        row.endReason = reason;
        publish();
      }
      setPoints([]);
      setStale(false);
      setLatestSample(null);
      setActive(null);
      setStatus(reason);
    };
    stop.current = halt;
    const hide = () => {
      if (document.hidden) halt('Stopped when page was hidden');
    };
    document.addEventListener('visibilitychange', hide);

    function scheduleFrame(delayMs: number) {
      if (cancelled) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (cancelled) return;
        const element = video.current;
        if (!element) {
          halt('Camera stopped');
          return;
        }
        if (
          row?.frameScheduler === 'video-frame-callback-v1' &&
          typeof element.requestVideoFrameCallback === 'function'
        ) {
          try {
            videoFrameCallback = element.requestVideoFrameCallback(
              (_now, metadata) => {
                videoFrameCallback = null;
                void frame(metadata);
              },
            );
          } catch {
            row.frameScheduler = 'timer-currentTime-v1';
            row.presentedFrameCallbackSamples = null;
            row.presentedFrameGapsBetweenSamples = null;
            scheduleFrame(0);
          }
        } else {
          void frame();
        }
      }, delayMs);
    }

    async function frame(metadata: PresentedFrameMetadata | null = null) {
      if (cancelled) return;
      const element = video.current;
      const stream = element?.srcObject as MediaStream | null;
      if (
        !element ||
        !stream?.getVideoTracks().some((track) => track.readyState === 'live')
      ) {
        halt('Camera stopped');
        return;
      }
      if (
        element.readyState < 2 ||
        (metadata === null && element.currentTime === lastVideoTime)
      ) {
        scheduleFrame(200);
        return;
      }
      if (
        row &&
        (element.videoWidth !== row.width || element.videoHeight !== row.height)
      ) {
        halt('Camera dimensions changed; start a new observation');
        return;
      }
      lastVideoTime = element.currentTime;
      let presentedFrames: number | null = null;
      if (metadata && Number.isFinite(metadata.presentedFrames)) {
        presentedFrames = metadata.presentedFrames!;
        if (row && row.presentedFrameCallbackSamples !== null)
          row.presentedFrameCallbackSamples++;
        if (
          row &&
          row.presentedFrameGapsBetweenSamples !== null &&
          lastPresentedFrames !== null &&
          presentedFrames > lastPresentedFrames + 1
        ) {
          row.presentedFrameGapsBetweenSamples +=
            presentedFrames - lastPresentedFrames - 1;
        }
        lastPresentedFrames = presentedFrames;
      }
      try {
        const ratio = Math.min(1, 640 / Math.max(element.videoWidth, element.videoHeight));
        const bitmap = await createImageBitmap(element, { resizeWidth: Math.round(element.videoWidth * ratio), resizeHeight: Math.round(element.videoHeight * ratio) });
        if (cancelled) {
          bitmap.close();
          return;
        }
        const timeMs = performance.now();
        worker.postMessage({ type: 'frame', bitmap, timeMs, presentedFrames }, [
          bitmap,
        ]);
        timeout = window.setTimeout(
          () => halt('Observation timed out; no result inferred'),
          10000,
        );
      } catch {
        halt(
          'This browser cannot provide camera frames. Use the manual check-in.',
        );
      }
    }

    try {
      worker = new Worker('/face-body-worker.js', { type: 'module' });
      timeout = window.setTimeout(
        () =>
          halt('Model loading timed out. Manual check-in remains available.'),
        45000,
      );
      worker.onerror = () =>
        halt(
          'Observation unavailable on this browser. Use the manual check-in.',
        );
      worker.onmessage = (event) => {
        if (cancelled) return;
        clearTimeout(timeout);
        const data = event.data;
        if (data.type === 'error') {
          halt('Tracking could not start. Turn the camera off, reopen it, then retry. No result was inferred.');
          return;
        }
        if (data.type === 'ready') {
          const element = video.current!;
          const track = (element.srcObject as MediaStream).getVideoTracks()[0];
          const settings = track.getSettings();
          const usesVideoFrameCallback =
            typeof element.requestVideoFrameCallback === 'function' &&
            typeof element.cancelVideoFrameCallback === 'function';
          row = {
            source: 'Live local camera',
            clinicalUse: false,
            taskBrief: { ...CAMERA_TASKS[selectedTask] },
            feedbackVersion: ACQUISITION_FEEDBACK_VERSION,
            staleResultLimitMs: STALE_RESULT_MS,
            staleDisplayEvents: 0,
            mode,
            protocol:
              selectedTask === 'neck' ? 'head-shoulder-observation-v1' : mode === 'face' ? 'face-framing-v1' : 'seated-body-framing-v1',
            algorithm: VISUAL_QUALITY_ALGORITHM,
            startedAt: new Date().toISOString(),
            endedAt: null,
            model: data.asset.model,
            runtime: data.runtime,
            pixelGuard: data.pixelGuard,
            sha256: data.asset.sha256,
            width: element.videoWidth,
            height: element.videoHeight,
            cameraLabel: track.label || 'Browser-selected camera',
            facingMode: settings.facingMode ?? null,
            cameraFps: settings.frameRate ?? null,
            inferenceMaxDimension: 640,
            frameScheduler: usesVideoFrameCallback
              ? 'video-frame-callback-v1'
              : 'timer-currentTime-v1',
            presentedFrameCallbackSamples: usesVideoFrameCallback ? 0 : null,
            presentedFrameGapsBetweenSamples: usesVideoFrameCallback ? 0 : null,
            calibration: 'None; normalized image coordinates only',
            endReason: 'In progress',
            summary: summarizeVisualQuality([]),
            samples: [],
            ...(selectedTask === 'neck'
              ? { alignmentAlgorithm: 'ear-shoulder-midpoint-tilt-v1' }
              : mode === 'body' ? { mskAlgorithm: MSK_ALGORITHM } : {}),
          };
          publish();
          maximum = window.setTimeout(
            () => halt(selectedTask === 'body' ? 'Two-minute session limit reached' : 'Observation finished (30-second maximum)'),
            selectedTask === 'body' ? 120000 : 30000,
          );
          scheduleFrame(0);
        } else if (data.type === 'result' && row) {
          const headAlignment = selectedTask === 'neck' ? measureHeadAlignment(data.landmarks, row.width, row.height) : null;
          const baseMeasurement = measureVisualQuality(mode, data.landmarks);
          const taskMeasurement = selectedTask === 'neck' ? {...baseMeasurement,usable:headAlignment!==null,reason:headAlignment!==null?'Visible head and shoulder landmarks':'Keep both ears and shoulders visible; no alignment measurement available'} : baseMeasurement;
          const measurement = data.inputQuality?.usable === false ? {...baseMeasurement, usable:false, reason:data.inputQuality.reason} : taskMeasurement;
          samples.push({
            timeMs: data.timeMs,
            inferenceMs: Number.isFinite(data.inferenceMs)
              ? data.inferenceMs
              : null,
            presentedFrames: Number.isFinite(data.presentedFrames)
              ? data.presentedFrames
              : null,
            ...measurement,
            headAlignment: measurement.usable ? headAlignment : null,
            ...(mode === 'body' && selectedTask === 'body'
              ? {
                  msk: measureMskProjection(
                    data.landmarks,
                    row.width,
                    row.height,
                    measurement.usable,
                  ),
                }
              : {}),
          });
          const detected = data.landmarks[0] ?? [];
          setLatestSample(samples.at(-1)!);
          setStale(false);
          clearTimeout(freshness);
          freshness = window.setTimeout(() => {
            if (cancelled) return;
            reportTechnical('tracking_unavailable','open');
            setStale(true);
            setPoints([]);
            if (row) row.staleDisplayEvents = (row.staleDisplayEvents ?? 0) + 1;
            publish();
          }, STALE_RESULT_MS);
          setPoints(
            data.landmarks.length === 1 && (mode === 'body' || measurement.usable)
              ? mode === 'face'
                ? detected
                : detected
              : [],
          );
          reportTechnical('tracking_unavailable',measurement.usable?'resolved':'open');
          setStatus(measurement.reason);
          publish();
          if (samples.length >= 3600)
            halt('Observation finished (sample limit)');
          else scheduleFrame(0);
        }
      };
      worker.postMessage({ type: 'init', mode });
    } catch {
      halt('Observation unavailable. Manual check-in remains available.');
    }
    return () => {
      document.removeEventListener('visibilitychange', hide);
      halt('Observation stopped');
    };
  }, [active, cameraOn, evidence, shutdown, video, selectedTask]);

  const liveSummary = active ? snapshots[active]?.summary : null;
  const feedback = acquisitionFeedback({active: !!active, stale, sample: latestSample, fps: liveSummary?.effectiveSampleFps});

  return (
    <section
      className="care-hand"
      aria-label="Experimental face and body framing"
    >
      <h3>Your camera task</h3>
      <div className="care-choices">
        <Button variant={selectedTask === 'body' ? 'default' : 'outline'} disabled={!!active || (!!allowedTasks && !allowedTasks.includes('body'))} onClick={() => {setSelectedTask('body'); setTaskReady(false);}}>Arm movement task</Button>
        <Button variant={selectedTask === 'face' ? 'default' : 'outline'} disabled={!!active || (!!allowedTasks && !allowedTasks.includes('face'))} onClick={() => {setSelectedTask('face'); setTaskReady(false);}}>Face setup task</Button>
        <Button variant={selectedTask === 'neck' ? 'default' : 'outline'} disabled={!!active || (!!allowedTasks && !allowedTasks.includes('neck'))} onClick={() => {setSelectedTask('neck');setTaskReady(false);}}>Head / shoulder observation</Button>
      </div>
      {!active && <CameraTaskBrief mode={selectedTask} ready={taskReady} onReady={setTaskReady} disabled={!!active} />}
      {active && <p><strong>{CAMERA_TASKS[selectedTask].title}</strong> · {CAMERA_TASKS[selectedTask].purpose}</p>}

      {selectedTask === 'body' && <p>Seated demo: rest 5 seconds, then three gentle bend/return instruction cycles. This tests tracking, not a disease or treatment response.</p>}
      {active === 'body' && selectedTask === 'body' && <GuidedMovement signal={movementEvidence(snapshots.body?.samples??[]).description} sample={latestSample} fps={liveSummary?.effectiveSampleFps ?? null} target={null} task={taskRef} stop={(reason) => stop.current(reason)} />}

      <p>Start below after opening the camera. Angles are experimental image measurements, not clinical range of motion.</p>
      <div className="care-choices care-visual-modes">
        {selectedTask === 'face' && <Button
          variant="outline"
          disabled={
            !cameraOn || active !== null || !taskReady
          }
          onClick={() => {
            setLatestSample(null); setStale(false);
            setStatus('Loading local face model…');
            setActive('face');
          }}
        >
          Check face framing
        </Button>}
        {selectedTask !== 'face' && <Button
          variant="outline"
          disabled={
            !cameraOn || active !== null || !taskReady
          }
          onClick={() => {
            setLatestSample(null); setStale(false);
            taskRef.current = { protocol: 'seated-elbow-demo-v2', elapsedMs: 0, completed: false };
            setStatus('Loading local body model…');
            setActive('body');
          }}
        >
          {selectedTask === 'neck' ? 'Start head / shoulder observation' : 'Start seated MSK tracking'}
        </Button>}
        {active && (
          <Button
            variant="outline"
            onClick={() => stop.current('Stopped by participant')}
          >
            Stop {active} check
          </Button>
        )}
      </div>
      <output className={`care-acquisition-state care-acquisition-${feedback.state}`} aria-live="polite" aria-atomic="true"><strong>{feedback.title}</strong><span>{feedback.instruction}</span></output>
      <p><output>{status}</output></p>
      {active && <p>Analysis: {liveSummary?.effectiveSampleFps?.toFixed(1) ?? 'Measuring'} samples/s · {liveSummary?.usable ?? 0} accepted / {liveSummary?.attempted ?? 0} sampled frames. This is not a health score.</p>}
      {active && <p>{selectedTask === 'neck' ? 'Remain comfortably still. Observation stops after 30 seconds. No stretching, food, drink or swallowing task.' : active === 'face' ? 'Look comfortably toward the camera. Keep one face in view. No expression or mouth movement is required.' : 'Stay seated. Follow the gentle bend/return cues beside the camera. Pause or stop at any time.'}</p>}
      {points.length > 0 && overlay?.current && createPortal(
        <svg
          className="care-live-overlay"
          viewBox={`0 0 ${snapshots[active ?? 'body']?.width ?? 100} ${snapshots[active ?? 'body']?.height ?? 100}`}
          aria-label={`Detected ${active ?? 'visual'} landmarks in camera coordinates`}
        >
          <title>Detected landmarks in camera coordinates</title>
          {active === 'body' &&
            UPPER_BODY_EDGES.filter(([a,b]) => visible(points[a]) && visible(points[b])).map(([a, b]) => (
              <line
                key={`${a}-${b}`}
                x1={points[a].x * (snapshots.body?.width ?? 100)}
                y1={points[a].y * (snapshots.body?.height ?? 100)}
                x2={points[b].x * (snapshots.body?.width ?? 100)}
                y2={points[b].y * (snapshots.body?.height ?? 100)}
                stroke="currentColor"
                strokeWidth="3"
              />
            ))}
          {points.map((point, index) => visible(point) && (
            <circle
              key={index}
              cx={point.x * (snapshots[active ?? 'body']?.width ?? 100)}
              cy={point.y * (snapshots[active ?? 'body']?.height ?? 100)}
              r="4"
            />
          ))}
        </svg>, overlay.current
      )}
      {active === 'body' && selectedTask === 'neck' && <p className="care-live-metrics">Head-to-shoulder axis tilt: {!stale && latestSample?.headAlignment != null ? latestSample.headAlignment.toFixed(1)+'°' : 'Unavailable'}. Image-plane alignment only; not swallowing safety or neck range of motion. Observation elapsed: {snapshots.body?.samples.length ? Math.max(0,((snapshots.body.samples.at(-1)!.timeMs-snapshots.body.samples[0].timeMs)/1000)).toFixed(0) : '0'} seconds.</p>}
      {active === 'body' && selectedTask === 'body' && <p className="care-live-metrics">Current projected angle · model left: {!stale && latestSample?.usable ? latestSample.msk?.left?.toFixed(0) ?? '—' : '—'} · model right: {!stale && latestSample?.usable ? latestSample.msk?.right?.toFixed(0) ?? '—' : '—'}. Degrees in the image plane; not clinical range of motion.</p>}
      {active === 'body' && snapshots.body && <FaceBodyAnalytics evidence={snapshots.body} />}
      {(['face', 'body'] as const).map(
        (mode) =>
          snapshots[mode] && (<details key={mode} ><summary>{mode === 'body' ? 'Body' : 'Face'} results · {snapshots[mode].summary.usable} usable frames</summary><FaceBodyAnalytics evidence={snapshots[mode]} /></details>),
      )}
      <p className="care-hint">Visible body dots can assist setup even when the full task is not measurable. Missing or unclear joints are excluded from measurements.</p>
      <p className="care-hint">
        Experimental acquisition aid only. Poor framing becomes missing
        evidence, never a low health score.
      </p>
      <p className="care-hint">Restarting MSK tracking repeats the demo cues. Follow your clinician’s plan for actual exercises. This demo does not verify repetitions or detect camera motion.</p>
    </section>
  );
}

export function FaceBodyAnalytics({
  evidence: item,
}: {
  evidence: FaceBodyEvidence;
}) {
  const summary = item.summary;
  const inference = summarizeInference(item.samples);
  return (
    <div className="care-hand-analytics">
      <h3>{item.mode === 'face' ? 'Face' : 'Seated body'} framing quality</h3>
      <p><strong>{summary.usable === 0 ? 'No usable acquisition evidence' : 'Acquisition evidence only — clinical interpretation pending'}</strong></p>
      {item.guidedTask && <p>Guided demo: {(item.guidedTask.elapsedMs / 1000).toFixed(1)} / 29 seconds of cues. {item.guidedTask.completed ? 'Cue sequence completed' : 'Incomplete'}. Cues are not verified repetitions or a clinical assessment.</p>}
      {item.guidedTask && <p><strong>{movementEvidence(item.samples).description}</strong> If the signal was unclear, leave the result for review. Do not push farther to change the count.</p>}
      {item.taskBrief && <details open><summary>Task and instructions used</summary><p>{item.taskBrief.title} · {item.taskBrief.id}</p><p>{item.taskBrief.purpose}</p><p>{item.taskBrief.setup}</p><p>{item.taskBrief.instructions}</p><p>{item.taskBrief.measurement}</p><p>{item.taskBrief.interpretation}</p></details>}
      <p>Source: local model-estimated landmarks. No hidden joints are filled in by this application; visible estimates are not independently verified anatomical positions.</p>
      {item.alignmentAlgorithm && (
        <p>Last projected head and shoulder tilt: {item.samples.at(-1)?.headAlignment?.toFixed(0) ?? 'Unavailable'}{item.samples.at(-1)?.headAlignment != null && '°'}. This only describes the camera image. It cannot establish swallowing safety.</p>
      )}
      {item.mode === 'body' && item.mskAlgorithm && (
        <div>
          <h4>Experimental MSK · image-plane elbow angles</h4>
          <p>
            Model left:{' '}
            {item.samples.at(-1)?.msk?.left?.toFixed(0) ?? 'Unavailable'}° ·
            Model right:{' '}
            {item.samples.at(-1)?.msk?.right?.toFixed(0) ?? 'Unavailable'}°. A
            straight projected arm is 180°. Side labels follow the model, not a
            verified patient side.
          </p>
          <p>
            Camera angle, depth and occlusion change these values. No target,
            repetition count, clinical range or treatment comparison is
            calculated. Missing points remain gaps.
          </p>
          <svg
            viewBox="0 0 300 180"
            aria-label="Elbow image angles from zero to 180 degrees, over sampled time"
          >
            <title>
              Experimental projected angles; gaps indicate unavailable
              measurements
            </title>
            <line x1="0" y1="179" x2="300" y2="179" stroke="currentColor" />
            {(['left', 'right'] as const).flatMap(side => item.samples.map((sample, index) => sample.msk?.[side] == null ? null : <circle key={`dot-${side}-${index}`} cx={(sample.timeMs - item.samples[0].timeMs) / Math.max(1, item.samples.at(-1)!.timeMs - item.samples[0].timeMs) * 300} cy={180 - sample.msk[side]!} r="2" fill={side === 'left' ? '#087f8c' : '#9a3412'} />))}
            {(['left', 'right'] as const).flatMap((side) =>
              item.samples.slice(1).map((sample, index) => {
                const prev = item.samples[index];
                const a = prev.msk?.[side],
                  b = sample.msk?.[side];
                const start = item.samples[0].timeMs;
                const span = Math.max(1, item.samples.at(-1)!.timeMs - start);
                if (a == null || b == null || sample.timeMs - prev.timeMs > 500)
                  return null;
                return (
                  <line
                    key={`${side}-${index}`}
                    x1={((prev.timeMs - start) / span) * 300}
                    y1={180 - a}
                    x2={((sample.timeMs - start) / span) * 300}
                    y2={180 - b}
                    stroke={side === 'left' ? '#087f8c' : '#9a3412'}
                    strokeWidth="2"
                    strokeDasharray={side === 'right' ? '4 2' : undefined}
                  />
                );
              }),
            )}
          </svg>
          <p>
            Top: 180° · bottom: 0° · left to right: session time. Solid teal:
            model left; dashed brown: model right. {item.mskAlgorithm}
          </p>
        </div>
      )}
      <dl className="care-evidence">
        <dt>Source</dt>
        <dd>{item.source} · experimental acquisition</dd>
        <dt>Excluded sampled frames</dt><dd>{summary.attempted - summary.usable} of {summary.attempted}; reasons below. Exclusion does not mean impairment.</dd>
        <dt>Stale-display interruptions</dt><dd>{item.staleDisplayEvents ?? 'Not recorded'} · current overlay hidden after {item.staleResultLimitMs ?? 'unrecorded'} ms without a new result. Engineering safeguard, not clinical threshold.</dd>
        <dt>Comparison eligibility</dt><dd>Not established. Match task, camera setup, assistance, calibration and algorithm before a clinician interprets change.</dd>
        <dt>Usable sampled frames</dt>
        <dd>
          {summary.usable} / {summary.attempted} (
          {summary.coveragePercent ?? '—'}%)
        </dd>
        <dt>Sample span</dt>
        <dd>
          {summary.observationSeconds.toFixed(1)} s ·{' '}
          {summary.effectiveSampleFps?.toFixed(1) ?? '—'} samples/s
        </dd>
        <dt>Sampling gaps &gt; 0.5 s</dt>
        <dd>
          {summary.gapsOver500ms} · elapsed gaps between returned samples only
        </dd>
        <dt>Mean framing offset</dt>
        <dd>
          {summary.meanCenterOffset?.toFixed(3) ?? 'Not measured'} · normalized
          image geometry
        </dd>
        <dt>Mean framing scale</dt>
        <dd>
          {summary.meanFrameScale?.toFixed(3) ?? 'Not measured'} · not
          anatomical size
        </dd>
        <dt>Clinical interpretation</dt>
        <dd>None; clinician review and task-specific validation required</dd>
      </dl>
      {Object.entries(summary.rejectionReasons).map(([reason, count]) => (
        <p key={reason}>
          {reason}: {String(count)} sampled frames excluded
        </p>
      ))}
      <details>
        <summary>Observation provenance</summary>
        <p>
          {item.model} · {item.runtime} · {item.algorithm} · {item.protocol} · {item.pixelGuard ?? 'Pixel guard not recorded'}
        </p>
        <p>
          {item.cameraLabel}; {item.facingMode ?? 'unknown facing mode'};{' '}
          {item.width} × {item.height}; camera setting{' '}
          {item.cameraFps?.toFixed(1) ?? 'unknown'} fps. {item.calibration}.
        </p>
        <p>
          Input resized proportionally to at most {item.inferenceMaxDimension ?? 'original resolution'} pixels on its longest side. Scheduler {item.frameScheduler}. Local worker inference:{' '}
          {inference.medianMs?.toFixed(1) ?? 'unavailable'} ms median,{' '}
          {inference.p95Ms?.toFixed(1) ?? 'unavailable'} ms p95 across{' '}
          {inference.samples} returned sampled frames.
        </p>
        <p>
          {item.presentedFrameGapsBetweenSamples === null
            ? 'Browser-presented-frame gap counts are unavailable on the timer fallback.'
            : `${item.presentedFrameGapsBetweenSamples} browser-presented frames occurred between ${item.presentedFrameCallbackSamples} sampled callbacks.`}{' '}
          This includes intentionally unsampled frames while rate-limited or
          waiting for inference; it is not a camera hardware drop count or a
          clinical measure.
        </p>
        <p className="care-hash">SHA-256: {item.sha256}</p>
      </details>
    </div>
  );
}

