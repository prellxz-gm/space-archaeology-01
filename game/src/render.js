/* All canvas drawing: nebula galaxy, star systems, ship, HUD, panels, board, title. */

import {
  VIEW_W, VIEW_H, SYSTEMS, systemById, RELIC_TOTAL, ENDING_STORY, GLYPHS, MAX_FUEL,
} from './config.js';
import { state, relicCount, isThroneOpen, travelCostTo, hasRelic } from './state.js';
import { baseFuelCost, slingshotFuelCost, slingshotAvailable, neighboursOf } from './galaxy.js';
import { arcPathPoints, pointOnRoute, easeTravel } from './travel.js';
import { linkKey } from './board.js';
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
  g.fillStyle = accent ? '#e8b34b' : 'rgba(38, 52, 96, 0.92)';
  g.strokeStyle = accent ? '#ffe1a0' : '#5f7fc9';
  g.lineWidth = 1.5;
  roundRect(g, x, y, w, h, 8);
  g.fill();
  g.stroke();
  g.fillStyle = accent ? '#241708' : '#eaf0ff';
  g.font = 'bold 15px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, x + w / 2, y + h / 2 + 1);
  g.restore();
  if (enabled) hot(x, y, w, h, 'button', label);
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

function drawPlanetArt(g, sys, cx, cy, r, now) {
  g.save();
  g.translate(cx, cy);
  if (sys.kind === 'blackhole') {
    const glow = g.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.4);
    glow.addColorStop(0, 'rgba(183, 140, 255, 0.55)');
    glow.addColorStop(1, 'rgba(183, 140, 255, 0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(0, 0, r * 2.4, 0, 6.283); g.fill();
    g.save();
    g.rotate(Math.sin(now / 2400) * 0.15);
    g.strokeStyle = '#c9a7ff';
    g.lineWidth = r * 0.28;
    g.beginPath(); g.ellipse(0, 0, r * 1.7, r * 0.55, 0, 0, 6.283); g.stroke();
    g.strokeStyle = '#7a4fd0';
    g.lineWidth = r * 0.12;
    g.beginPath(); g.ellipse(0, 0, r * 2.1, r * 0.7, 0, 0, 6.283); g.stroke();
    g.restore();
    g.fillStyle = '#050208';
    g.beginPath(); g.arc(0, 0, r * 0.8, 0, 6.283); g.fill();
    g.strokeStyle = '#e8d8ff';
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, 0, r * 0.8, 0, 6.283); g.stroke();
  } else if (sys.kind === 'gate') {
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
    glow.addColorStop(0, 'rgba(255, 210, 122, 0.8)');
    glow.addColorStop(1, 'rgba(255, 210, 122, 0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(0, 0, r * 2.2, 0, 6.283); g.fill();
    g.fillStyle = '#fff3cf';
    g.beginPath(); g.arc(0, 0, r * 0.7, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(255, 210, 122, 0.9)';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + now / 9000;
      g.beginPath();
      g.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      g.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5);
      g.stroke();
    }
  } else {
    const grad = g.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
    grad.addColorStop(0, sys.color);
    grad.addColorStop(1, '#1a1430');
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.ellipse(-r * 0.3, -r * 0.45, r * 0.55, r * 0.3, -0.5, 0, 6.283); g.fill();
    if (sys.kind === 'deadworld') {
      g.fillStyle = 'rgba(20, 16, 10, 0.55)';
      for (let i = 0; i < 5; i++) {
        g.beginPath(); g.arc(-r * 0.5 + i * r * 0.28, r * 0.25, r * 0.13, 0, 6.283); g.fill();
      }
      g.strokeStyle = 'rgba(230, 220, 190, 0.7)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(-r * 0.6, r * 0.55); g.lineTo(r * 0.2, r * 0.1); g.lineTo(r * 0.7, r * 0.45); g.stroke();
    } else if (sys.kind === 'moon') {
      g.strokeStyle = 'rgba(10, 10, 20, 0.8)';
      g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(-r * 0.2, -r); g.lineTo(r * 0.1, 0); g.lineTo(-r * 0.4, r); g.stroke();
      g.fillStyle = 'rgba(160, 180, 255, 0.5)';
      g.beginPath(); g.arc(r * 0.55, r * 0.4, r * 0.18, 0, 6.283); g.fill();
    } else if (sys.kind === 'signal') {
      g.strokeStyle = 'rgba(95, 232, 200, 0.85)';
      g.lineWidth = 1.5;
      for (let i = 1; i <= 3; i++) {
        g.beginPath(); g.arc(0, 0, r + i * 7, -0.6, 0.6); g.stroke();
        g.beginPath(); g.arc(0, 0, r + i * 7, Math.PI - 0.6, Math.PI + 0.6); g.stroke();
      }
    } else if (sys.kind === 'fleet') {
      g.fillStyle = '#2a1c12';
      for (let i = 0; i < 4; i++) {
        const a = -0.9 + i * 0.6;
        g.save();
        g.translate(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
        g.rotate(a + 1.57);
        g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(-5, 6); g.closePath(); g.fill();
        g.restore();
      }
      g.fillStyle = 'rgba(224, 138, 90, 0.9)';
      g.beginPath(); g.arc(0, 0, r * 0.22, 0, 6.283); g.fill();
    } else if (sys.kind === 'vault') {
      g.fillStyle = 'rgba(30, 20, 5, 0.8)';
      g.fillRect(-r * 0.3, -r * 0.15, r * 0.6, r * 0.7);
      g.strokeStyle = '#ffe1a0';
      g.lineWidth = 2;
      g.strokeRect(-r * 0.3, -r * 0.15, r * 0.6, r * 0.7);
      g.beginPath(); g.arc(0, r * 0.2, r * 0.1, 0, 6.283); g.stroke();
    } else if (sys.kind === 'ringed') {
      g.strokeStyle = 'rgba(255, 190, 140, 0.9)';
      g.lineWidth = 3;
      g.beginPath(); g.ellipse(0, 0, r * 1.8, r * 0.5, -0.35, 0, 6.283); g.stroke();
      g.strokeStyle = 'rgba(255, 190, 140, 0.4)';
      g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(0, 0, r * 2.1, r * 0.62, -0.35, 0, 6.283); g.stroke();
    } else if (sys.kind === 'throne') {
      g.strokeStyle = 'rgba(201, 167, 255, 0.95)';
      g.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(i * r * 0.35, -r * 0.7);
        g.lineTo(i * r * 0.45, -r * 1.35);
        g.stroke();
      }
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, r * 2);
      glow.addColorStop(0, 'rgba(201, 167, 255, 0.35)');
      glow.addColorStop(1, 'rgba(201, 167, 255, 0)');
      g.fillStyle = glow;
      g.beginPath(); g.arc(0, 0, r * 2, 0, 6.283); g.fill();
    }
  }
  g.restore();
}

function shipPosition() {
  if (state.traveling) {
    const from = systemById(state.traveling.from);
    const to = systemById(state.traveling.to);
    return pointOnRoute(from, to, easeTravel(Math.min(1, state.travelT)), state.traveling.slingshot);
  }
  return systemById(state.current);
}

function drawShip(g, x, y, angle) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = '#ffe9b0';
  g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, -7); g.lineTo(-4, 0); g.lineTo(-9, 7); g.closePath(); g.fill();
  g.strokeStyle = '#e8b34b';
  g.lineWidth = 1.5;
  g.stroke();
  g.restore();
}

function drawHUD(g) {
  g.fillStyle = 'rgba(8, 10, 30, 0.88)';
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
  g.fillText('cosmic archaeology', 218, 30);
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
  g.fillStyle = '#9fb4e8';
  g.font = '13px system-ui, sans-serif';
  g.fillText('NOW: ' + systemById(state.current).name.toUpperCase(), 880, 20);
  g.fillText('Click a system  ·  B board  ·  H help', 880, 42);
  drawButton(g, 1120, 10, 44, 36, 'B', true, false);
  drawButton(g, 1172, 10, 44, 36, '?', true, false);
  drawButton(g, 1224, 10, 44, 36, state.muted ? 'X' : 'S', true, false);
  hot(1120, 10, 44, 36, 'board', null);
  hot(1172, 10, 44, 36, 'help', null);
  hot(1224, 10, 44, 36, 'mute', null);
}

function drawLogBar(g) {
  g.fillStyle = 'rgba(8, 10, 30, 0.88)';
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
      const mid = pts[20];
      g.fillStyle = '#e8b34b';
      g.font = 'bold 13px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('SLINGSHOT ARC — fuel saved', mapX(mid.x), mapY(mid.y) - 14);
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
      g.strokeStyle = 'rgba(255, 210, 122, 0.7)';
      g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, sys.size * 0.62 + 12 + Math.sin(now / 500) * 2, 0, 6.283); g.stroke();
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
    g.fillText(sys.name, x, y + sys.size * 0.62 + 18);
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
  let angle = 0;
  if (state.traveling) {
    const from = systemById(state.traveling.from);
    const to = systemById(state.traveling.to);
    const p1 = pointOnRoute(from, to, Math.min(1, easeTravel(Math.min(1, state.travelT)) + 0.02), state.traveling.slingshot);
    angle = Math.atan2(p1.y - ship.y, p1.x - ship.x);
    g.fillStyle = 'rgba(255, 233, 176, 0.5)';
    g.beginPath(); g.arc(mapX(ship.x), mapY(ship.y), 4 + Math.random() * 3, 0, 6.283); g.fill();
  }
  drawShip(g, mapX(ship.x), mapY(ship.y), angle);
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
  g.fillStyle = '#ffd27a';
  g.font = 'bold 19px Georgia, serif';
  g.textAlign = 'left';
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
    if (sel.fragment && !hasRelic(sel.id)) {
      drawButton(g, x + 18, cy, 200, 40, 'INVESTIGATE SITE', true, true);
      hot(x + 18, cy, 200, 40, 'investigate', null);
    } else if (sel.fragment) {
      g.fillStyle = '#9fb4e8';
      g.font = '13px system-ui, sans-serif';
      g.fillText('Fragment already pinned to the board.', x + 18, cy + 20);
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
      g.strokeStyle = state.slingshot ? '#e8b34b' : '#5f7fc9';
      g.lineWidth = 2;
      g.strokeRect(x + 18, boxY, 20, 20);
      if (state.slingshot) {
        g.fillStyle = '#e8b34b';
        g.fillRect(x + 22, boxY + 4, 12, 12);
      }
      g.fillStyle = '#dbe4ff';
      g.font = '14px system-ui, sans-serif';
      g.fillText('Use gravity slingshot', x + 46, boxY + 15);
      hot(x + 18, boxY, 220, 22, 'slingshot', null);
      cy += 36;
    }
    const ok = state.fuel >= cost && !state.traveling;
    drawButton(g, x + 18, cy, 200, 42, 'TRAVEL  (' + cost + ' fuel)', ok, true);
    hot(x + 18, cy, 200, 42, 'travel', sel.id);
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
  cy += 20;
  g.fillStyle = '#dbe4ff';
  g.font = '13px system-ui, sans-serif';
  g.fillText(relicCount() + '/6 relics decoded  ·  ' + state.links.length + '/3 links found', x + 18, cy);
  cy += 30;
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
  for (let i = 0; i < frags.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = x + 60 + col * 350;
    const cy = y + 110 + row * 150;
    const cw = 310, ch = 120;
    centers[frags[i].id] = { x: cx + cw / 2, y: cy + ch / 2 };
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
  g.strokeStyle = '#5fe8a8';
  g.lineWidth = 3;
  for (const key of state.links) {
    const parts = key.split('+');
    const a = centers[parts[0]];
    const b = centers[parts[1]];
    if (!a || !b) continue;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    g.fillStyle = '#5fe8a8';
    g.font = 'bold 13px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('LINKED', (a.x + b.x) / 2, (a.y + b.y) / 2 - 8);
    g.textAlign = 'left';
  }
  let by = y + 420;
  g.fillStyle = '#ffd27a';
  g.font = 'bold 14px system-ui, sans-serif';
  g.fillText(state.boardMessage, x + 30, by);
  by += 26;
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
  g.fillText('Mouse + keyboard  ·  30 expedition days  ·  100 fuel  ·  no save needed, one sitting', 640, 500);
  g.fillText('An original game — art, names and story made for this expedition.', 640, 524);
  g.textAlign = 'left';
}

function drawHelp(g) {
  g.fillStyle = 'rgba(4, 6, 18, 0.85)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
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
    'Each jump costs fuel and 1 expedition day. You have 30 days.',
    'Tick USE SLINGSHOT when a route passes the Maw of Aurel:',
    'the arc bends past the black hole and the fuel cost drops.',
    'At a relic site, INVESTIGATE then DECODE: repeat the glyph',
    'sequence to unlock the fragment. Wrong glyphs reset it.',
    'Press B to open the mystery board. Link two fragments that',
    'share a motif — three true links reveal the Builders\u2019 story.',
    'Decode all 6 relics and complete the board to open the',
    'Silent Throne and learn the truth. Refuel at Helios Gate.',
    'Keys: 1-9 select system · B board · H help · R restart · Esc back.',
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
  g.fillText('Expedition finished in ' + (30 - state.daysLeft) + ' days, with ' + state.fuel + ' fuel to spare.', 640, 420);
  g.fillText('Thank you for playing Starlight Relics.', 640, 448);
  drawButton(g, 490, 500, 300, 52, 'PLAY AGAIN  (R)', true, true);
  hot(490, 500, 300, 52, 'restart', null);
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
