/* Planet art: pure drawing of one star system, a function of (ctx, system, x, y, r, now) only. */

export function drawPlanetArt(g, sys, cx, cy, r, now) {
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

