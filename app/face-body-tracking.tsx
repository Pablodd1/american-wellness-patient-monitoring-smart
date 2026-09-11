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
  measureVisualQuality,
  summarizeVisualQuality,
  VISUAL_QUALITY_ALGORITHM,
} from '@/lib/visual-quality.mjs';

type Mode = 'face' | 'body';
type VisualSample = {
  timeMs: number;
  usable: boolean;
  reason: string;
  centerOffset: number | null;
  frameScale: number | null;
  landmarkCount: number;
};
export type FaceBodyEvidence = {
  source: 'Live local camera';
  clinicalUse: false;
  mode: Mode;
  protocol: 'face-framing-v1' | 'seated-body-framing-v1';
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
  calibration: 'None; normalized image coordinates only';
  endReason: string;
  summary: ReturnType<typeof summarizeVisualQuality>;
  samples: VisualSample[];
};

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
}: {
  video: RefObject<HTMLVideoElement | null>;
  cameraOn: boolean;
  evidence: RefObject<FaceBodyEvidence[]>;
  shutdown: RefObject<(reason: string) => void>;
}) {
  const [active, setActive] = useState<Mode | null>(null);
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
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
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
    let lastVideoTime = -1;
    let row: FaceBodyEvidence | null = null;
    const samples: VisualSample[] = [];
    const publish = () => {
      if (!row) return;
      const snapshot = copy(row, samples);
      const index = evidence.current.findIndex((item) => item.mode === mode);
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
      worker?.terminate();
      if (row) {
        row.endedAt = new Date().toISOString();
        row.endReason = reason;
        publish();
      }
      setPoints([]);
      setActive(null);
      setStatus(reason);
    };
    stop.current = halt;
    const hide = () => {
      if (document.hidden) halt('Stopped when page was hidden');
    };
    document.addEventListener('visibilitychange', hide);

    async function frame() {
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
      if (element.readyState < 2 || element.currentTime === lastVideoTime) {
        timer = window.setTimeout(frame, 200);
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
      try {
        const bitmap = await createImageBitmap(element);
        if (cancelled) {
          bitmap.close();
          return;
        }
        const timeMs = performance.now();
        worker.postMessage({ type: 'frame', bitmap, timeMs }, [bitmap]);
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
          halt('Model could not run. No observation was inferred.');
          return;
        }
        if (data.type === 'ready') {
          const element = video.current!;
          const track = (element.srcObject as MediaStream).getVideoTracks()[0];
          const settings = track.getSettings();
          row = {
            source: 'Live local camera',
            clinicalUse: false,
            mode,
            protocol:
              mode === 'face' ? 'face-framing-v1' : 'seated-body-framing-v1',
            algorithm: VISUAL_QUALITY_ALGORITHM,
            startedAt: new Date().toISOString(),
            endedAt: null,
            model: data.asset.model,
            runtime: data.runtime,
            sha256: data.asset.sha256,
            width: element.videoWidth,
            height: element.videoHeight,
            cameraLabel: track.label || 'Browser-selected camera',
            facingMode: settings.facingMode ?? null,
            cameraFps: settings.frameRate ?? null,
            calibration: 'None; normalized image coordinates only',
            endReason: 'In progress',
            summary: summarizeVisualQuality([]),
            samples: [],
          };
          publish();
          maximum = window.setTimeout(
            () => halt('Observation finished (30-second maximum)'),
            30000,
          );
          void frame();
        } else if (data.type === 'result' && row) {
          const measurement = measureVisualQuality(mode, data.landmarks);
          samples.push({ timeMs: data.timeMs, ...measurement });
          const detected = data.landmarks[0] ?? [];
          setPoints(
            measurement.usable
              ? mode === 'face'
                ? detected.filter(
                    (_: unknown, index: number) => index % 8 === 0,
                  )
                : detected
              : [],
          );
          setStatus(measurement.reason);
          publish();
          if (samples.length >= 150)
            halt('Observation finished (sample limit)');
          else timer = window.setTimeout(frame, 200);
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
  }, [active, cameraOn, evidence, shutdown, video]);

  return (
    <section
      className="care-hand"
      aria-label="Experimental face and body framing"
    >
      <h3>Optional face and seated-body framing</h3>
      <p>
        These checks only confirm visible landmarks and camera position. No
        expression, pain, cognition, speech, swallowing, balance, diagnosis, or
        treatment response is inferred. Stay seated; no standing or walking is
        requested.
      </p>
      <div className="care-choices care-visual-modes">
        <Button
          variant="outline"
          disabled={
            !cameraOn || active !== null || snapshots.face !== undefined
          }
          onClick={() => {
            setStatus('Loading local face model…');
            setActive('face');
          }}
        >
          Check face framing
        </Button>
        <Button
          variant="outline"
          disabled={
            !cameraOn || active !== null || snapshots.body !== undefined
          }
          onClick={() => {
            setStatus('Loading local body model…');
            setActive('body');
          }}
        >
          Check seated-body framing
        </Button>
        {active && (
          <Button
            variant="outline"
            onClick={() => stop.current('Stopped by participant')}
          >
            Stop {active} check
          </Button>
        )}
      </div>
      <p>
        <output>{status}</output>
      </p>
      {points.length > 0 && (
        <svg
          className="care-hand-map"
          viewBox="0 0 100 100"
          aria-label={`Detected ${active ?? 'visual'} landmarks in camera coordinates`}
        >
          <title>Detected landmarks in camera coordinates</title>
          {points.map((point, index) => (
            <circle key={index} cx={point.x * 100} cy={point.y * 100} r="1" />
          ))}
        </svg>
      )}
      {(['face', 'body'] as const).map(
        (mode) =>
          snapshots[mode] && (
            <FaceBodyAnalytics key={mode} evidence={snapshots[mode]} />
          ),
      )}
      <p className="care-hint">
        Experimental acquisition aid only. Poor framing becomes missing
        evidence, never a low health score.
      </p>
    </section>
  );
}

export function FaceBodyAnalytics({
  evidence: item,
}: {
  evidence: FaceBodyEvidence;
}) {
  const summary = item.summary;
  return (
    <div className="care-hand-analytics">
      <h3>{item.mode === 'face' ? 'Face' : 'Seated body'} framing quality</h3>
      <dl className="care-evidence">
        <dt>Source</dt>
        <dd>{item.source} · experimental acquisition</dd>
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
          {item.model} · {item.runtime} · {item.algorithm} · {item.protocol}
        </p>
        <p>
          {item.cameraLabel}; {item.facingMode ?? 'unknown facing mode'};{' '}
          {item.width} × {item.height}; camera setting{' '}
          {item.cameraFps?.toFixed(1) ?? 'unknown'} fps. {item.calibration}.
        </p>
        <p className="care-hash">SHA-256: {item.sha256}</p>
      </details>
    </div>
  );
}
