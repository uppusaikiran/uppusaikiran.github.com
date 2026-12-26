// The night watch. The sky behind the page has a lock, a key and a shield for constellations; searchlights sweep it (lab.css).
// Then the footer scene: a pencil-textured dawn, a swarm of small agents that gathers into a shield, and a field of signal lights.
// The sky and field are drawn once. Only the swarm and the front row of stalks move, and only while the footer is on screen.
"use strict";
{
  const footer = document.querySelector("#footer");
  const sky = document.querySelector("#sky"), front = document.querySelector("#swarm");
  const s = sky.getContext("2d"), c = front.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const HORIZON = 0.81;
  const DAWN = [[0, 5, 10, 30], [0.28, 13, 29, 82], [0.46, 32, 66, 150], [0.6, 112, 138, 190], [0.69, 240, 208, 164], [0.76, 251, 176, 52], [0.81, 222, 74, 36], [1, 120, 30, 30]];
  const NIGHT = [[0, 6, 6, 10], [0.5, 12, 12, 18], [1, 25, 23, 31]];
  const rand = (a, b) => a + Math.random() * (b - a);
  let w = 0, h = 0, agents = [], stalks = [], intruders = [], shards = [], frame = 0, visible = false, clock = 0, before = 0;
  const pointer = { x: -999, y: -999 };

  function colour(at, wash = DAWN) {
    let i = 1;
    while (i < wash.length - 1 && wash[i][0] < at) i++;
    const a = wash[i - 1], b = wash[i], p = Math.min(Math.max((at - a[0]) / (b[0] - a[0]), 0), 1);
    return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * p);
  }
  /** Pencil strokes: short marks, each a little lighter or darker than the paper under it. */
  function strokes(ctx, wide, tall, to, wash) {
    ctx.lineWidth = 1; ctx.lineCap = "round";
    for (let i = (wide * tall) / 26; i > 0; i--) {
      const x = rand(-8, wide), y = rand(0, tall * to), light = rand(-34, 34) * (wash === NIGHT ? 0.4 : 1), long = rand(3, 11);
      ctx.strokeStyle = `rgba(${colour(y / tall + rand(-0.035, 0.035), wash).map((v) => Math.round(Math.min(Math.max(v + light, 0), 255)))},.42)`;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + long, y - long * rand(0.05, 0.4)); ctx.stroke();
    }
  }
  function fill(ctx, wide, tall, wash) {
    const paper = ctx.createLinearGradient(0, 0, 0, tall);
    for (const [at, ...rgb] of wash) paper.addColorStop(at, `rgb(${rgb})`);
    ctx.fillStyle = paper; ctx.fillRect(0, 0, wide, tall);
  }
  function stars(ctx, wide, tall, many) {
    for (let i = 0; i < many; i++) { ctx.fillStyle = `rgba(255,248,230,${rand(0.25, 0.9)})`; ctx.beginPath(); ctx.arc(rand(0, wide), rand(0, tall) * rand(0.3, 1), rand(0.4, 1.3), 0, 7); ctx.fill(); }
  }

  const ridge = (x) => h * HORIZON - 5 - Math.sin(x * 0.006 + 1) * 7 - Math.sin(x * 0.017) * 4 - Math.sin(x * 0.041) * 2;
  const heart = () => (w < 640 ? { x: w * 0.5, y: h * 0.69, r: Math.min(w * 0.27, h * 0.11) } : { x: w * 0.7, y: h * 0.6, r: h * 0.185 });

  const tower = () => { const x = w * (w < 640 ? 0.14 : 0.2); return { x, foot: ridge(x) + 8, tall: h * 0.17 }; };
  function paintTower() {
    const t = tower(), top = t.foot - t.tall, half = t.tall * 0.13;
    s.fillStyle = s.strokeStyle = "#060c22"; s.lineWidth = 3; s.lineCap = "round";
    s.beginPath();
    s.moveTo(t.x - half * 1.5, t.foot); s.lineTo(t.x - half * 0.75, top + t.tall * 0.28); s.moveTo(t.x + half * 1.5, t.foot); s.lineTo(t.x + half * 0.75, top + t.tall * 0.28);
    for (let i = 0; i < 3; i++) { // cross-bracing
      const a = 0.28 + i * 0.24, b = a + 0.24, wa = half * (0.75 + (a - 0.28) * 1.04), wb = half * (0.75 + (b - 0.28) * 1.04);
      s.moveTo(t.x - wa, top + t.tall * a); s.lineTo(t.x + wb, top + t.tall * b); s.moveTo(t.x + wa, top + t.tall * a); s.lineTo(t.x - wb, top + t.tall * b);
    }
    s.stroke();
    s.fillRect(t.x - half * 1.25, top + t.tall * 0.24, half * 2.5, t.tall * 0.05);
    s.fillRect(t.x - half, top + t.tall * 0.05, half * 2, t.tall * 0.2);
    s.beginPath(); s.moveTo(t.x - half * 1.3, top + t.tall * 0.06); s.lineTo(t.x, top - t.tall * 0.09); s.lineTo(t.x + half * 1.3, top + t.tall * 0.06); s.fill();
    s.fillStyle = "#1a2342"; s.fillRect(t.x - half * 0.7, top + t.tall * 0.1, half * 1.4, t.tall * 0.08);
  }
  function paintSky() {
    fill(s, w, h, DAWN);
    // Early light behind the swarm, so dark shapes stand out against it.
    const at = heart(), glow = s.createRadialGradient(at.x, at.y + at.r * 0.4, 0, at.x, at.y + at.r * 0.4, at.r * 2.6);
    glow.addColorStop(0, "rgba(255,226,178,.75)"); glow.addColorStop(0.5, "rgba(214,204,206,.35)"); glow.addColorStop(1, "rgba(214,204,206,0)");
    s.fillStyle = glow; s.fillRect(0, 0, w, h);
    strokes(s, w, h, HORIZON, DAWN);
    stars(s, w, h * 0.4, 70);
    // Far hills, then the field, back to front.
    s.fillStyle = "#0a1433"; s.beginPath(); s.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) s.lineTo(x, ridge(x));
    s.lineTo(w, h); s.fill();
    const tints = ["#0b1840", "#122a66", "#1c3f8f", "#070e26", "#2f5cb8", "#b8452b", "#f08a3c"];
    for (let i = w * 4.5; i > 0; i--) {
      const depth = Math.random() ** 1.5, x = rand(-10, w + 10), base = ridge(x) + 6 + depth * h * 0.24, tall = rand(14, 34) + depth * 46;
      const pick = Math.random();
      s.strokeStyle = pick > 0.975 ? tints[6] : pick > 0.93 ? tints[5] : tints[Math.floor(pick * 5.3) % 5];
      s.globalAlpha = 0.55 + depth * 0.4; s.lineWidth = 0.7 + depth * 1.1;
      s.beginPath(); s.moveTo(x, base); s.quadraticCurveTo(x + rand(-3, 3), base - tall * 0.6, x + rand(-2, 12), base - tall); s.stroke();
    }
    s.globalAlpha = 1;
    paintTower();
  }

  /** Is this point on the shield? The shape is 2 wide and 2.4 tall, with a keyhole left open. */
  function onShield(x, y) {
    // The top rises to a point in the middle; the sides stay straight, then curve in to a point at the bottom.
    if (y < -1.2 + 0.24 * Math.abs(x) ** 0.8 || y > 1.25) return false;
    const half = y < -0.1 ? 0.95 : 0.95 * (1 - ((y + 0.1) / 1.35) ** 1.9);
    if (Math.abs(x) > half) return false;
    return Math.hypot(x, y + 0.3) > 0.24 && !(y > -0.3 && y < 0.36 && Math.abs(x) < 0.1 + Math.max(y, 0) * 0.2);
  }
  function gather() {
    const at = heart(), many = w < 640 ? 1900 : 4600;
    agents = Array.from({ length: many }, (_, i) => {
      let tx, ty;
      if (i % 9 < 7) {
        let x, y;
        do { x = rand(-1, 1); y = rand(-1.2, 1.25); } while (!onShield(x, y));
        tx = at.x + x * at.r; ty = at.y + y * at.r;
      } else {
        // Stragglers still arriving: a loose stream sweeping up from the left of the horizon.
        const p = Math.random(), spread = (1 - p) * 0.1 + 0.03;
        tx = at.x - at.r * (0.3 + (1 - p) * 3.4) + rand(-1, 1) * w * spread * 0.5;
        ty = at.y + at.r * (0.55 - Math.sin(p * Math.PI) * 0.75 + (1 - p) * 0.35) + rand(-1, 1) * h * spread * 0.55;
      }
      const loose = still.matches ? 0 : 1;
      return { tx, ty, x: tx + loose * rand(-w * 0.2, w * 0.05), y: ty + loose * rand(-h * 0.06, h * 0.16), vx: 0, vy: 0, size: rand(1.3, 2.7), phase: rand(0, 6.3), pull: rand(5, 13), tone: Math.random() < 0.09 ? 1 : 0 };
    });
    intruders = still.matches ? [] : [0.5, 1.6, 3].map(intrude);
    shards = [];
    stalks = Array.from({ length: Math.round(w / 15) }, () => ({ x: rand(0, w), y: h + rand(0, 24), tall: rand(h * 0.1, h * 0.23), phase: rand(0, 6.3), bend: rand(5, 16), lit: Math.random() < 0.42 }));
    stalks.sort((a, b) => a.y - b.y);
  }

  /** An intruder comes in low from either side, heading for the shield. */
  function intrude(wait) {
    const at = heart(), left = Math.random() < 0.5;
    return { x: left ? -20 : w + 20, y: rand(h * 0.42, h * 0.74), speed: rand(0.11, 0.17) * Math.max(w, 700), wait, tx: at.x + rand(-0.3, 0.3) * at.r, ty: at.y + rand(-0.5, 0.4) * at.r, trail: [] };
  }
  function step(dt) {
    clock += dt;
    const at = heart();
    intruders = intruders.map((k) => {
      if ((k.wait -= dt) > 0) return k;
      const dx = k.tx - k.x, dy = k.ty - k.y, far = Math.hypot(dx, dy) || 1;
      k.trail.push([k.x, k.y]); if (k.trail.length > 16) k.trail.shift();
      k.x += (dx / far) * k.speed * dt; k.y += (dy / far) * k.speed * dt + Math.sin(clock * 4 + k.speed) * 0.5;
      // Stopped at the edge of the shield.
      if (((k.x - at.x) / (at.r * 1.08)) ** 2 + ((k.y - at.y) / (at.r * 1.35)) ** 2 > 1) return k;
      for (let i = 0; i < 34; i++) { const a = rand(0, 6.3), v = rand(30, 210); shards.push({ x: k.x, y: k.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 }); }
      shards.push({ x: k.x, y: k.y, ring: true, life: 1 });
      for (const a of agents) { const ax = a.x - k.x, ay = a.y - k.y, d = Math.hypot(ax, ay) || 1; if (d < 60) { a.vx += (ax / d) * 150; a.vy += (ay / d) * 150; } }
      return intrude(rand(0.3, 2.2));
    });
    shards = shards.filter((p) => { if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; } return (p.life -= dt * 1.3) > 0; });
    for (const a of agents) {
      // Each one drifts around its own place, so the whole shape breathes.
      const wave = clock * 0.9 + a.phase, sway = Math.sin(clock * 0.5 + a.ty * 0.012) * 6;
      let fx = (a.tx + Math.cos(wave) * 2.5 + sway - a.x) * a.pull, fy = (a.ty + Math.sin(wave * 1.3) * 2.5 - a.y) * a.pull;
      const dx = a.x - pointer.x, dy = a.y - pointer.y, near = dx * dx + dy * dy;
      if (near < 8100) { const d = Math.sqrt(near) || 1, push = (1 - d / 90) * 2600; fx += (dx / d) * push - (dy / d) * push * 0.5; fy += (dy / d) * push + (dx / d) * push * 0.5; }
      const drag = Math.exp(-2.8 * dt);
      a.vx = (a.vx + fx * dt) * drag; a.vy = (a.vy + fy * dt) * drag;
      a.x += a.vx * dt; a.y += a.vy * dt;
    }
  }
  function paint() {
    c.clearRect(0, 0, w, h);
    for (const [tone, ink] of [[0, "#071029"], [1, "#fff1cf"]]) {
      c.fillStyle = ink; c.beginPath();
      for (const a of agents) {
        if (a.tone !== tone) continue;
        // A small dart pointing the way it is flying, wings beating.
        const v = Math.hypot(a.vx, a.vy) || 1, ux = a.vx / v, uy = a.vy / v, wing = a.size * (0.65 + 0.35 * Math.sin(clock * 9 + a.phase));
        c.moveTo(a.x + ux * a.size * 1.5, a.y + uy * a.size * 1.5);
        c.lineTo(a.x - ux * a.size - uy * wing, a.y - uy * a.size + ux * wing);
        c.lineTo(a.x - ux * a.size + uy * wing, a.y - uy * a.size - ux * wing);
      }
      c.fill();
    }
    for (const k of intruders) {
      if (k.wait > 0) continue;
      k.trail.forEach(([x, y], i) => { c.fillStyle = `rgba(255,70,70,${i / 40})`; c.beginPath(); c.arc(x, y, 1 + i / 5, 0, 7); c.fill(); });
      c.fillStyle = "rgba(255,70,70,.25)"; c.beginPath(); c.arc(k.x, k.y, 12, 0, 7); c.fill();
      c.fillStyle = "#ff4646"; c.beginPath(); c.moveTo(k.x, k.y - 7); c.lineTo(k.x + 7, k.y); c.lineTo(k.x, k.y + 7); c.lineTo(k.x - 7, k.y); c.fill();
    }
    for (const p of shards) {
      if (p.ring) { c.strokeStyle = `rgba(251,176,52,${p.life})`; c.lineWidth = 3 * p.life; c.beginPath(); c.arc(p.x, p.y, 10 + (1 - p.life) * 60, 0, 7); c.stroke(); }
      else { c.fillStyle = `rgba(255,86,70,${p.life})`; c.fillRect(p.x - 1.5, p.y - 1.5, 3.5, 3.5); }
    }
    c.lineCap = "round";
    for (const k of stalks) {
      const lean = Math.sin(clock * 0.9 + k.phase * 0.35 + k.x * 0.006) * 9 + k.bend, tx = k.x + lean, ty = k.y - k.tall;
      c.strokeStyle = "#050b20"; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(k.x, k.y); c.quadraticCurveTo(k.x, k.y - k.tall * 0.6, tx, ty); c.stroke();
      if (!k.lit) continue;
      const on = 0.55 + 0.45 * Math.sin(clock * 1.6 + k.phase * 3);
      c.fillStyle = `rgba(251,176,52,${0.16 * on})`; c.beginPath(); c.arc(tx, ty, 10, 0, 7); c.fill();
      c.fillStyle = `rgba(255,214,140,${0.45 + 0.55 * on})`; c.beginPath(); c.arc(tx, ty, 2.6, 0, 7); c.fill();
    }
  }
  function loop(now) {
    step(Math.min(Math.max(now - before, 0) / 1000, 0.05));
    before = now;
    if (document.documentElement.classList.contains("moving")) { frame = requestAnimationFrame(loop); return; }
    paint();
    frame = visible ? requestAnimationFrame(loop) : 0;
  }
  function setUp() {
    const nw = footer.clientWidth, nh = footer.clientHeight;
    if (!nw || (nw === w && nh === h)) return;
    w = nw; h = nh;
    const scale = Math.min(devicePixelRatio || 1, 2);
    for (const [canvas, ctx] of [[sky, s], [front, c]]) { canvas.width = w * scale; canvas.height = h * scale; ctx.setTransform(scale, 0, 0, scale, 0, 0); }
    paintSky(); gather(); paint();
    // The lamp and its beam are elements placed on the painted tower (lab.css).
    const t = tower();
    for (const [name, size] of [["x", t.x], ["y", t.foot - t.tall * 0.86], ["tall", t.tall], ["reach", Math.max(w, h) * 0.85]]) footer.style.setProperty(`--lamp-${name}`, `${size}px`);
    handOver();
  }

  // One set of lights at a time: the searchlights behind the labs fade as the footer comes in, then the tower's lamp comes on once the page has stopped.
  const root = document.documentElement, watch = document.querySelector("#watch");
  function handOver() {
    const top = footer.getBoundingClientRect().top;
    watch.style.opacity = Math.min(Math.max((top / innerHeight - 0.4) / 0.55, 0), 1);
    footer.classList.toggle("lit", w > 0 && !root.classList.contains("moving") && top + tower().foot - tower().tall < innerHeight * 0.8);
  }
  addEventListener("scroll", handOver, { passive: true });
  new MutationObserver(handOver).observe(root, { attributeFilter: ["class"] });

  // The night sky stays still behind everything, so it is drawn once per window size.
  const night = document.querySelector("#night");
  // Constellations as joined-up stars, on a 0 to 1 square. A null lifts the pen.
  const LOCK = [[0.1, 0.45], [0.9, 0.45], [0.9, 1], [0.1, 1], [0.1, 0.45], null, [0.25, 0.45], [0.25, 0.2], [0.4, 0.02], [0.6, 0.02], [0.75, 0.2], [0.75, 0.45], null, [0.5, 0.65], [0.5, 0.82]];
  const KEY = [[0.36, 0.5], [0.27, 0.68], [0.1, 0.68], [0, 0.5], [0.1, 0.32], [0.27, 0.32], [0.36, 0.5], [0.72, 0.5], [0.72, 0.68], null, [0.72, 0.5], [0.95, 0.5], [0.95, 0.72]];
  const SHIELD = [[0.5, 0], [0.92, 0.14], [0.9, 0.55], [0.5, 1], [0.1, 0.55], [0.08, 0.14], [0.5, 0], null, [0.3, 0.46], [0.46, 0.62], [0.72, 0.32]];
  function constellation(ctx, shape, x, y, size, turn) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn);
    ctx.strokeStyle = "rgba(174,196,245,.26)"; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath();
    shape.forEach((p, i) => { if (p) ctx[i && shape[i - 1] ? "lineTo" : "moveTo"](p[0] * size, p[1] * size); });
    ctx.stroke(); ctx.setLineDash([]);
    for (const p of shape) {
      if (!p) continue;
      ctx.fillStyle = "rgba(251,190,92,.14)"; ctx.beginPath(); ctx.arc(p[0] * size, p[1] * size, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,240,208,.85)"; ctx.beginPath(); ctx.arc(p[0] * size, p[1] * size, 1.8, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  let size = "";
  function paintNight() {
    const wide = innerWidth, tall = innerHeight, scale = Math.min(devicePixelRatio || 1, 2);
    // Phone address bars change the height all the time; only redraw when it really matters.
    if (size && Number(size.split("x")[0]) === wide && Math.abs(Number(size.split("x")[1]) - tall) < 120) return;
    size = `${wide}x${tall}`;
    night.width = wide * scale; night.height = tall * scale;
    const ctx = night.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    fill(ctx, wide, tall, NIGHT); strokes(ctx, wide, tall, 1.02, NIGHT); stars(ctx, wide, tall * 0.7, Math.round(wide / 14));
    const signs = document.querySelector("#signs"), sky2 = signs.getContext("2d");
    signs.width = wide * scale; signs.height = tall * scale;
    sky2.setTransform(scale, 0, 0, scale, 0, 0);
    // Out in the margins, clear of the text. Narrow windows have no margins, so they get none.
    const margin = (wide - 1200) / 2;
    if (margin < 70) return;
    const unit = Math.min(margin * 0.72, tall * 0.2);
    constellation(sky2, LOCK, wide - margin / 2 - unit / 2, tall * 0.1, unit, 0.14);
    constellation(sky2, SHIELD, wide - margin / 2 - unit / 2, tall * 0.62, unit, -0.1);
    constellation(sky2, KEY, margin / 2 - unit / 2, tall * 0.66, unit, -0.35);
  }
  paintNight();
  let resized = 0;
  addEventListener("resize", () => { clearTimeout(resized); resized = setTimeout(paintNight, 150); });

  // Draw while the page is idle after loading, never in the middle of a scroll.
  let drawn = false, waiting = 0;
  const ready = () => { if (!drawn) { drawn = true; setUp(); } };
  addEventListener("load", () => setTimeout(() => (window.requestIdleCallback ?? setTimeout)(ready), 900));
  new IntersectionObserver(([entry], watcher) => { if (entry.isIntersecting) { watcher.disconnect(); ready(); } }).observe(footer);
  new ResizeObserver(() => { if (drawn) { clearTimeout(waiting); waiting = setTimeout(setUp, 120); } }).observe(footer);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && !still.matches;
    if (visible && !frame) { before = performance.now(); frame = requestAnimationFrame(loop); }
  }).observe(footer);
  footer.addEventListener("pointermove", (event) => { const box = footer.getBoundingClientRect(); pointer.x = event.clientX - box.left; pointer.y = event.clientY - box.top; });
  footer.addEventListener("pointerleave", () => { pointer.x = pointer.y = -999; });
}
