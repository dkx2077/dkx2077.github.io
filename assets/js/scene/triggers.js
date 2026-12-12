// Eligibility follows the controls immediately. Only the drawing interpolates the wind.
export const gale = wind => Math.abs(wind) >= 1.7;
export const sunsetOpen = (hour, season) => season === 'summer' && hour >= 18.25 && hour <= 18.75;
export const ridgeOpen = (hour, wind) => hour >= 5.5 && hour <= 7.5 && Math.abs(wind) <= 0.25;

export function bikeAt(i, x, y) {
  if (!i?.def.boxes) return false;
  // A key press targets the whole specimen. Pointer coordinates are in viewBox units.
  return i.def.boxes.some(([kind, l, t, w, h]) => {
    if (kind !== 'bicycle') return false;
    if (x == null) return true;
    const dx = (x - i.sx) / (i.k * i.face);
    const dy = (y - i.y - (i.bobY || 0)) / i.k;
    return dx >= l && dx <= l + w && dy >= t && dy <= t + h;
  });
}

// The camera pans and zooms after the first tap. Keep a short physical double-tap
// radius as well as the longer interval for following a rider or using its card.
export function baselineSequence() {
  let count = 0, last = -Infinity, anchor = null;
  function reset() {
    count = 0;
    last = -Infinity;
    anchor = null;
  }
  return {
    reset,
    follows(point, now) {
      return !!anchor && now - last <= 550 && Math.hypot(point.x - anchor.x, point.y - anchor.y) <= 18;
    },
    tap(point, now) {
      if (now - last >= 2800) reset();
      last = now;
      anchor = point ? { x: point.x, y: point.y } : null;
      if (++count < 3) return false;
      reset();
      return true;
    },
  };
}
