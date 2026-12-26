// Two small canvases: the field of lights behind the first screen, and the board of questions at the end.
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

// Letters for the board, five lights wide and seven high. Each number is one row, read as five bits.
const LETTERS = {
  A: [14, 17, 17, 31, 17, 17, 17], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], W: [17, 17, 17, 21, 21, 21, 10], Y: [17, 17, 10, 4, 4, 4, 4], '?': [14, 17, 1, 2, 4, 0, 4],
};
// The label of the canvas in index.html lists the same questions.
const QUESTIONS = [['WHO NEEDS', 'COACHING?'], ['WHICH DEALS', 'ARE AT RISK?'], ['WHO MISSED', 'FOLLOW UPS?'], ['WHY ARE WE', 'LOSING', 'DEALS?']];
const HOLD = 4200, CHANGE = 900, COLS = 79, LINE = 11;

{
  const canvas = document.getElementById('board');
  let view, dots = [], step = 8;
  const size = () => {
    view = fit(canvas);
    step = view.width / COLS;
    const rows = Math.floor(view.height / step);
    const lit = QUESTIONS.map((lines) => {
      const on = new Set(), top = Math.round((rows - lines.length * LINE + LINE - 7) / 2);
      lines.forEach((line, l) => {
        const left = Math.round((COLS - line.length * 6 + 1) / 2);
        [...line].forEach((ch, i) => LETTERS[ch]?.forEach((bits, y) => {
          for (let x = 0; x < 5; x++) if (bits & (16 >> x)) on.add((top + l * LINE + y) * COLS + left + i * 6 + x);
        }));
      });
      return on;
    });
    dots = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
      const on = lit.map((s) => s.has(y * COLS + x)), star = Math.random() < 0.04;
      if (star || on.includes(true)) dots.push({ x: x * step, y: y * step, on, star, wait: Math.random() * 0.7, phase: Math.random() * 6.28 });
    }
    draw(still ? 0 : performance.now());
  };
  function draw(t) {
    const { c, width, height } = view, turn = Math.floor(t / HOLD), now = turn % QUESTIONS.length;
    const before = (now + QUESTIONS.length - 1) % QUESTIONS.length, gone = still ? 1 : (t % HOLD) / CHANGE;
    const big = step * 0.6, small = step * 0.25;
    c.clearRect(0, 0, width, height);
    for (const d of dots) {
      const part = Math.min(1, Math.max(0, (gone - d.wait) / 0.3)); // Each light changes at its own moment.
      const lit = d.on[before] * (1 - part) + d.on[now] * part, w = 0.5 + 0.5 * Math.sin(d.phase + t * 0.0014);
      if (lit > 0.02) {
        c.globalAlpha = lit * (0.7 + 0.3 * w); c.fillStyle = part < 1 ? '#8ea2ff' : '#fff';
        c.fillRect(d.x, d.y, big, big);
      } else if (d.star) {
        c.globalAlpha = 0.1 + 0.2 * w; c.fillStyle = '#fff';
        c.fillRect(d.x, d.y, small, small);
      }
    }
  }
  new ResizeObserver(size).observe(canvas);
  loop(canvas, draw);
}
