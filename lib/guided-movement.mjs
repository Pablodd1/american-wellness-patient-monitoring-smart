export const GUIDED_TASK = 'seated-elbow-demo-v1';
export const TASK_DURATION_MS = 29000;
export function movementPhase(elapsed) {
  if (elapsed < 5000) return { title: 'Get ready', instruction: 'Sit comfortably. Keep shoulders, elbows, wrists and hips in view. Rest your arms.', remaining: Math.ceil((5000 - elapsed) / 1000) };
  if (elapsed >= TASK_DURATION_MS) return { title: 'Demo complete', instruction: 'Relax your arms. Review the recorded image measurements below.', remaining: 0 };
  const cycle = Math.floor((elapsed - 5000) / 8000) + 1;
  const bend = (elapsed - 5000) % 8000 < 4000;
  return { title: `${bend ? 'Bend gently' : 'Return gently'} · cue ${cycle} of 3`, instruction: bend ? 'Keeping your upper arms comfortable, slowly bend your elbows. Use only an easy, comfortable movement.' : 'Slowly return your arms toward your starting position. Do not force them straight.', remaining: Math.ceil((4000 - (elapsed - 5000) % 4000) / 1000) };
}
export function advanceMovement(elapsed, delta, { paused, usable, capturedAt, now }) {
  if (paused || !usable || !Number.isFinite(capturedAt) || now - capturedAt > 500 || now < capturedAt) return elapsed;
  return Math.min(TASK_DURATION_MS, elapsed + Math.max(0, Math.min(100, delta)));
}
