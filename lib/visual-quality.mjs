export const VISUAL_QUALITY_ALGORITHM = 'visual-framing-quality-v1';

const finitePoint = (point) =>
  point && Number.isFinite(point.x) && Number.isFinite(point.y);

function bounds(points) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerOffset: Math.hypot((minX + maxX) / 2 - 0.5, (minY + maxY) / 2 - 0.5),
  };
}

const rejected = (reason) => ({
  usable: false,
  reason,
  centerOffset: null,
  frameScale: null,
  landmarkCount: 0,
});

/**
 * Determines whether a detector result meets the demo acquisition geometry.
 * It does not score anatomy, movement, symptoms, or clinical status.
 */
export function measureVisualQuality(mode, detections) {
  if (!Array.isArray(detections) || detections.length === 0)
    return rejected(mode === 'face' ? 'No face detected' : 'No body detected');
  if (detections.length !== 1)
    return rejected(
      mode === 'face'
        ? 'More than one face detected'
        : 'More than one body detected',
    );
  const points = detections[0];
  const minimum = mode === 'face' ? 468 : 33;
  if (!Array.isArray(points) || points.length < minimum)
    return rejected('Incomplete landmark result');
  if (!points.every(finitePoint))
    return rejected('Invalid landmark coordinates');

  if (mode === 'face') {
    const box = bounds(points);
    if (
      box.minX < 0.02 ||
      box.maxX > 0.98 ||
      box.minY < 0.02 ||
      box.maxY > 0.98
    )
      return rejected('Face is cropped by the frame');
    if (box.width < 0.12 || box.height < 0.12)
      return rejected('Move the camera closer so the face is clear');
    return {
      usable: true,
      reason: 'Face framing available',
      centerOffset: box.centerOffset,
      frameScale: Math.sqrt(box.width * box.height),
      landmarkCount: points.length,
    };
  }

  // Shoulders, elbows, wrists, and hips for a supported seated observation.
  const required = [11, 12, 13, 14, 15, 16, 23, 24].map(
    (index) => points[index],
  );
  if (
    required.some(
      (point) =>
        !finitePoint(point) ||
        (Number.isFinite(point.visibility) && point.visibility < 0.5),
    )
  )
    return rejected('Shoulders, arms, and hips are not all visible');
  const box = bounds(required);
  if (box.minX < 0.02 || box.maxX > 0.98 || box.minY < 0.02 || box.maxY > 0.98)
    return rejected('Seated upper body is cropped by the frame');
  const shoulderWidth = Math.hypot(
    points[11].x - points[12].x,
    points[11].y - points[12].y,
  );
  if (shoulderWidth < 0.08)
    return rejected('Move the camera closer so the upper body is clear');
  const visible = points.filter(
    (point) => !Number.isFinite(point.visibility) || point.visibility >= 0.5,
  );
  return {
    usable: true,
    reason: 'Seated body framing available',
    centerOffset: box.centerOffset,
    frameScale: shoulderWidth,
    landmarkCount: visible.length,
  };
}

export function summarizeVisualQuality(samples) {
  const attempted = samples.length;
  const usableRows = samples.filter((sample) => sample.usable);
  const usable = usableRows.length;
  const first = samples[0]?.timeMs ?? 0;
  const last = samples.at(-1)?.timeMs ?? first;
  const observationSeconds = attempted > 1 ? (last - first) / 1000 : 0;
  const rejectionReasons = {};
  for (const sample of samples.filter((sample) => !sample.usable))
    rejectionReasons[sample.reason] =
      (rejectionReasons[sample.reason] ?? 0) + 1;
  const mean = (key) =>
    usable
      ? usableRows.reduce((sum, sample) => sum + sample[key], 0) / usable
      : null;
  return {
    attempted,
    usable,
    coveragePercent: attempted
      ? Math.round((usable / attempted) * 1000) / 10
      : null,
    observationSeconds,
    effectiveSampleFps:
      attempted > 1 && observationSeconds > 0
        ? (attempted - 1) / observationSeconds
        : null,
    gapsOver500ms: samples
      .slice(1)
      .filter((sample, index) => sample.timeMs - samples[index].timeMs > 500)
      .length,
    meanCenterOffset: mean('centerOffset'),
    meanFrameScale: mean('frameScale'),
    rejectionReasons,
  };
}
