'use client';

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Button } from '@/components/ui/button';
import {
  HAND_ALGORITHM,
  measureHand,
  summarizeHands,
} from '@/lib/hand-metrics.mjs';

type FrameScheduler = 'video-frame-callback-v1' | 'timer-currentTime-v1';
type PresentedFrameMetadata = { presentedFrames?: number };
type Sample = {
  timeMs: number;
  ratio: number | null;
  reason: string;
  inferenceMs: number | null;
  presentedFrames: number | null;
};
export type HandEvidence = {
  source: 'Live local camera';
  clinicalUse: false;
  protocol: 'seated-hand-observation-v1';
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
  frameScheduler: FrameScheduler;
  presentedFrameCallbackSamples: number | null;
  presentedFrameGapsBetweenSamples: number | null;
  transform: 'unmirrored; aspect-corrected 2D';
  calibration: 'None; dimensionless only';
  endReason: string;
  summary: ReturnType<typeof summarizeHands>;
  samples: Sample[];
};

function summarizeInference(samples: Sample[]) {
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

export default function HandTracking({
  video,
  cameraOn,
  evidence,
  shutdown,
}: {
  video: RefObject<HTMLVideoElement | null>;
  cameraOn: boolean;
  evidence: RefObject<HandEvidence | null>;
  shutdown: RefObject<(reason: string) => void>;
}) {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState(
    'Optional hand observation. Enable your camera first.',
  );
  const [snapshot, setSnapshot] = useState<HandEvidence | null>(
    evidence.current,
  );
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const stop = useRef<(reason: string) => void>(() => {});
  useImperativeHandle(
    shutdown,
    () => (reason: string) => stop.current(reason),
    [],
  );
  useEffect(() => {
    if (!enabled || !cameraOn) return;
    let worker: Worker;
    let cancelled = false;
    let timer = 0;
    let timeout = 0;
    let maximum = 0;
    let videoFrameCallback: number | null = null;
    let lastVideoTime = -1;
    let lastPresentedFrames: number | null = null;
    let row: HandEvidence | null = null;
    const samples: Sample[] = [];
    function publish() {
      if (!row) return;
      const copy = {
        ...row,
        summary: summarizeHands(samples),
        samples: [...samples],
      };
      evidence.current = copy;
      setSnapshot(copy);
    }
    function halt(reason: string) {
      if (cancelled) return;
      cancelled = true;
      clearTimeout(timer);
      clearTimeout(timeout);
      clearTimeout(maximum);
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
      setEnabled(false);
      setStatus(reason);
    }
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
      const el = video.current;
      const stream = el?.srcObject as MediaStream | null;
      if (
        !el ||
        !stream?.getVideoTracks().some((t) => t.readyState === 'live')
      ) {
        halt('Camera stopped');
        return;
      }
      if (
        el.readyState < 2 ||
        (metadata === null && el.currentTime === lastVideoTime)
      ) {
        scheduleFrame(100);
        return;
      }
      if (
        row &&
        (el.videoWidth !== row.width || el.videoHeight !== row.height)
      ) {
        halt('Camera dimensions changed; a new observation is required');
        return;
      }
      // No queue: one frame in flight, at most ten sampled frames/second.
      lastVideoTime = el.currentTime;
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
        const bitmap = await createImageBitmap(el);
        if (cancelled) {
          bitmap.close();
          return;
        }
        const timeMs = performance.now();
        worker.postMessage({ type: 'frame', bitmap, timeMs, presentedFrames }, [
          bitmap,
        ]);
        timeout = window.setTimeout(
          () => halt('Tracking timed out; no result inferred'),
          10000,
        );
      } catch {
        halt(
          'This browser cannot provide camera frames. Use the manual check-in.',
        );
      }
    }
    try {
      worker = new Worker('/hand-worker.js', {
        type: 'module',
      });
      timeout = window.setTimeout(
        () =>
          halt('Model loading timed out. Manual check-in remains available.'),
        45000,
      );
      worker.onerror = () =>
        halt('Tracking unavailable on this browser. Use the manual check-in.');
      worker.onmessage = (event) => {
        if (cancelled) return;
        clearTimeout(timeout);
        const data = event.data;
        if (data.type === 'error') {
          halt('Model could not run. No measurement was inferred.');
          return;
        }
        if (data.type === 'ready') {
          const el = video.current!;
          const track = (el.srcObject as MediaStream).getVideoTracks()[0];
          const settings = track.getSettings();
          const usesVideoFrameCallback =
            typeof el.requestVideoFrameCallback === 'function' &&
            typeof el.cancelVideoFrameCallback === 'function';
          row = {
            source: 'Live local camera',
            clinicalUse: false,
            protocol: 'seated-hand-observation-v1',
            algorithm: HAND_ALGORITHM,
            startedAt: new Date().toISOString(),
            endedAt: null,
            model: data.manifest.model,
            runtime: data.manifest.runtime,
            sha256: data.manifest.sha256,
            width: el.videoWidth,
            height: el.videoHeight,
            cameraLabel: track.label || 'Browser-selected camera',
            facingMode: settings.facingMode ?? null,
            cameraFps: settings.frameRate ?? null,
            frameScheduler: usesVideoFrameCallback
              ? 'video-frame-callback-v1'
              : 'timer-currentTime-v1',
            presentedFrameCallbackSamples: usesVideoFrameCallback ? 0 : null,
            presentedFrameGapsBetweenSamples: usesVideoFrameCallback ? 0 : null,
            transform: 'unmirrored; aspect-corrected 2D',
            calibration: 'None; dimensionless only',
            endReason: 'In progress',
            summary: summarizeHands([]),
            samples: [],
          };
          publish();
          maximum = window.setTimeout(
            () => halt('Observation finished (one-minute maximum)'),
            60000,
          );
          scheduleFrame(0);
        } else if (data.type === 'result' && row) {
          const measurement = measureHand(
            data.landmarks,
            row.width,
            row.height,
          );
          samples.push({
            timeMs: data.timeMs,
            inferenceMs: Number.isFinite(data.inferenceMs)
              ? data.inferenceMs
              : null,
            presentedFrames: Number.isFinite(data.presentedFrames)
              ? data.presentedFrames
              : null,
            ...measurement,
          });
          setPoints(measurement.ratio === null ? [] : data.landmarks[0]);
          setStatus(
            measurement.ratio === null
              ? measurement.reason
              : 'Hand visible. Stay seated and comfortable.',
          );
          publish();
          if (
            samples.length >= 600 ||
            Date.now() - Date.parse(row.startedAt) >= 60000
          )
            halt('Observation finished (one-minute maximum)');
          else scheduleFrame(100);
        }
      };
      worker.postMessage({ type: 'init' });
    } catch {
      halt('Tracking unavailable. Manual check-in remains available.');
    }
    return () => {
      document.removeEventListener('visibilitychange', hide);
      halt('Observation stopped');
    };
  }, [enabled, cameraOn, video, evidence, shutdown]);

  return (
    <section className="care-hand" aria-label="Experimental hand tracking">
      <h3>Optional hand observation</h3>
      <p>
        Stay seated with your caregiver. If comfortable, let one hand rest in
        view. No exercise, speed target or diagnosis. This app does not upload
        raw camera frames. Derived measurements join this demo record and its
        export.
      </p>
      <Button
        variant="outline"
        disabled={!cameraOn || enabled || snapshot !== null}
        onClick={() => {
          setStatus('Loading local hand model…');
          setEnabled(true);
        }}
      >
        Start local hand tracking
      </Button>
      {enabled && (
        <Button
          variant="outline"
          onClick={() => stop.current('Stopped by participant')}
        >
          Stop hand tracking
        </Button>
      )}
      <p>
        <output>{status}</output>
      </p>
      {points.length > 0 && (
        <svg
          className="care-hand-map"
          viewBox="0 0 100 100"
          aria-label="Detected hand landmarks in camera coordinates"
        >
          <title>Detected hand landmarks in camera coordinates</title>
          {points.map((p, i) => (
            <circle key={i} cx={p.x * 100} cy={p.y * 100} r="1.2" />
          ))}
        </svg>
      )}
      {snapshot && <HandAnalytics evidence={snapshot} />}
      <p className="care-hint">
        Tracking is experimental, not clinically validated. One observation per
        check-in. Poor framing produces missing data, not a low health score.
      </p>
    </section>
  );
}

export function HandAnalytics({ evidence: e }: { evidence: HandEvidence }) {
  const s = e.summary;
  const inference = summarizeInference(e.samples);
  return (
    <div className="care-hand-analytics">
      <h3>Observation quality · not a clinical score</h3>
      <dl className="care-evidence">
        <dt>Source</dt>
        <dd>{e.source} · not synthetic measurements</dd>
        <dt>Usable sampled frames</dt>
        <dd>
          {s.usable} / {s.attempted} ({s.coveragePercent ?? '—'}%)
        </dd>
        <dt>Sample span</dt>
        <dd>
          {s.observationSeconds.toFixed(1)} s ·{' '}
          {s.effectiveSampleFps?.toFixed(1) ?? '—'} samples/s
        </dd>
        <dt>Sampling gaps &gt; 0.5 s</dt>
        <dd>{s.gapsOver500ms} · elapsed gaps between returned samples only</dd>
        <dt>Mean thumb–index / palm-width ratio</dt>
        <dd>
          {s.meanAperture?.toFixed(3) ?? 'Not measured'} · dimensionless,
          projected 2D
        </dd>
        <dt>Observed ratio range</dt>
        <dd>
          {s.minAperture?.toFixed(3) ?? '—'} to{' '}
          {s.maxAperture?.toFixed(3) ?? '—'}
        </dd>
        <dt>Baseline comparison</dt>
        <dd>Unavailable: no matched, calibrated reference protocol</dd>
        <dt>Recording state</dt>
        <dd>{e.endReason}</dd>
      </dl>
      {Object.entries(s.rejectionReasons).map(([reason, count]) => (
        <p key={reason}>
          {reason}: {String(count)} sampled frames excluded
        </p>
      ))}
      <details>
        <summary>Measurement provenance</summary>
        <p>
          {e.model} · {e.runtime} · {e.algorithm} · {e.protocol}
        </p>
        <p>
          {e.cameraLabel}; {e.facingMode ?? 'unknown facing mode'}; {e.width} ×{' '}
          {e.height}; camera setting {e.cameraFps?.toFixed(1) ?? 'unknown'} fps.{' '}
          {e.transform}. {e.calibration}.
        </p>
        <p>
          Scheduler {e.frameScheduler}. Local worker inference:{' '}
          {inference.medianMs?.toFixed(1) ?? 'unavailable'} ms median,{' '}
          {inference.p95Ms?.toFixed(1) ?? 'unavailable'} ms p95 across{' '}
          {inference.samples} returned sampled frames.
        </p>
        <p>
          {e.presentedFrameGapsBetweenSamples === null
            ? 'Browser-presented-frame gap counts are unavailable on the timer fallback.'
            : `${e.presentedFrameGapsBetweenSamples} browser-presented frames occurred between ${e.presentedFrameCallbackSamples} sampled callbacks.`}{' '}
          This includes intentionally unsampled frames while rate-limited or
          waiting for inference; it is not a camera hardware drop count or a
          clinical measure.
        </p>
        <p className="care-hash">SHA-256: {e.sha256}</p>
      </details>
      <p className="care-hint">
        Geometric checks do not establish landmark accuracy. No centimetres,
        anatomical joint angles, tremor frequency, repetitions, improvement or
        diagnostic interpretation is inferred.
      </p>
    </div>
  );
}
