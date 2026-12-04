/* Travel physics: ship position along a straight route or a slingshot arc. */

import { slingshotControlPoint } from './galaxy.js';

export function pointOnRoute(from, to, t, slingshot) {
  if (!slingshot) {
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  }
  const c = slingshotControlPoint(from, to);
  const u = 1 - t;
  return {
    x: u * u * from.x + 2 * u * t * c.x + t * t * to.x,
    y: u * u * from.y + 2 * u * t * c.y + t * t * to.y,
  };
}

export function arcPathPoints(from, to, slingshot, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(pointOnRoute(from, to, i / steps, slingshot));
  return pts;
}

export function easeTravel(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
