/* The expedition ship: big, glowing and unmistakable, with an engine flame. */

export function drawShip(g, x, y, angle) {
  g.save();
  g.translate(x, y);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255, 220, 140, 0.6)');
  glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(0, 0, 46, 0, 6.283); g.fill();
  g.rotate(angle);
  /* Engine flame: flickers with time so the ship reads as alive, never static. */
  const flick = 6 + 3 * Math.sin(performance.now() / 90);
  g.fillStyle = 'rgba(255, 150, 60, 0.9)';
  g.beginPath(); g.moveTo(-17, -6); g.lineTo(-26 - flick, 0); g.lineTo(-17, 6); g.closePath(); g.fill();
  g.fillStyle = '#ffe9b0';
  g.beginPath(); g.moveTo(30, 0); g.lineTo(-18, -15); g.lineTo(-9, 0); g.lineTo(-18, 15); g.closePath(); g.fill();
  g.strokeStyle = '#e8b34b';
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = '#5fe8c8';
  g.beginPath(); g.arc(9, 0, 5, 0, 6.283); g.fill();
  g.restore();
}
