// UI freshness limits are engineering safeguards, not clinical acceptance thresholds.
export const ACQUISITION_FEEDBACK_VERSION = 'acquisition-feedback-v1';
export const STALE_RESULT_MS = 1500;

export function acquisitionFeedback({ active, stale, sample, fps }) {
  if (!active) return { state: 'idle', title: 'Ready for a camera check', instruction: 'Stay seated. Choose face or seated body after opening the camera.' };
  if (stale) return { state: 'stale', title: 'Waiting for a fresh camera result', instruction: 'The dots and current angles are hidden. Keep the camera steady; stop the check if you need help.' };
  if (!sample) return { state: 'loading', title: 'Preparing tracking', instruction: 'Stay seated while the local model starts.' };
  if (!sample.usable) {
    const reason = sample.reason || '';
    let instruction = 'Keep the camera steady and improve the lighting. Ask your caregiver to help with setup.';
    if (reason.includes('More than one')) instruction = 'Keep only the participant in the camera view. Your caregiver can help from beside the camera.';
    else if (reason.includes('cropped')) instruction = 'Ask your caregiver to move the camera farther back. Stay seated; do not move to chase the dots.';
    else if (reason.includes('closer')) instruction = 'Ask your caregiver to bring the camera closer while keeping the required area in view.';
    else if (reason.includes('Shoulders')) instruction = 'Adjust the stand to show both shoulders, elbows, wrists and hips. Keep your arms comfortably visible.';
    else if (reason.includes('No face')) instruction = 'Face the camera comfortably and check the lighting. No facial exercise is required.';
    else if (reason.includes('No body')) instruction = 'Adjust the camera to show your seated upper body. Do not stand up.';
    return { state: 'adjust', title: 'Adjust camera setup', instruction };
  }
  if (Number.isFinite(fps) && fps < 2) return { state: 'limited', title: 'Tracking updates are slow', instruction: 'Framing is visible, but these updates do not establish movement accuracy. No repetitions or clinical score are calculated.' };
  return { state: 'visible', title: 'Framing available', instruction: 'Keep the camera steady. Dots are model estimates, not a medical assessment.' };
}
