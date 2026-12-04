/* Galaxy route math: distances, fuel costs, gravity-slingshot detection. */

import { ROUTES, systemById } from './config.js';

export function routeDistance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function baseFuelCost(a, b) {
  return 6 + Math.round(routeDistance(a, b) / 42);
}

export function slingshotFuelCost(a, b) {
  return Math.max(3, Math.round(baseFuelCost(a, b) * 0.6));
}

export function distancePointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = 0;
  if (len2 > 0) t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
}

export function slingshotAvailable(a, b) {
  if (a.id === 'maw' || b.id === 'maw') return true;
  const maw = systemById('maw');
  return distancePointToSegment(maw.x, maw.y, a.x, a.y, b.x, b.y) < 260;
}

export function slingshotControlPoint(a, b) {
  const maw = systemById('maw');
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  return { x: mx + (maw.x - mx) * 0.85, y: my + (maw.y - my) * 0.85 };
}

export function neighboursOf(id) {
  const out = [];
  for (const r of ROUTES) {
    if (r[0] === id) out.push(r[1]);
    else if (r[1] === id) out.push(r[0]);
  }
  return out;
}
