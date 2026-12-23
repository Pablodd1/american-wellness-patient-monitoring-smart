'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { advanceMovement, movementPhase, TASK_DURATION_MS } from '@/lib/guided-movement.mjs';
import { Button } from '@/components/ui/button';

type Sample = { timeMs: number; usable: boolean; msk?: { left: number | null; right: number | null } };
export default function GuidedMovement({ sample, fps, target, task, stop, signal }: {
  signal:string;
  sample: Sample | null; fps: number | null; target: HTMLElement | null;
  task: RefObject<{ protocol: string; elapsedMs: number; completed: boolean }>;
  stop: (reason: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  const [now, setNow] = useState(0);
  const current = useRef({sample, paused, stop});
  useEffect(() => { current.current = {sample, paused, stop}; }, [sample, paused, stop]);
  useEffect(() => {
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const time = performance.now();
      const {sample: s, paused: p, stop: finish} = current.current;
      task.current.elapsedMs = advanceMovement(task.current.elapsedMs, time - previous, { paused: p, usable: !!s?.usable && s.msk?.left != null && s.msk?.right != null, capturedAt: s?.timeMs ?? NaN, now: time });
      previous = time;
      setNow(time);
      if (task.current.elapsedMs >= TASK_DURATION_MS) {
        task.current.completed = true;
        finish('Timer finished. Movement and repetitions were not verified');
      }
    }, 100);
    return () => { clearInterval(timer); window.speechSynthesis?.cancel(); };
  }, [task]);
  const phase = movementPhase(task.current.elapsedMs);
  const waiting = !sample?.usable || sample.msk?.left == null || sample.msk?.right == null || now - sample.timeMs > 500;
  const panel = <div className="care-movement-guide">
    <div className="care-movement-title"><strong>{paused ? 'Paused — rest your arms' : waiting ? 'Waiting for clear tracking' : phase.title}</strong><b>{phase.remaining}s</b></div>
    <p aria-live="polite">{paused || waiting ? 'Rest comfortably. The cue timer is paused. Keep shoulders, elbows, wrists and hips visible.' : phase.instruction}</p>
    <Button variant="outline" onClick={() => { if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(paused || waiting ? 'Rest comfortably. Wait for clear tracking before moving.' : phase.instruction)); } }}>Repeat current instruction</Button>
    <progress max={TASK_DURATION_MS} value={task.current.elapsedMs} aria-label="Guided demo progress" />
    <div>{Math.ceil((TASK_DURATION_MS - task.current.elapsedMs) / 1000)} seconds of cues left · {fps?.toFixed(1) ?? '—'} samples/s</div>
    <div className="care-movement-values">Left {!waiting ? sample?.msk?.left?.toFixed(0) : '—'}° · Right {!waiting ? sample?.msk?.right?.toFixed(0) : '—'}°</div>
    <p>{signal}</p>
    <p>Image-plane angles · demo only. Stop for discomfort, dizziness or difficulty. Cues do not count completed movements.</p>
    <Button variant="outline" onClick={() => setPaused(!paused)}>{paused ? 'Resume demo' : 'Pause demo'}</Button>{' '}
    <Button variant="outline" onClick={() => stop('Stopped by participant')}>Stop demo</Button>
  </div>;
  return target ? createPortal(panel, target) : panel;
}
