type Sample = {
  timeMs: number;
  usable: boolean;
  msk?: { left: number | null; right: number | null };
};

// Describes the projection only. Heuristics for rehearsal, not clinical thresholds.
export function movementEvidence(samples: Sample[]) {
  let interruptions = 0,
    paired = 0;
  const arms = [arm(), arm()];
  function arm() {
    let base: number | undefined,
      since: number | undefined,
      bent = false,
      changes = 0;
    const window: number[] = [];
    return {
      reset() {
        base = since = undefined;
        bent = false;
        window.length = 0;
      },
      observe(value: number, time: number) {
        window.push(value);
        if (window.length < 3) return;
        if (window.length > 3) window.shift();
        const median = [...window].sort((a, b) => a - b)[1];
        if (base === undefined) {
          if (Math.max(...window) - Math.min(...window) <= 6) base = median;
          return;
        }
        const sustained = bent
          ? Math.abs(base - median) <= 6
          : base - median >= 12;
        if (!sustained) {
          since = undefined;
          return;
        }
        since ??= time;
        if (time - since < 250) return;
        if (bent) changes++;
        bent = !bent;
        since = undefined;
      },
      count: () => changes,
    };
  }
  let last: number | undefined;
  for (const s of samples) {
    const l = s.msk?.left,
      r = s.msk?.right;
    const valid =
      s.usable &&
      Number.isFinite(s.timeMs) &&
      l != null &&
      r != null &&
      l >= 0 &&
      l <= 180 &&
      r >= 0 &&
      r <= 180;
    if (
      last !== undefined &&
      (!valid || s.timeMs <= last || s.timeMs - last > 500)
    ) {
      interruptions++;
      arms.forEach((a) => a.reset());
    }
    if (!valid) {
      last = undefined;
      continue;
    }
    last = s.timeMs;
    paired++;
    arms[0].observe(l, last);
    arms[1].observe(r, last);
  }
  const [left, right] = arms.map((a) => a.count());
  const result = !paired
    ? 'No usable arm signal'
    : left + right === 0
      ? 'No sustained bend and return detected'
      : !left || !right
        ? 'One-sided change only'
        : 'Changes seen on both sides';
  return {
    left,
    right,
    paired,
    interruptions,
    description:
      result +
      ' · projected patterns L ' +
      left +
      ' / R ' +
      right +
      ' · tracking breaks ' +
      interruptions +
      '. No verified repetitions.',
  };
}
