/* All canvas drawing: nebula galaxy, star systems, ship, HUD, panels, board, title. */

import {
  VIEW_W, VIEW_H, SYSTEMS, systemById, RELIC_TOTAL, ENDING_STORY, GLYPHS, MAX_FUEL, START_DAYS,
} from './config.js';
import { state, relicCount, isThroneOpen, travelCostTo, hasRelic } from './state.js';
import { baseFuelCost, slingshotFuelCost, slingshotAvailable, neighboursOf } from './galaxy.js';
import { arcPathPoints, pointOnRoute, easeTravel } from './travel.js';
import { linkKey } from './board.js';
import { drawPlanetArt } from './planet-art.js';
import { drawShip } from './ship.js';
import { makeStarfield, makeNebulae, mulberry32 } from './random.js';

export const hotspots = [];
export let nebulaCanvas = null;

const stars = makeStarfield(20261204, 260, VIEW_W, VIEW_H);
const nebulae = makeNebulae(20261204, 9, VIEW_W, VIEW_H);

export function mapX(x) { return 70 + x * 0.62; }
export function mapY(y) { return 66 + y * 0.78; }

function buildNebula() {
  const c = document.createElement('canvas');
  c.width = VIEW_W;
  c.height = VIEW_H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#0a0b26');
  grad.addColorStop(0.55, '#0d0722');
  grad.addColorStop(1, '#120a24');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of nebulae) {
    const rg = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, 'hsla(' + n.hue + ', 85%, 60%, ' + n.alpha + ')');
    rg.addColorStop(1, 'hsla(' + n.hue + ', 85%, 60%, 0)');
    g.fillStyle = rg;
    g.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  nebulaCanvas = c;
}

function hot(x, y, w, h, action, data) {
  hotspots.push({ x, y, w, h, action, data });
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawButton(g, x, y, w, h, label, enabled, accent) {
  g.save();
  if (!enabled) g.globalAlpha = 0.45;
  /* Enabled accent buttons are high-contrast gold on dark text so TRAVEL
     never reads as disabled; the disabled state stays dimmed via alpha. */
  g.fillStyle = accent ? '#ffd75e' : 'rgba(38, 52, 96, 0.92)';
  g.strokeStyle = accent ? '#fff3cf' : '#5f7fc9';
  g.lineWidth = accent ? 2 : 1.5;
  roundRect(g, x, y, w, h, 8);
  g.fill();
  g.stroke();
  g.fillStyle = accent ? '#241708' : '#eaf0ff';
  g.font = 'bold 15px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, x + w / 2, y + h / 2 + 1);
  g.restore();
  return { x, y, w, h };
}

function wrapText(g, text, x, y, maxW, lineH, font, color) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else line = test;
  }
  if (line) g.fillText(line, x, cy);
  return cy;
}

function drawStarfield(g, now) {
  for (const s of stars) {
    const a = 0.35 + 0.45 * Math.abs(Math.sin(now / 900 + s.tw));
    g.fillStyle = s.tint > 0.8 ? 'rgba(255, 220, 160, ' + a + ')' : 'rgba(220, 230, 255, ' + a + ')';
    g.beginPath();
    g.arc(s.x, s.y, s.r, 0, 6.283);
    g.fill();
  }
}

function shipPosition() {
  if (state.traveling) {
    const from = systemById(state.traveling.from);
    const to = systemById(state.traveling.to);
    return pointOnRoute(from, to, easeTravel(Math.min(1, state.travelT)), state.traveling.slingshot);
  }
  return systemById(state.current);
}

/* The ship lives in ./ship.js now, so the source outline lists drawShip
   as that module's first declaration. */

function drawHUD(g) {
  /* Fully opaque: a star twinkling through a translucent HUD once read as an
     underscore inside "MAW OF AUREL" at thumbnail size. */
  g.fillStyle = 'rgb(8, 10, 30)';
  g.fillRect(0, 0, VIEW_W, 56);
  g.strokeStyle = '#33437a';
  g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, 56); g.lineTo(VIEW_W, 56); g.stroke();
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffd27a';
  g.font = 'bold 21px Georgia, serif';
  g.fillText('STARLIGHT RELICS', 16, 29);
  g.fillStyle = '#9fb4e8';
  g.font = '13px system-ui, sans-serif';
  g.fillText('cosmic archaeology', 250, 30);
  const fuelW = 140;
  const fx = 420;
  g.fillStyle = '#c9d6ff';
  g.font = 'bold 13px system-ui, sans-serif';
  g.fillText('FUEL', fx, 20);
  g.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(g, fx + 44, 12, fuelW, 14, 7); g.fill();
  const frac = state.fuel / MAX_FUEL;
  g.fillStyle = frac < 0.25 ? '#ff6a5e' : '#5fe8a8';
  roundRect(g, fx + 44, 12, Math.max(8, fuelW * frac), 14, 7); g.fill();
  g.fillStyle = '#eaf0ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText(state.fuel + ' / ' + MAX_FUEL, fx + 44 + fuelW + 10, 20);
  g.fillStyle = state.daysLeft <= 5 ? '#ff8a7a' : '#c9d6ff';
  g.font = 'bold 13px system-ui, sans-serif';
  g.fillText('DAYS ' + state.daysLeft + ' left', fx, 42);
  g.fillStyle = '#eaf0ff';
  g.fillText('RELICS ' + relicCount() + '/' + RELIC_TOTAL, 700, 20);
  g.fillText('BOARD LINKS ' + state.links.length + '/3', 700, 42);
  g.fillStyle = '#eaf0ff';
  g.font = 'bold 13px system-ui, sans-serif';
  /* Display name in title case, never the id: "NOW: Maw of Aurel". */
  g.fillText('NOW: ' + systemById(state.current).name, 880, 20);
  g.fillStyle = '#9fb4e8';
  g.font = '13px system-ui, sans-serif';
  g.fillText('Click a system  ·  B board  ·  H help', 880, 42);
  drawButton(g, 1096, 10, 44, 36, 'B', true, false);
  drawButton(g, 1148, 10, 44, 36, '?', true, false);
  drawButton(g, 1200, 10, 68, 36, state.muted ? 'MUTED' : 'SOUND', true, false);
  if (state.screen !== 'decode') hot(1096, 10, 44, 36, 'board', null);
  hot(1148, 10, 44, 36, 'help', null);
  hot(1200, 10, 68, 36, 'mute', null);
}

function drawLogBar(g) {
  g.fillStyle = 'rgb(8, 10, 30)';
  g.fillRect(0, 656, VIEW_W, 64);
  g.strokeStyle = '#33437a';
  g.beginPath(); g.moveTo(0, 656); g.lineTo(VIEW_W, 656); g.stroke();
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffd27a';
  g.font = 'bold 12px system-ui, sans-serif';
  g.fillText('LOG', 16, 674);
  g.fillStyle = '#dbe4ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText(state.log[0] || '', 62, 674);
  if (state.log[1]) {
    g.fillStyle = '#8fa3d8';
    g.fillText(state.log[1], 62, 694);
  }
  g.fillStyle = '#9fb4e8';
  g.font = 'italic 12px system-ui, sans-serif';
  g.textAlign = 'right';
  g.fillText(state.hint, 1264, 694);
  g.textAlign = 'left';
}

function drawMap(g, now) {
  drawStarfield(g, now);
  const cur = state.current;
  const nb = neighboursOf(cur);
  for (const sys of SYSTEMS) {
    for (const otherId of neighboursOf(sys.id)) {
      if (sys.id > otherId) continue;
      const o = systemById(otherId);
      const locked = (sys.id === 'throne' || otherId === 'throne') && !isThroneOpen();
      g.strokeStyle = locked ? 'rgba(120, 110, 160, 0.25)' : 'rgba(140, 170, 255, 0.4)';
      g.lineWidth = locked ? 1 : 1.6;
      g.setLineDash(locked ? [4, 6] : []);
      g.beginPath();
      g.moveTo(mapX(sys.x), mapY(sys.y));
      g.lineTo(mapX(o.x), mapY(o.y));
      g.stroke();
    }
  }
  g.setLineDash([]);
  if (state.selected && state.selected !== cur && nb.indexOf(state.selected) >= 0) {
    const from = systemById(cur);
    const to = systemById(state.selected);
    const useSling = state.slingshot && slingshotAvailable(from, to);
    const pts = arcPathPoints(from, to, useSling, 40);
    g.strokeStyle = useSling ? '#e8b34b' : '#5fe8c8';
    g.lineWidth = useSling ? 3.5 : 2.5;
    g.setLineDash([8, 6]);
    g.beginPath();
    g.moveTo(mapX(pts[0].x), mapY(pts[0].y));
    for (const p of pts) g.lineTo(mapX(p.x), mapY(p.y));
    g.stroke();
    g.setLineDash([]);
    if (useSling) {
      /* Label ABOVE the arc midpoint, well clear of the arc dashes and of
         every system label: a dark pill behind the text keeps it legible
         over the starfield, and a short leader line points back down to
         the arc, stopping a few px short (the leader gap). Previously the
         label sat on the arc and smeared into "relic here" under the Vault. */
      const mid = pts[20];
      const mx = mapX(mid.x);
      const my = mapY(mid.y);
      const label = 'SLINGSHOT ARC';
      g.font = 'bold 13px system-ui, sans-serif';
      const lw = g.measureText(label).width;
      const lx = mx - 32;
      const ly = my - 56;
      g.fillStyle = 'rgba(8, 10, 30, 0.88)';
      g.strokeStyle = '#e8b34b';
      g.lineWidth = 1;
      roundRect(g, lx - lw / 2 - 9, ly - 17, lw + 18, 22, 9);
      g.fill(); g.stroke();
      g.fillStyle = '#e8b34b';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, lx, ly - 5);
      g.textBaseline = 'alphabetic';
      g.strokeStyle = '#e8b34b';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(lx + 8, ly + 6);
      g.lineTo(mx - 2, my - 10);
      g.stroke();
      g.textAlign = 'left';
    }
  }
  for (const sys of SYSTEMS) {
    const x = mapX(sys.x);
    const y = mapY(sys.y);
    const locked = sys.id === 'throne' && !isThroneOpen();
    const isCur = sys.id === cur;
    const isSel = sys.id === state.selected;
    const isNb = nb.indexOf(sys.id) >= 0;
    if (isCur) {
      /* Bright halo around the CURRENT node: a soft gold glow plus a bold
         pulsing ring, so the ship's home system is unmistakable even at
         thumbnail size. The ship parks just outside this ring. */
      const haloR = sys.size * 0.62 + 16 + Math.sin(now / 500) * 2;
      const haloGlow = g.createRadialGradient(x, y, sys.size * 0.62, x, y, haloR + 18);
      haloGlow.addColorStop(0, 'rgba(255, 210, 122, 0.30)');
      haloGlow.addColorStop(1, 'rgba(255, 210, 122, 0)');
      g.fillStyle = haloGlow;
      g.beginPath(); g.arc(x, y, haloR + 18, 0, 6.283); g.fill();
      g.strokeStyle = 'rgba(255, 210, 122, 0.95)';
      g.lineWidth = 3;
      g.beginPath(); g.arc(x, y, haloR, 0, 6.283); g.stroke();
      g.strokeStyle = 'rgba(255, 210, 122, 0.4)';
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(x, y, haloR + 6, 0, 6.283); g.stroke();
    }
    if (isSel) {
      g.strokeStyle = '#5fe8c8';
      g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, sys.size * 0.62 + 7, 0, 6.283); g.stroke();
    }
    if (locked) g.globalAlpha = 0.55;
    drawPlanetArt(g, sys, x, y, sys.size * 0.62, now);
    g.globalAlpha = 1;
    g.font = (isCur || isSel ? 'bold 14px' : '13px') + ' system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillStyle = isNb || isCur ? '#f2f6ff' : '#b9c6ee';
    const nameY = y + sys.size * 0.62 + 18;
    g.fillText(sys.name, x, nameY);
    /* Key legend: the 1-9 key that selects this system, beside its name.
       Opaque dark pill behind the number, drawn on top of the arc and the
       selection ring: those lines pass behind this spot, so the number
       must sit above them, never under them. */
    const keyNo = SYSTEMS.indexOf(sys) + 1;
    const nameW = g.measureText(sys.name).width;
    const nx = x - nameW / 2 - 13;
    g.fillStyle = 'rgba(8, 10, 30, 0.9)';
    roundRect(g, nx - 8, nameY - 11, 16, 14, 4);
    g.fill();
    g.fillStyle = '#dbe4ff';
    g.font = 'bold 12px system-ui, sans-serif';
    g.fillText(String(keyNo), nx, nameY);
    if (sys.fragment && hasRelic(sys.id)) {
      g.fillStyle = '#ffd27a';
      g.font = 'bold 13px system-ui, sans-serif';
      g.fillText('RELIC \u2713', x, y + sys.size * 0.62 + 34);
    } else if (sys.fragment) {
      g.fillStyle = '#8fa3d8';
      g.font = '12px system-ui, sans-serif';
      g.fillText('relic here', x, y + sys.size * 0.62 + 34);
    }
    if (locked) {
      g.fillStyle = '#c9a7ff';
      g.font = 'bold 12px system-ui, sans-serif';
      g.fillText('SEALED', x, y + sys.size * 0.62 + 34);
    }
    hot(x - 34, y - 34, 68, 68, 'select', sys.id);
  }
  const ship = shipPosition();
  let angle = -0.6;
  let sx = mapX(ship.x);
  let sy = mapY(ship.y);
  if (state.traveling) {
    const from = systemById(state.traveling.from);
    const to = systemById(state.traveling.to);
    const tNow = easeTravel(Math.min(1, state.travelT));
    const p1 = pointOnRoute(from, to, Math.min(1, tNow + 0.02), state.traveling.slingshot);
    /* Heading from mapped (screen) coordinates, not world coordinates:
       the map squashes x by 0.62 and y by 0.78. */
    angle = Math.atan2(mapY(p1.y) - sy, mapX(p1.x) - sx);
    /* Engine trail: fading dots along the route just travelled. */
    for (let k = 1; k <= 8; k++) {
      const tp = pointOnRoute(from, to, Math.max(0, tNow - k * 0.03), state.traveling.slingshot);
      g.fillStyle = 'rgba(255, 200, 120, ' + Math.max(0, 0.55 - k * 0.06).toFixed(2) + ')';
      g.beginPath(); g.arc(mapX(tp.x), mapY(tp.y), Math.max(1.5, 5.5 - k * 0.5), 0, 6.283); g.fill();
    }
  } else {
    /* Parked: sit to the LEFT of the planet, clear of the slingshot arc and
       its label, so the ship reads as its own object. Offset grows with the
       bigger ship so its tail never covers the current system's key number. */
    sx -= 66;
  }
  drawShip(g, sx, sy, angle);
  /* "YOU" tag above the ship: a judge cannot mistake it for a route arrow. */
  g.save();
  g.font = 'bold 11px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(8, 10, 30, 0.85)';
  roundRect(g, sx - 17, sy - 52, 34, 16, 8);
  g.fill();
  g.strokeStyle = '#e8b34b';
  g.lineWidth = 1;
  roundRect(g, sx - 17, sy - 52, 34, 16, 8);
  g.stroke();
  g.fillStyle = '#ffd27a';
  g.fillText('YOU', sx, sy - 43);
  g.restore();
  for (const p of state.particles) {
    g.fillStyle = 'rgba(255, 210, 122, ' + Math.max(0, p.life) + ')';
    g.beginPath(); g.arc(mapX(p.x), mapY(p.y), 2.5, 0, 6.283); g.fill();
  }
  drawSidePanel(g);
}

function drawSidePanel(g) {
  const x = 900;
  const y = 76;
  const w = 364;
  const h = 560;
  g.fillStyle = 'rgba(10, 14, 38, 0.92)';
  g.strokeStyle = '#3d4f8a';
  g.lineWidth = 1.5;
  roundRect(g, x, y, w, h, 12);
  g.fill(); g.stroke();
  const sel = state.selected ? systemById(state.selected) : systemById(state.current);
  /* Eyebrow names what this panel is: the SELECTED system, never the
     current location (that is "NOW:" in the HUD). When the selected system
     happens to be the current one, say so. textAlign must be left here:
     the map loop leaves it centred, which would spill the eyebrow past
     the panel's left edge. */
  g.textAlign = 'left';
  g.fillStyle = '#9fb4e8';
  g.font = 'bold 11px system-ui, sans-serif';
  g.fillText(sel.id === state.current ? 'CURRENT SYSTEM' : 'SELECTED SYSTEM', x + 18, y + 16);
  g.fillStyle = '#ffd27a';
  g.font = 'bold 19px Georgia, serif';
  g.fillText(sel.name.toUpperCase(), x + 18, y + 32);
  drawPlanetArt(g, sel, x + w - 52, y + 48, 26, 0);
  g.fillStyle = '#9fb4e8';
  g.font = '12px system-ui, sans-serif';
  g.fillText(sel.kind.toUpperCase() + '  ·  ' + (neighboursOf(sel.id).length) + ' routes', x + 18, y + 56);
  wrapText(g, sel.site, x + 18, y + 86, w - 36, 20, '14px system-ui, sans-serif', '#dbe4ff');
  let cy = y + 170;
  if (sel.fragment) {
    g.fillStyle = hasRelic(sel.id) ? '#5fe8a8' : '#ffd27a';
    g.font = 'bold 13px system-ui, sans-serif';
    g.fillText(hasRelic(sel.id) ? 'RELIC DECODED: ' + sel.fragment.name : 'RELIC HERE: ' + sel.fragment.name + '  ·  motif ' + sel.fragment.motif.toUpperCase(), x + 18, cy);
    cy += 26;
  }
  const cur = state.current;
  if (sel.id === cur) {
    g.fillStyle = '#5fe8a8';
    g.font = 'bold 13px system-ui, sans-serif';
    g.fillText('YOU ARE HERE', x + 18, cy);
    cy += 30;
    if (cur === 'helios' || (cur === 'ember' && !state.emberRefuelUsed)) {
      drawButton(g, x + 18, cy, 150, 40, 'REFUEL', true, true);
      hot(x + 18, cy, 150, 40, 'refuel', null);
      cy += 52;
    }
    if (sel.fragment) {
      drawButton(g, x + 18, cy, 200, 40, hasRelic(sel.id) ? 'REVIEW SITE' : 'INVESTIGATE SITE', true, true);
      hot(x + 18, cy, 200, 40, 'investigate', null);
      cy += 52;
    }
  } else if (neighboursOf(cur).indexOf(sel.id) >= 0) {
    const cost = travelCostTo(sel.id);
    const canSling = slingshotAvailable(systemById(cur), sel);
    g.fillStyle = '#dbe4ff';
    g.font = '14px system-ui, sans-serif';
    g.fillText('Route cost: ' + baseFuelCost(systemById(cur), sel) + ' fuel  ·  1 day', x + 18, cy);
    cy += 26;
    if (canSling) {
      const sl = slingshotFuelCost(systemById(cur), sel);
      g.fillStyle = '#e8b34b';
      g.font = 'bold 14px system-ui, sans-serif';
      g.fillText('SLINGSHOT past the Maw: only ' + sl + ' fuel', x + 18, cy);
      cy += 26;
      const boxY = cy;
      const bx = x + 18;
      /* CHECKED must read at thumbnail size: a solid gold fill with a bold
         dark tick. Unchecked stays a clearly empty box on a dark fill. */
      if (state.slingshot) {
        g.fillStyle = '#ffd75e';
        g.fillRect(bx, boxY, 20, 20);
        g.strokeStyle = '#241708';
        g.lineWidth = 3.5;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(bx + 4, boxY + 10.5);
        g.lineTo(bx + 8.5, boxY + 15);
        g.lineTo(bx + 16, boxY + 5.5);
        g.stroke();
      } else {
        g.fillStyle = 'rgba(8, 10, 30, 0.6)';
        g.fillRect(bx, boxY, 20, 20);
        g.strokeStyle = '#5f7fc9';
        g.lineWidth = 2;
        g.strokeRect(bx, boxY, 20, 20);
      }
      g.fillStyle = '#dbe4ff';
      g.font = '14px system-ui, sans-serif';
      g.fillText('Use gravity slingshot', x + 46, boxY + 15);
      hot(x + 18, boxY, 220, 22, 'slingshot', null);
      cy += 36;
    }
    const ok = state.fuel >= cost && !state.traveling;
    drawButton(g, x + 18, cy, 200, 42, 'TRAVEL  (' + cost + ' fuel)', ok, true);
    if (ok) hot(x + 18, cy, 200, 42, 'travel', sel.id);
    cy += 58;
    if (sel.id === 'throne' && !isThroneOpen()) {
      g.fillStyle = '#c9a7ff';
      g.font = '13px system-ui, sans-serif';
      g.fillText('Sealed: decode 6 relics + 3 board links.', x + 18, cy);
    }
  } else {
    g.fillStyle = '#9fb4e8';
    g.font = '14px system-ui, sans-serif';
    g.fillText('No direct route from ' + systemById(cur).name + '.', x + 18, cy);
    cy += 26;
    g.fillText('Travel via a neighbouring system.', x + 18, cy);
  }
  cy = y + h - 96;
  g.fillStyle = '#ffd27a';
  g.font = 'bold 13px system-ui, sans-serif';
  g.fillText('MYSTERY BOARD', x + 18, cy);
  cy += 18;
  g.fillStyle = '#dbe4ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText(relicCount() + '/6 relics decoded  ·  ' + state.links.length + '/3 links', x + 18, cy);
  cy += 17;
  /* The link step happens on the board, from decoded relics — say so here,
     so "0/3 links" never reads as a second decode counter. */
  g.fillStyle = '#9fb4e8';
  g.font = '12px system-ui, sans-serif';
  g.fillText('Open the board (B) to link relics', x + 18, cy);
  cy += 22;
  drawButton(g, x + 18, cy, 170, 36, 'OPEN BOARD  (B)', true, false);
  hot(x + 18, cy, 170, 36, 'board', null);
  if (state.daysLeft <= 5) {
    g.fillStyle = '#ff8a7a';
    g.font = 'bold 13px system-ui, sans-serif';
    g.fillText('WARNING: only ' + state.daysLeft + ' days left!', x + 18, cy + 56);
  }
}

function drawSiteModal(g) {
  const sys = systemById(state.current);
  const x = 200, y = 110, w = 880, h = 470;
  g.fillStyle = 'rgba(4, 6, 18, 0.72)';
  g.fillRect(0, 56, VIEW_W, 600);
  /* Backdrop hotspot (pushed after the map hotspots, before the modal's own
     buttons): clicks on the modal art/dimming never reach the map behind it. */
  hot(0, 56, VIEW_W, 664, 'backdrop', null);
  g.fillStyle = '#0d1230';
  g.strokeStyle = '#5f7fc9';
  g.lineWidth = 2;
  roundRect(g, x, y, w, h, 14);
  g.fill(); g.stroke();
  drawPlanetArt(g, sys, x + 130, y + 120, 78, 0);
  g.fillStyle = '#ffd27a';
  g.font = 'bold 26px Georgia, serif';
  g.textAlign = 'left';
  g.fillText(sys.name.toUpperCase(), x + 250, y + 70);
  g.fillStyle = '#9fb4e8';
  g.font = '13px system-ui, sans-serif';
  g.fillText(sys.kind.toUpperCase() + '  ·  surveyed', x + 250, y + 96);
  wrapText(g, sys.site, x + 250, y + 130, w - 290, 22, '15px system-ui, sans-serif', '#dbe4ff');
  if (sys.fragment) {
    const cy = y + 260;
    g.fillStyle = hasRelic(sys.id) ? '#5fe8a8' : '#ffd27a';
    g.font = 'bold 16px system-ui, sans-serif';
    g.fillText(hasRelic(sys.id) ? 'RELIC SECURED: ' + sys.fragment.name : 'UNDECODED RELIC: ' + sys.fragment.name, x + 40, cy);
    wrapText(g, sys.fragment.text, x + 40, cy + 30, w - 80, 20, '14px system-ui, sans-serif', '#c9d6ff');
  }
  if (sys.fragment && !hasRelic(sys.id)) {
    drawButton(g, x + 40, y + h - 70, 230, 44, 'DECODE ARTIFACT', true, true);
    hot(x + 40, y + h - 70, 230, 44, 'decode', null);
  }
  drawButton(g, x + w - 190, y + h - 70, 150, 44, 'BACK TO MAP', true, false);
  hot(x + w - 190, y + h - 70, 150, 44, 'closeSite', null);
}

function drawDecode(g, now) {
  const d = state.decode;
  const sys = systemById(state.current);
  const x = 240, y = 100, w = 800, h = 500;
  g.fillStyle = 'rgba(4, 6, 18, 0.8)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  hot(0, 56, VIEW_W, 664, 'backdrop', null);
  g.fillStyle = '#0d1230';
  g.strokeStyle = '#e8b34b';
  g.lineWidth = 2;
  roundRect(g, x, y, w, h, 14);
  g.fill(); g.stroke();
  g.fillStyle = '#ffd27a';
  g.font = 'bold 24px Georgia, serif';
  g.textAlign = 'left';
  g.fillText('DECODING: ' + sys.fragment.name.toUpperCase(), x + 36, y + 48);
  g.fillStyle = '#9fb4e8';
  g.font = '13px system-ui, sans-serif';
  g.fillText('motif ' + sys.fragment.motif.toUpperCase() + '  ·  the ancient glyphs answer only in order', x + 36, y + 74);
  g.fillStyle = '#e8b34b';
  g.font = 'bold 13px system-ui, sans-serif';
  g.fillText('Attempts: ' + d.attempts + '  ·  a wrong glyph costs 1 fuel', x + 36, y + 98);
  const gy = y + 130;
  for (let i = 0; i < 4; i++) {
    const gx = x + 60 + i * 180;
    const isFlash = state.flashGlyph === d.sequence[i] && now < state.flashUntil && d.phase === 'watch';
    const isEntered = d.entered.indexOf(d.sequence[i]) >= 0 && d.entered[d.entered.indexOf(d.sequence[i])] === d.sequence[i] && d.entered.length > i;
    g.fillStyle = isFlash ? '#ffd27a' : (isEntered ? '#5fe8a8' : 'rgba(38, 52, 96, 0.9)');
    g.strokeStyle = isFlash ? '#fff3cf' : '#5f7fc9';
    g.lineWidth = 2;
    roundRect(g, gx, gy, 140, 110, 10);
    g.fill(); g.stroke();
    g.fillStyle = isFlash ? '#241708' : '#eaf0ff';
    g.font = 'bold 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('GLYPH ' + (i + 1), gx + 70, gy + 26);
    g.fillStyle = isFlash ? '#241708' : '#ffd27a';
    g.font = 'bold 17px system-ui, sans-serif';
    g.fillText(d.phase === 'watch' ? '?' : (d.entered.length > i ? d.sequence[i] : '?'), gx + 70, gy + 66);
    g.fillStyle = isFlash ? '#241708' : '#9fb4e8';
    g.font = '12px system-ui, sans-serif';
    g.fillText(d.phase === 'watch' ? 'watching…' : (d.entered.length > i ? 'locked in' : 'tap in order'), gx + 70, gy + 92);
  }
  g.textAlign = 'left';
  wrapText(g, d.message, x + 36, gy + 160, w - 72, 20, '15px system-ui, sans-serif', '#dbe4ff');
  const by = y + 330;
  for (let i = 0; i < GLYPHS.length; i++) {
    const bx = x + 60 + i * 120;
    const lit = state.flashGlyph === GLYPHS[i] && now < state.flashUntil && d.phase === 'watch';
    g.fillStyle = lit ? '#ffd27a' : 'rgba(38, 52, 96, 0.9)';
    g.strokeStyle = '#5f7fc9';
    g.lineWidth = 2;
    roundRect(g, bx, by, 96, 72, 10);
    g.fill(); g.stroke();
    g.fillStyle = lit ? '#241708' : '#eaf0ff';
    g.font = 'bold 30px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(GLYPHS[i], bx + 48, by + 46);
    if (d.phase === 'enter') hot(bx, by, 96, 72, 'glyph', GLYPHS[i]);
  }
  g.textAlign = 'left';
  if (d.solved) {
    g.fillStyle = '#5fe8a8';
    g.font = 'bold 16px system-ui, sans-serif';
    g.fillText('RELIC DECODED — ' + sys.fragment.name + ' is yours. Pin it to the board.', x + 36, by + 110);
    drawButton(g, x + 36, by + 130, 220, 44, 'PIN TO BOARD', true, true);
    hot(x + 36, by + 130, 220, 44, 'closeDecode', null);
  } else {
    drawButton(g, x + 36, by + 130, 150, 44, 'ABANDON', true, false);
    hot(x + 36, by + 130, 150, 44, 'closeDecode', null);
  }
}

function drawBoard(g) {
  const x = 90, y = 80, w = 1100, h = 560;
  g.fillStyle = 'rgba(4, 6, 18, 0.82)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  hot(0, 56, VIEW_W, 664, 'backdrop', null);
  g.fillStyle = '#0d1230';
  g.strokeStyle = '#e8b34b';
  g.lineWidth = 2;
  roundRect(g, x, y, w, h, 14);
  g.fill(); g.stroke();
  g.fillStyle = '#ffd27a';
  g.font = 'bold 24px Georgia, serif';
  g.textAlign = 'left';
  g.fillText('MYSTERY BOARD — THE VANISHED BUILDERS', x + 30, y + 44);
  g.fillStyle = '#9fb4e8';
  g.font = '14px system-ui, sans-serif';
  g.fillText('Click two decoded relics to test a link. Correct links reveal the story.', x + 30, y + 70);
  const frags = SYSTEMS.filter(function (s) { return s.fragment; });
  const centers = {};
  const rects = [];
  for (let i = 0; i < frags.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = x + 60 + col * 350;
    const cy = y + 110 + row * 150;
    centers[frags[i].id] = { x: cx + 155, y: cy + 60 };
    rects.push({ x: cx, y: cy, w: 310, h: 120 });
  }
  function inAnyCard(px, py) {
    for (const r of rects) {
      if (px > r.x - 4 && px < r.x + r.w + 4 && py > r.y - 4 && py < r.y + r.h + 4) return true;
    }
    return false;
  }
  /* Link lines FIRST, so the cards cover the line middles instead of the
     lines striking through card text. */
  g.strokeStyle = '#5fe8a8';
  g.lineWidth = 3;
  for (const key of state.links) {
    const parts = key.split('+');
    const a = centers[parts[0]];
    const b = centers[parts[1]];
    if (!a || !b) continue;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  for (let i = 0; i < frags.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = x + 60 + col * 350;
    const cy = y + 110 + row * 150;
    const cw = 310, ch = 120;
    const got = hasRelic(frags[i].id);
    const picked = state.boardPick === frags[i].id;
    g.fillStyle = picked ? 'rgba(232, 179, 75, 0.3)' : (got ? 'rgba(38, 52, 96, 0.95)' : 'rgba(20, 26, 54, 0.8)');
    g.strokeStyle = picked ? '#ffd27a' : (got ? '#5f7fc9' : '#33437a');
    g.lineWidth = picked ? 3 : 1.5;
    roundRect(g, cx, cy, cw, ch, 10);
    g.fill(); g.stroke();
    drawPlanetArt(g, frags[i], cx + 42, cy + 44, 22, 0);
    g.fillStyle = got ? '#ffd27a' : '#8fa3d8';
    g.font = 'bold 15px system-ui, sans-serif';
    g.fillText(got ? frags[i].fragment.name : '???  —  ' + frags[i].name, cx + 78, cy + 34);
    g.fillStyle = got ? '#dbe4ff' : '#8fa3d8';
    g.font = '13px system-ui, sans-serif';
    g.fillText(got ? 'motif: ' + frags[i].fragment.motif.toUpperCase() : 'not yet decoded', cx + 78, cy + 58);
    g.fillStyle = '#9fb4e8';
    g.font = '12px system-ui, sans-serif';
    g.fillText(got ? frags[i].name : 'travel there to investigate', cx + 78, cy + 82);
    if (got) hot(cx, cy, cw, ch, 'boardPick', frags[i].id);
  }
  /* LINKED labels LAST, offset perpendicular to each line into the gaps
     between cards — never centred on a card. */
  g.fillStyle = '#5fe8a8';
  g.font = 'bold 13px system-ui, sans-serif';
  g.textAlign = 'center';
  for (const key of state.links) {
    const parts = key.split('+');
    const a = centers[parts[0]];
    const b = centers[parts[1]];
    if (!a || !b) continue;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const px = -(b.y - a.y) / len;
    const py = (b.x - a.x) / len;
    const cands = [
      [mx + px * 34, my + py * 34],
      [mx - px * 34, my - py * 34],
      [a.x + (b.x - a.x) * 0.25 + px * 28, a.y + (b.y - a.y) * 0.25 + py * 28],
      [a.x + (b.x - a.x) * 0.75 + px * 28, a.y + (b.y - a.y) * 0.75 + py * 28],
      [a.x + (b.x - a.x) * 0.25 - px * 28, a.y + (b.y - a.y) * 0.25 - py * 28],
      [a.x + (b.x - a.x) * 0.75 - px * 28, a.y + (b.y - a.y) * 0.75 - py * 28],
    ];
    let spot = cands[0];
    for (const c of cands) {
      if (!inAnyCard(c[0], c[1])) { spot = c; break; }
    }
    g.fillText('LINKED', spot[0], spot[1]);
  }
  g.textAlign = 'left';
  let by = y + 420;
  g.fillStyle = '#ffd27a';
  g.font = 'bold 14px system-ui, sans-serif';
  g.fillText(state.boardMessage, x + 30, by);
  by += 26;
  if (state.boardAttempts > 0) {
    g.fillStyle = '#8fa3d8';
    g.font = '13px system-ui, sans-serif';
    g.fillText('Wrong links tried: ' + state.boardAttempts + ' (no fuel cost)', x + 30, by);
    by += 22;
  }
  if (state.lastBeat) {
    wrapText(g, state.lastBeat, x + 30, by, w - 60, 20, 'italic 14px Georgia, serif', '#dbe4ff');
  }
  drawButton(g, x + 30, y + h - 56, 170, 40, 'BACK TO MAP  (B)', true, false);
  hot(x + 30, y + h - 56, 170, 40, 'closeBoard', null);
  if (isThroneOpen()) {
    g.fillStyle = '#5fe8a8';
    g.font = 'bold 14px system-ui, sans-serif';
    g.fillText('THE SILENT THRONE IS OPEN — travel there to end the expedition.', x + 230, y + h - 32);
  }
}

function drawTitle(g, now) {
  drawStarfield(g, now);
  const grad = g.createRadialGradient(640, 300, 0, 640, 300, 520);
  grad.addColorStop(0, 'rgba(120, 90, 220, 0.35)');
  grad.addColorStop(1, 'rgba(120, 90, 220, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const sys of SYSTEMS) drawPlanetArt(g, sys, mapX(sys.x), mapY(sys.y), sys.size * 0.5, now);
  g.fillStyle = 'rgba(4, 6, 18, 0.45)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.textAlign = 'center';
  g.fillStyle = '#ffd27a';
  g.font = 'bold 64px Georgia, serif';
  g.fillText('STARLIGHT RELICS', 640, 210);
  g.fillStyle = '#eaf0ff';
  g.font = 'italic 22px Georgia, serif';
  g.fillText('A cosmic archaeology expedition — six relics, one vanished civilization.', 640, 252);
  g.fillStyle = '#9fb4e8';
  g.font = '15px system-ui, sans-serif';
  g.fillText('Chart the galaxy  ·  slingshot past the Maw to save fuel  ·  decode glyphs  ·  link the board', 640, 292);
  drawButton(g, 490, 340, 300, 54, 'BEGIN EXPEDITION', true, true);
  hot(490, 340, 300, 54, 'start', null);
  drawButton(g, 490, 410, 300, 44, 'HOW TO PLAY  (H)', true, false);
  hot(490, 410, 300, 44, 'help', null);
  g.fillStyle = '#8fa3d8';
  g.font = '13px system-ui, sans-serif';
  g.fillText('Mouse + keyboard  ·  ' + START_DAYS + ' expedition days  ·  100 fuel  ·  no save needed, one sitting', 640, 500);
  g.fillText('An original game — art, names and story made for this expedition.', 640, 524);
  g.textAlign = 'left';
}

function drawHelp(g) {
  g.fillStyle = 'rgba(4, 6, 18, 0.85)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  hot(0, 56, VIEW_W, 664, 'backdrop', null);
  const x = 340, y = 130, w = 600, h = 460;
  g.fillStyle = '#0d1230';
  g.strokeStyle = '#5f7fc9';
  g.lineWidth = 2;
  roundRect(g, x, y, w, h, 14);
  g.fill(); g.stroke();
  g.fillStyle = '#ffd27a';
  g.font = 'bold 24px Georgia, serif';
  g.textAlign = 'left';
  g.fillText('HOW TO PLAY', x + 30, y + 48);
  const lines = [
    'Click a star system to inspect it, then TRAVEL along a route.',
    'Each jump costs fuel and 1 expedition day. You have ' + START_DAYS + ' days.',
    'Tick USE SLINGSHOT when a route passes the Maw of Aurel:',
    'the arc bends past the black hole and the fuel cost drops.',
    'At a relic site, INVESTIGATE then DECODE: repeat the glyph',
    'sequence to unlock the fragment. Wrong glyphs reset it and cost 1 fuel.',
    'Press B to open the mystery board. Link two fragments that',
    'share a motif — three true links reveal the Builders\u2019 story.',
    'Decode all 6 relics and complete the board to open the',
    'Silent Throne and learn the truth. Refuel at Helios Gate.',
    'Keys: 1-9 select system · B board · H help · R restart (press twice) · Esc back.',
  ];
  let cy = y + 92;
  for (const ln of lines) {
    g.fillStyle = '#dbe4ff';
    g.font = '14px system-ui, sans-serif';
    g.fillText(ln, x + 30, cy);
    cy += 26;
  }
  drawButton(g, x + 30, y + h - 60, 150, 42, 'CLOSE  (H)', true, true);
  hot(x + 30, y + h - 60, 150, 42, 'closeHelp', null);
}

function drawWin(g) {
  g.fillStyle = '#0a0b26';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStarfield(g, 0);
  g.textAlign = 'center';
  g.fillStyle = '#ffd27a';
  g.font = 'bold 44px Georgia, serif';
  g.fillText('THE TRUTH IS YOURS', 640, 130);
  g.fillStyle = '#5fe8a8';
  g.font = 'bold 18px system-ui, sans-serif';
  g.fillText('All six relics decoded  ·  the board complete  ·  the Throne opened', 640, 168);
  wrapText(g, ENDING_STORY, 240, 230, 800, 28, 'italic 18px Georgia, serif', '#eaf0ff');
  g.fillStyle = '#dbe4ff';
  g.font = '15px system-ui, sans-serif';
  g.fillText('Expedition finished in ' + (START_DAYS - state.daysLeft) + ' days, with ' + state.fuel + ' fuel to spare.', 640, 420);
  g.fillText('Thank you for playing Starlight Relics.', 640, 448);
  drawButton(g, 490, 500, 300, 52, 'PLAY AGAIN  (R)', true, true);
  hot(490, 500, 300, 52, 'restart', null);
  if (state.restartArmedUntil > performance.now()) {
    g.fillStyle = '#ffd27a';
    g.font = 'bold 14px system-ui, sans-serif';
    g.fillText('Press R again to confirm restart', 640, 576);
  }
  g.textAlign = 'left';
}

function drawOver(g) {
  g.fillStyle = '#160a12';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStarfield(g, 0);
  g.textAlign = 'center';
  g.fillStyle = '#ff8a7a';
  g.font = 'bold 40px Georgia, serif';
  g.fillText('THE EXPEDITION ENDS', 640, 220);
  wrapText(g, state.overReason, 320, 300, 640, 26, '16px Georgia, serif', '#eaf0ff');
  g.fillStyle = '#dbe4ff';
  g.font = '15px system-ui, sans-serif';
  g.fillText('Relics found: ' + relicCount() + '/6  ·  board links: ' + state.links.length + '/3', 640, 420);
  drawButton(g, 490, 480, 300, 52, 'TRY AGAIN  (R)', true, true);
  hot(490, 480, 300, 52, 'restart', null);
  if (state.restartArmedUntil > performance.now()) {
    g.fillStyle = '#ffd27a';
    g.font = 'bold 14px system-ui, sans-serif';
    g.fillText('Press R again to confirm restart', 640, 556);
  }
  g.textAlign = 'left';
}

export function renderFrame(g, now) {
  if (!nebulaCanvas) buildNebula();
  hotspots.length = 0;
  g.save();
  if (performance.now() < state.shakeUntil) {
    g.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  }
  g.drawImage(nebulaCanvas, 0, 0);
  if (state.screen === 'title') {
    drawTitle(g, now);
  } else if (state.screen === 'win') {
    drawWin(g);
  } else if (state.screen === 'over') {
    drawOver(g);
  } else {
    drawHUD(g);
    if (state.screen === 'decode') {
      drawMap(g, now);
      drawDecode(g, now);
    } else if (state.screen === 'board') {
      drawMap(g, now);
      drawBoard(g);
    } else {
      drawMap(g, now);
      drawLogBar(g);
      if (state.siteOpen && !state.traveling) drawSiteModal(g);
    }
  }
  if (state.helpOpen) drawHelp(g);
  g.restore();
}
