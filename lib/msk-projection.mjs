// Image-plane geometry only. Not anatomical range of motion or a clinical score.
export const MSK_ALGORITHM = 'msk-elbow-image-angle-v1';
export const UPPER_BODY_EDGES = [
  [7, 8],
  [7, 11],
  [8, 12],
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
];

// A frontal image-plane head/shoulder alignment feature. Not cervical ROM or swallowing physiology.
export function measureHeadAlignment(detections,width,height) {
  if(!Array.isArray(detections)||detections.length!==1||![width,height].every(n=>Number.isFinite(n)&&n>0))return null;
  const p=detections[0]; if(![7,8,11,12].every(i=>p?.[i]&&[p[i].x,p[i].y,p[i].visibility].every(Number.isFinite)&&p[i].visibility>=0.7&&p[i].x>=.02&&p[i].x<=.98&&p[i].y>=.02&&p[i].y<=.98))return null;
  const dx=((p[7].x+p[8].x)-(p[11].x+p[12].x))*width/2;
  const dy=((p[11].y+p[12].y)-(p[7].y+p[8].y))*height/2;
  if(dy<height*.06||Math.abs(p[11].x-p[12].x)*width<width*.06)return null;
  return Math.atan2(dx,dy)*180/Math.PI;
}

export function projectedAngle(a, b, c, width, height) {
  if (![width, height].every((v) => Number.isFinite(v) && v > 0)) return null;
  if (
    ![a, b, c].every(
      (p) =>
        p &&
        Number.isFinite(p.x) &&
        Number.isFinite(p.y) &&
        p.x >= 0.02 &&
        p.x <= 0.98 &&
        p.y >= 0.02 &&
        p.y <= 0.98 &&
        Number.isFinite(p.visibility) &&
        p.visibility >= 0.7,
    )
  )
    return null;
  const u = [(a.x - b.x) * width, (a.y - b.y) * height];
  const v = [(c.x - b.x) * width, (c.y - b.y) * height];
  const lu = Math.hypot(...u),
    lv = Math.hypot(...v);
  // Reject collapsed/foreshortened projected segments; not a depth guarantee.
  const minimum = Math.max(width, height) * 0.025;
  if (lu < minimum || lv < minimum) return null;
  return (
    (Math.acos(
      Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv))),
    ) *
      180) /
    Math.PI
  );
}

export function measureMskProjection(detections, width, height, framingUsable) {
  const empty = { left: null, right: null };
  if (!framingUsable || !Array.isArray(detections) || detections.length !== 1)
    return empty;
  const p = detections[0];
  if (!Array.isArray(p) || p.length < 33) return empty;
  return {
    left: projectedAngle(p[11], p[13], p[15], width, height),
    right: projectedAngle(p[12], p[14], p[16], width, height),
  };
}
