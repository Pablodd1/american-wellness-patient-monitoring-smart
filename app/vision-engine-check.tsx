'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function VisionEngineCheck() {
  const [status, setStatus] = useState('Not checked on this browser');
  const [running, setRunning] = useState(false);
  const worker = useRef<Worker | null>(null);
  const timer = useRef(0);
  useEffect(
    () => () => {
      worker.current?.terminate();
      clearTimeout(timer.current);
    },
    [],
  );
  function check() {
    setRunning(true);
    setStatus('Checking model loading and one blank test frame…');
    function finish(message: string) {
      worker.current?.terminate();
      worker.current = null;
      clearTimeout(timer.current);
      setRunning(false);
      setStatus(message);
    }
    try {
      worker.current = new Worker('/hand-worker.js', { type: 'module' });
      timer.current = window.setTimeout(
        () =>
          finish('Engine check timed out. Manual check-ins remain available.'),
        45000,
      );
      worker.current.onerror = () =>
        finish('Engine unavailable on this browser. No camera was accessed.');
      worker.current.onmessage = (event) => {
        if (event.data.type === 'ready') {
          const canvas = new OffscreenCanvas(256, 256);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish('Browser does not support the required image surface.');
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, 256, 256);
          const bitmap = canvas.transferToImageBitmap();
          worker.current?.postMessage(
            { type: 'frame', bitmap, timeMs: performance.now() },
            [bitmap],
          );
        } else if (event.data.type === 'result') {
          finish(
            event.data.landmarks.length === 0
              ? 'Engine check passed: model loaded, blank frame processed, no hand detected. This is not an accuracy test.'
              : 'Unexpected detection on the blank test frame. Do not rely on this engine.',
          );
        } else
          finish(
            `Engine could not load or process a frame. No camera was accessed. ${event.data.detail ?? ''}`,
          );
      };
      worker.current.postMessage({ type: 'init' });
    } catch {
      finish('Engine unavailable on this browser. No camera was accessed.');
    }
  }
  return (
    <section className="care-card">
      <h2>Vision engine readiness</h2>
      <p>
        Check this browser without opening a camera or using patient data. The
        test uses a blank generated frame.
      </p>
      <Button variant="outline" onClick={check} disabled={running}>
        Check vision engine (no camera)
      </Button>
      <p>
        <output>{status}</output>
      </p>
    </section>
  );
}
