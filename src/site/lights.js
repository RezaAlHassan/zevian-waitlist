// Two small canvases: the field of lights behind the first screen, and the flow at the end.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP = 10, DOT = 2;

function fit(canvas) {
  const { width, height } = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * dpr; canvas.height = height * dpr;
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, width, height };
}
// Draws only while the canvas is on screen.
function loop(canvas, draw, every = 70) {
  let seen = false, last = 0, frame = 0;
  const tick = (t) => { frame = seen ? requestAnimationFrame(tick) : 0; if (t - last > every) { last = t; draw(t); } };
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !still && !frame) frame = requestAnimationFrame(tick); });
  watch.observe(canvas);
}

{
  const canvas = document.getElementById('field');
  let view, dots = [], asked = -1e9;
  const size = () => {
    view = fit(canvas);
    const { width, height } = view, cx = width / 2, cy = Math.min(250, height * 0.35);
    dots = [];
    for (let y = STEP / 2; y < height; y += STEP) for (let x = STEP / 2; x < width; x += STEP) {
      const away = Math.hypot((x - cx) / (width * 0.42), (y - cy) / 300); // Clear space for the headline.
      const room = Math.min(1, Math.max(0, away - 0.62) * 1.8) * Math.min(1, Math.max(0.1, (height - y) / 260));
      if (room > 0.02) dots.push({ x, y, room, lit: Math.random() < 0.085, phase: Math.random() * 6.28, pace: 0.0004 + Math.random() * 0.0011, far: Math.hypot(x - cx, y - 460) });
    }
    draw(performance.now());
  };
  function draw(t) {
    const { c, width, height } = view, ring = (t - asked) * 0.75;
    c.clearRect(0, 0, width, height);
    for (const d of dots) {
      const wave = Math.max(0, 1 - Math.abs(d.far - ring) / 90) * Math.max(0, 1 - ring / 1200);
      const base = d.lit ? 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(d.phase + t * d.pace)) : 0.13;
      c.globalAlpha = Math.min(1, d.room * base + wave * 0.9);
      c.fillStyle = wave > 0.05 ? '#7f9bff' : '#fff';
      c.fillRect(d.x, d.y, DOT, DOT);
    }
  }
  new ResizeObserver(size).observe(canvas);
  loop(canvas, draw);
  addEventListener('zevian:ask', () => { if (!still) asked = performance.now(); });
}

// Many streams flow into a turning sphere and leave as one line.
{
  const canvas = document.getElementById('flow');
  const STREAMS = 13, GAP = 7, POINTS = 420, BLUE = '#8ea2ff';
  let view, chains = [], line = [], ball;
  const sphere = Array.from({ length: POINTS }, (_, i) => { // Evenly spread points on a sphere.
    const y = 1 - (2 * (i + 0.5)) / POINTS, turn = i * 2.39996, r = Math.sqrt(1 - y * y);
    return { x: Math.cos(turn) * r, y, z: Math.sin(turn) * r };
  });
  const size = () => {
    view = fit(canvas);
    const { width, height } = view, r = Math.min(width * 0.16, height * 0.25), x = width * 0.54, y = height / 2;
    ball = { x, y, r };
    chains = Array.from({ length: STREAMS }, (_, i) => {
      const side = (i / (STREAMS - 1)) * 2 - 1, from = y + side * height * 0.42, to = y + side * r * 0.72;
      const end = x - Math.sqrt(r * r - (to - y) ** 2) - 5, dots = [];
      let px = 0, py = from, far = 0;
      for (let n = 0; n <= 400; n++) { // Walks the curve and drops a light every few pixels.
        const u = n / 400, k = u * u * (3 - 2 * u), qx = u * end, qy = from + (to - from) * k;
        far += Math.hypot(qx - px, qy - py); px = qx; py = qy;
        if (far >= GAP) { far = 0; dots.push({ x: qx, y: qy, u }); }
      }
      return { dots, pace: 0.00011 + ((i * 7) % 5) * 0.000018, start: (i * 0.618) % 1 };
    });
    line = [];
    for (let px = x + r + 8; px < width; px += GAP) line.push({ x: px, u: (px - x - r) / (width - x - r) });
    draw(still ? 4000 : performance.now());
  };
  const pulse = (at) => (1 - at + Math.floor(at)) ** 5; // Bright at the front, with a fading tail.
  const dot = (c, x, y, s) => c.fillRect(x - s / 2, y - s / 2, s, s);
  function draw(t) {
    const { c, width, height } = view, { x, y, r } = ball;
    c.clearRect(0, 0, width, height);
    for (const { dots, pace, start } of chains) for (const d of dots) {
      const p = pulse(1 + start + t * pace * 2 - d.u * 1.4 + 2), edge = Math.min(1, d.u * 6);
      c.globalAlpha = edge * (0.16 + 0.84 * p); c.fillStyle = p > 0.12 ? BLUE : '#fff';
      dot(c, d.x, d.y, 2 + 1.5 * p);
    }
    const spin = t * 0.00035, cos = Math.cos(spin), sin = Math.sin(spin);
    c.fillStyle = '#fff';
    for (const s of sphere) {
      const px = s.x * cos + s.z * sin, near = (s.z * cos - s.x * sin + 1) / 2, wave = 0.5 + 0.5 * Math.sin(px * 4 - t * 0.002);
      c.globalAlpha = 0.1 + near * (0.45 + 0.45 * wave);
      dot(c, x + px * r, y + s.y * r, 1.2 + near * 2);
    }
    for (const d of line) {
      const p = pulse(3 + t * 0.0003 - d.u * 1.2);
      for (const row of [-1, 0, 1]) { c.globalAlpha = (row ? 0.3 : 0.75) + (row ? 0.4 : 0.25) * p; dot(c, d.x, y + row * GAP, row ? 2 + p : 3.5); }
    }
    c.globalAlpha = 1;
  }
  new ResizeObserver(size).observe(canvas);
  loop(canvas, draw, 30);
}
