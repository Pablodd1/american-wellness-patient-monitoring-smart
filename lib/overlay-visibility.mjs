/** Face landmarks do not carry the pose visibility probability. */
export function overlayPointVisible(mode, point) {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y) &&
    point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1 &&
    (mode === 'face' || (Number.isFinite(point.visibility) && point.visibility >= 0.5));
}
