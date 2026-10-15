'use client';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CAMERA_TASKS } from '@/lib/camera-task.mjs';
export default function CameraTaskBrief({mode, onReady, ready, disabled}: {mode:'face'|'body'|'neck'; onReady:(ready:boolean)=>void; ready:boolean; disabled:boolean}) {
  const task = CAMERA_TASKS[mode];
  const [message,setMessage] = useState('');
  useEffect(() => () => { window.speechSynthesis?.cancel(); }, [mode]);
  function read() {
    if (!('speechSynthesis' in window)) { setMessage('Read-aloud is unavailable. The full instructions are below.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${task.title}. ${task.setup} ${task.instructions} ${task.stop}`);
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  }
  return <section className="care-task-brief" aria-label="Your camera task">
    <p className="care-hint">CAMERA TASK · DEMO</p><h3>{task.title}</h3>
    <p><strong>What we are checking:</strong> {task.purpose}</p>
    <h4>1. Set up safely</h4><p>{task.setup}</p>
    <h4>2. Know what to do</h4><p>{task.instructions}</p>
    {mode === 'body' && <ol className="care-task-sequence" aria-label="Movement sequence"><li>Rest · 5 sec</li><li>Bend gently · 4 sec</li><li>Return gently · 4 sec</li></ol>}
    {mode === 'body' && <figure className="care-task-example"><svg viewBox="0 0 320 110" aria-label="Illustration of an elbow bending and returning, not live patient data"><title>Example only: gently bend the elbow, then return comfortably</title><g fill="none" stroke="#087f8c" strokeWidth="7" strokeLinecap="round"><path d="M40 20 L40 65 L75 90"/><path d="M175 20 L175 65 L210 30"/></g><g fill="#087f8c"><circle cx="40" cy="65" r="6"/><circle cx="175" cy="65" r="6"/></g><text x="95" y="65" fontSize="24">→</text><text x="230" y="45" fontSize="13">Bend gently</text><text x="230" y="65" fontSize="13">then return</text></svg><figcaption>Movement example only — not your tracking. No target angle; stay within comfort.</figcaption></figure>}
    <h4>3. Know when to stop</h4><p>{task.stop}</p>
    <Button variant="outline" onClick={read}>Read task instructions</Button>
    <output>{message}</output>
    <label className="care-ready"><input type="checkbox" checked={ready} disabled={disabled} onChange={e=>onReady(e.target.checked)} /> I understand the task and the camera is safely positioned.</label>
    <details><summary>What the camera can measure</summary><p><strong>What gets measured:</strong> {task.measurement}</p>
    <p className="care-hint">{task.interpretation} Your clinician must assign clinical assessments separately.</p></details>
  </section>;
}

