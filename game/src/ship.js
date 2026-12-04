/* The expedition ship: big, glowing and unmistakable, with an engine flame.
   Scaled ~1.35x so it reads as a ship, not a speck, at thumbnail size. */

export function drawShip(g, x, y, angle) {
  g.save();
  g.translate(x, y);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 62);
  glow.addColorStop(0, 'rgba(255, 220, 140, 0.75)');
  glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(0, 0, 62, 0, 6.283); g.fill();
  g.rotate(angle);
  /* Engine flame: flickers with time so the ship reads as alive, never static. */
  const flick = 8 + 4 * Math.sin(performance.now() / 90);
  g.fillStyle = 'rgba(255, 150, 60, 0.9)';
  g.beginPath(); g.moveTo(-23, -8); g.lineTo(-35 - flick, 0); g.lineTo(-23, 8); g.closePath(); g.fill();
  g.fillStyle = '#ffe9b0';
  g.beginPath(); g.moveTo(40, 0); g.lineTo(-24, -20); g.lineTo(-12, 0); g.lineTo(-24, 20); g.closePath(); g.fill();
  g.strokeStyle = '#e8b34b';
  g.lineWidth = 2.5;
  g.stroke();
  g.fillStyle = '#5fe8c8';
  g.beginPath(); g.arc(12, 0, 7, 0, 6.283); g.fill();
  g.restore();
}
