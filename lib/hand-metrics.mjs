/** @typedef {{x:number,y:number,z?:number}} Point */
export const HAND_ALGORITHM = 'hand-aperture-2d-v1';

/** Geometric acquisition checks, NOT calibrated clinical confidence.
 * @param {Point[][]} hands @param {number} width @param {number} height
 */
export function measureHand(hands, width, height) {
  const invalid = (reason) => ({ reason, ratio: null });
  if (!(width > 0 && height > 0)) return invalid('Missing image dimensions');
  if (hands.length !== 1)
    return invalid(hands.length ? 'Show only one hand' : 'No hand detected');
  const p = hands[0];
  if (
    p.length !== 21 ||
    p.some((v) => !Number.isFinite(v.x) || !Number.isFinite(v.y))
  )
    return invalid('Invalid landmarks');
  if (p.some((v) => v.x < 0.03 || v.x > 0.97 || v.y < 0.03 || v.y > 0.97))
    return invalid('Keep the whole hand inside the picture');
  const distance = (a, b) =>
    Math.hypot((p[a].x - p[b].x) * width, (p[a].y - p[b].y) * height);
  const palm = distance(5, 17);
  if (palm < Math.min(width, height) * 0.04)
    return invalid('Hand too small or turned edge-on');
  return { reason: 'Geometric checks passed', ratio: distance(4, 8) / palm };
}

/** @typedef {{timeMs:number,ratio:number|null,reason:string}} Sample */
/** @param {Sample[]} samples */
export function summarizeHands(samples) {
  const values = samples.flatMap((s) =>
    s.ratio !== null && Number.isFinite(s.ratio) ? [s.ratio] : [],
  );
  const reasons = {};
  for (const s of samples)
    if (s.ratio === null) reasons[s.reason] = (reasons[s.reason] ?? 0) + 1;
  const spanMs =
    samples.length > 1 ? samples.at(-1).timeMs - samples[0].timeMs : 0;
  const gaps = samples
    .slice(1)
    .filter((s, i) => s.timeMs - samples[i].timeMs > 500).length;
  return {
    attempted: samples.length,
    usable: values.length,
    coveragePercent: samples.length
      ? Math.round((values.length / samples.length) * 100)
      : null,
    observationSeconds: Math.max(0, spanMs / 1000),
    effectiveSampleFps:
      spanMs > 0 ? ((samples.length - 1) * 1000) / spanMs : null,
    gapsOver500ms: gaps,
    rejectionReasons: reasons,
    meanAperture: values.length
      ? values.reduce((a, b) => a + b, 0) / values.length
      : null,
    minAperture: values.length ? Math.min(...values) : null,
    maxAperture: values.length ? Math.max(...values) : null,
  };
}
