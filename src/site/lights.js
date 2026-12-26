// Two small canvases: the field of lights behind the first screen, and the Zevian mark at the end.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP = 10, DOT = 2;

function fit(canvas) {
  const { width, height } = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * dpr; canvas.height = height * dpr;
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, width, height };
}
// Draws about 14 times a second, and only while the canvas is on screen.
function loop(canvas, draw) {
  let seen = false, last = 0, frame = 0;
  const tick = (t) => { frame = seen ? requestAnimationFrame(tick) : 0; if (t - last > 70) { last = t; draw(t); } };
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

{
  const canvas = document.getElementById('mark'), img = new Image();
  let view, dots = [];
  const size = () => {
    if (!img.naturalWidth) return;
    view = fit(canvas);
    const side = Math.min(view.width, view.height) * 0.62, cols = Math.round(side / 8), rows = Math.round(cols * 36 / 34);
    const small = Object.assign(document.createElement('canvas'), { width: cols, height: rows }), s = small.getContext('2d');
    s.drawImage(img, 0, 0, cols, rows);
    const px = s.getImageData(0, 0, cols, rows).data, left = (view.width - cols * 8) / 2, top = (view.height - rows * 8) / 2;
    dots = [];
    for (let y = 4; y < view.height; y += 8) for (let x = 4; x < view.width; x += 8) {
      const i = Math.floor((x - left) / 8), j = Math.floor((y - top) / 8);
      const on = i >= 0 && j >= 0 && i < cols && j < rows && px[(j * cols + i) * 4 + 3] > 120;
      if (on || Math.random() < 0.05) dots.push({ x, y, on, phase: Math.random() * 6.28 });
    }
    draw(0);
  };
  function draw(t) {
    if (!view) return;
    const { c, width, height } = view;
    c.clearRect(0, 0, width, height); c.fillStyle = '#fff';
    for (const d of dots) {
      const w = 0.5 + 0.5 * Math.sin(d.phase + t * 0.0014);
      c.globalAlpha = d.on ? 0.45 + 0.55 * w : 0.1 + 0.2 * w;
      c.fillRect(d.x, d.y, d.on ? 4 : 2, d.on ? 4 : 2);
    }
  }
  img.onload = () => { size(); new ResizeObserver(size).observe(canvas); loop(canvas, draw); };
  img.src = '/logo-mark.png';
}
