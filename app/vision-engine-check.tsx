'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

const engines = [
  { label: 'hand', worker: '/hand-worker.js', init: { type: 'init' } },
  {
    label: 'face',
    worker: '/face-body-worker.js',
    init: { type: 'init', mode: 'face' },
  },
  {
    label: 'seated body',
    worker: '/face-body-worker.js',
    init: { type: 'init', mode: 'body' },
  },
] as const;

export default function VisionEngineCheck() {
  const [status, setStatus] = useState('Not checked on this browser');
  const [running, setRunning] = useState(false);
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

  function check() {
    const ticket = ++generation.current;
    setRunning(true);

    function finish(message: string) {
      worker.current?.terminate();
      worker.current = null;
      clearTimeout(timer.current);
      setRunning(false);
      setStatus(message);
    }

    function run(index: number) {
      if (ticket !== generation.current) return;
      if (index >= engines.length) {
        finish(
          'Engine check passed: hand, face, and seated-body models loaded; each blank frame produced no landmarks. This is not an accuracy test.',
        );
        return;
      }
      const engine = engines[index];
      setStatus(`Checking ${engine.label} model with one blank frame…`);
      try {
        worker.current = new Worker(engine.worker, { type: 'module' });
        timer.current = window.setTimeout(
          () =>
            finish(
              `${engine.label} check timed out. Manual check-ins remain available.`,
            ),
          45000,
        );
        worker.current.onerror = () =>
          finish(
            `${engine.label} engine is unavailable on this browser. No camera was accessed.`,
          );
        worker.current.onmessage = (event) => {
          if (ticket !== generation.current) return;
          if (event.data.type === 'ready') {
            const canvas = new OffscreenCanvas(256, 256);
            const context = canvas.getContext('2d');
            if (!context) {
              finish('Browser does not support the required image surface.');
              return;
            }
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, 256, 256);
            const bitmap = canvas.transferToImageBitmap();
            worker.current?.postMessage(
              { type: 'frame', bitmap, timeMs: performance.now() },
              [bitmap],
            );
          } else if (event.data.type === 'result') {
            if (event.data.landmarks.length !== 0) {
              finish(
                `Unexpected ${engine.label} detection on a blank frame. Do not rely on this engine.`,
              );
              return;
            }
            worker.current?.terminate();
            worker.current = null;
            clearTimeout(timer.current);
            run(index + 1);
          } else {
            finish(
              `${engine.label} engine could not process a frame. No camera was accessed. ${event.data.detail ?? ''}`,
            );
          }
        };
        worker.current.postMessage(engine.init);
      } catch {
        finish(
          `${engine.label} engine is unavailable on this browser. No camera was accessed.`,
        );
      }
    }

    run(0);
  }

  return (
    <section className="care-card">
      <h2>Vision engine readiness</h2>
      <p>
        Check this browser without opening a camera or using patient data. The
        test loads every pinned local model and processes generated blank
        frames.
      </p>
      <Button variant="outline" onClick={check} disabled={running}>
        Check all vision engines (no camera)
      </Button>
      <p>
        <output>{status}</output>
      </p>
    </section>
  );
}
