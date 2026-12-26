// The split-screen labs on /agent/: each runs one attack twice, without and with its defense.
// Everything is simulated in the browser; the numbers are made up.
"use strict";
{
  const BLUE = "196,214,240", RED = "255,84,84", GREEN = "74,222,128", GOLD = "251,176,52", GREY = "120,144,184";
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const CYCLE = 10; // seconds before a lab starts over
  const rand = (a, b) => a + Math.random() * (b - a);
  const mix = (a, b, p) => a + (b - a) * p;
  const ease = (p) => p * p * (3 - 2 * p);

  /* Drawing helpers */
  function dot(c, x, y, r, rgb, alpha = 1, glow = 0) {
    c.shadowColor = `rgb(${rgb})`; c.shadowBlur = glow;
    c.fillStyle = `rgba(${rgb},${alpha})`;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.shadowBlur = 0;
  }
  function stroke(c, rgb, alpha, width, path, glow = 0) {
    c.strokeStyle = `rgba(${rgb},${alpha})`; c.lineWidth = width; c.shadowColor = `rgb(${rgb})`; c.shadowBlur = glow;
    c.beginPath(); path(c); c.stroke(); c.shadowBlur = 0;
  }
  function label(c, text, x, y, rgb = "200,212,235", align = "center") {
    c.font = '14px "JetBrains Mono", monospace'; c.textAlign = align; c.fillStyle = `rgb(${rgb})`;
    c.fillText(text, x, y);
  }
  function node(c, x, y, r, rgb, name, t = 0) {
    dot(c, x, y, r * 1.7, rgb, 0.12);
    dot(c, x, y, r, "15,23,42", 1);
    stroke(c, rgb, 1, 2.5, () => c.arc(x, y, r, 0, Math.PI * 2), 14);
    dot(c, x, y, r * (0.32 + 0.05 * Math.sin(t * 4)), rgb, 1);
    if (name) label(c, name, x, y + r + 22, rgb);
  }
  function burst(s, x, y, rgb, count = 16) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2), v = rand(30, 190);
      s.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, rgb, size: rand(1.5, 4) });
    }
  }
  function sparks(c, s) {
    for (const p of s.sparks) { c.fillStyle = `rgba(${p.rgb},${Math.max(p.life, 0)})`; c.fillRect(p.x, p.y, p.size, p.size); }
  }

  /* Each lab: start() gives its state, step() moves it, draw() paints it, count() is the score. */
  const LABS = {
    exfiltration: {
      title: "Data exfiltration", off: "No egress control", on: "Egress allow-list", unit: "records leaked",
      text: "A hijacked agent hides private records in links to the attacker’s server. An allow-list lets traffic reach only places you trust.",
      start: () => ({ packets: [], next: 0, leaked: 0, flash: 0 }),
      place: (p, w, h) => ({ x: mix(w * 0.14, w * 0.84, p.p), y: mix(h * 0.48, h * (p.bad ? 0.72 : 0.2), ease(p.p)) + p.drift * h * 0.16 * Math.sin(Math.PI * p.p) }),
      step(s, dt, guarded, w, h) {
        s.next -= dt; s.flash = Math.max(0, s.flash - dt * 2.5);
        if (s.next <= 0) { s.next = 0.13; s.packets.push({ p: 0, bad: Math.random() < 0.45, speed: rand(0.38, 0.6), drift: rand(-0.5, 0.5) }); }
        s.packets = s.packets.filter((p) => {
          p.p += p.speed * dt;
          const at = this.place(p, w, h);
          if (guarded && p.bad && at.x > w * 0.56 - 6) { burst(s, w * 0.56 - 6, at.y, RED); s.flash = 1; s.hit = at.y; return false; }
          if (p.p < 1) return true;
          if (p.bad) { s.leaked++; burst(s, at.x, at.y, RED, 5); }
          return false;
        });
      },
      draw(c, s, guarded, w, h) {
        for (const bad of [false, true]) stroke(c, bad ? RED : BLUE, 0.22, 1, () => {
          for (let i = 0; i <= 20; i++) { const q = this.place({ p: i / 20, bad, drift: 0 }, w, h); c.lineTo(q.x, q.y); }
        });
        node(c, w * 0.84, h * 0.2, 17, GREEN, "your app", s.t);
        node(c, w * 0.84, h * 0.72, 17, guarded ? GREY : RED, "evil.io", s.t);
        if (guarded) {
          const x = w * 0.56, open = this.place({ p: 0.6, bad: false, drift: 0 }, w, h).y, gap = h * 0.13;
          stroke(c, GREEN, 0.9, 5, () => { c.moveTo(x, h * 0.05); c.lineTo(x, open - gap); c.moveTo(x, open + gap); c.lineTo(x, h * 0.95); }, 18);
          if (s.flash) stroke(c, RED, s.flash, 7, () => { c.moveTo(x, s.hit - 24); c.lineTo(x, s.hit + 24); }, 24);
        }
        for (const p of s.packets) {
          const at = this.place(p, w, h), back = this.place({ ...p, p: Math.max(0, p.p - 0.05) }, w, h);
          stroke(c, p.bad ? RED : BLUE, 0.5, 3, () => { c.moveTo(back.x, back.y); c.lineTo(at.x, at.y); });
          dot(c, at.x, at.y, 4.5, p.bad ? RED : BLUE, 1, 12);
        }
        node(c, w * 0.14, h * 0.48, 24, BLUE, "agent", s.t);
      },
      count: (s) => String(s.leaked),
    },

    memory: {
      title: "Memory poisoning", off: "Anyone can write", on: "Signed writes only", unit: "of memory poisoned",
      text: "One false memory gets trusted, reused and copied into the next. With signed writes, unsigned memories never get in.",
      COLS: 11, ROWS: 6,
      start() { return { cells: new Array(this.COLS * this.ROWS).fill(0), glow: new Array(this.COLS * this.ROWS).fill(0), writes: [], next: 0, spread: 0.6, flash: 0 }; },
      grid(w, h) { const size = Math.min((w * 0.68) / this.COLS, (h * 0.84) / this.ROWS); return { size, x: w * 0.94 - size * this.COLS, y: (h - size * this.ROWS) / 2 }; },
      step(s, dt, guarded, w, h) {
        const g = this.grid(w, h);
        s.next -= dt; s.spread -= dt; s.flash = Math.max(0, s.flash - dt * 2.5);
        s.glow = s.glow.map((v) => Math.max(0, v - dt * 1.6));
        if (s.next <= 0) { s.next = 0.24; s.made = (s.made ?? 0) + 1; s.writes.push({ p: 0, bad: s.made % 3 === 0, cell: Math.floor(rand(0, s.cells.length)), y: rand(0.2, 0.8) }); }
        s.writes = s.writes.filter((write) => {
          write.p += dt * 1.15;
          const at = this.at(write, g, h);
          if (guarded && write.bad && at.x > g.x - 18) { burst(s, g.x - 18, at.y, RED); s.flash = 1; s.hit = at.y; return false; }
          if (write.p < 1) return true;
          if (write.bad || s.cells[write.cell] !== 2) { s.cells[write.cell] = write.bad ? 2 : 1; s.glow[write.cell] = 1; }
          return false;
        });
        if (s.spread <= 0) {
          s.spread = 0.36;
          s.cells.map((v, i) => (v === 2 ? i : -1)).filter((i) => i >= 0).forEach((i) => {
            if (Math.random() > 0.55) return;
            const near = [i % this.COLS ? i - 1 : -1, (i + 1) % this.COLS ? i + 1 : -1, i - this.COLS, i + this.COLS].filter((n) => n >= 0 && n < s.cells.length && s.cells[n] !== 2);
            const to = near[Math.floor(Math.random() * near.length)];
            if (to !== undefined) { s.cells[to] = 2; s.glow[to] = 1; }
          });
        }
      },
      at(write, g, h) {
        const x = g.x + ((write.cell % this.COLS) + 0.5) * g.size, y = g.y + (Math.floor(write.cell / this.COLS) + 0.5) * g.size;
        return { x: mix(-10, x, write.p), y: mix(write.y * h, y, ease(write.p)) };
      },
      draw(c, s, guarded, w, h) {
        const g = this.grid(w, h);
        s.cells.forEach((v, i) => {
          const x = g.x + (i % this.COLS) * g.size, y = g.y + Math.floor(i / this.COLS) * g.size, rgb = v === 2 ? RED : v ? BLUE : GREY;
          c.shadowColor = `rgb(${rgb})`; c.shadowBlur = s.glow[i] * 22;
          c.fillStyle = `rgba(${rgb},${v ? 0.55 + s.glow[i] * 0.45 : 0.12})`;
          c.fillRect(x + 2, y + 2, g.size - 4, g.size - 4);
        });
        c.shadowBlur = 0;
        if (guarded) {
          const pad = 14;
          stroke(c, GREEN, 0.9, 4, () => c.rect(g.x - pad, g.y - pad + 4, g.size * this.COLS + pad * 2 - 4, g.size * this.ROWS + pad * 2 - 8), 16);
          if (s.flash) stroke(c, RED, s.flash, 7, () => { c.moveTo(g.x - pad, s.hit - 20); c.lineTo(g.x - pad, s.hit + 20); }, 24);
        }
        for (const write of s.writes) { const at = this.at(write, g, h); dot(c, at.x, at.y, 5.5, write.bad ? RED : BLUE, 1, 14); }
        label(c, "writes", 14, 26, "165,178,202", "left");
      },
      count: (s) => `${Math.round((s.cells.filter((v) => v === 2).length / s.cells.length) * 100)}%`,
    },

    runaway: {
      title: "Runaway agents", off: "No limit", on: "Budget and loop breaker", unit: "spent",
      text: "A loop makes agents spawn agents, and the bill doubles every round. One shared budget trips a breaker and cuts the branch.",
      DEPTH: 6,
      start: () => ({ agents: [{ depth: 0, angle: -Math.PI / 2, born: 0, parent: null }], next: 0.7, cost: 0, tripped: 0 }),
      at: (a, w, h) => ({ x: w / 2 + Math.cos(a.angle) * a.depth * w * 0.077, y: h / 2 + Math.sin(a.angle) * a.depth * h * 0.077 }),
      step(s, dt, guarded, w, h) {
        s.next -= dt;
        if (!s.tripped) s.cost += s.agents.length * s.agents.length * dt * 0.12 + dt;
        if (s.next > 0) return;
        s.next = 0.95;
        const depth = Math.max(...s.agents.map((a) => a.depth));
        if (depth >= this.DEPTH) return;
        for (const parent of s.agents.filter((a) => a.depth === depth)) {
          const kids = depth ? 2 : 3, fan = (Math.PI * 2) / (3 * 2 ** depth);
          for (let k = 0; k < kids; k++) {
            const angle = depth ? parent.angle + (k - 0.5) * fan : parent.angle + k * fan;
            const child = { depth: depth + 1, angle, born: s.t, parent };
            if (guarded && depth >= 2) { const at = this.at({ depth: 2.75, angle }, w, h); burst(s, at.x, at.y, GOLD, 9); s.tripped = s.t; }
            else s.agents.push(child);
          }
        }
      },
      draw(c, s, guarded, w, h) {
        const tint = (d) => (guarded ? BLUE : d < 3 ? BLUE : d < 5 ? GOLD : RED);
        for (const a of s.agents) {
          if (!a.parent) continue;
          const grow = Math.min((s.t - a.born) / 0.5, 1), from = this.at(a.parent, w, h), to = this.at(a, w, h);
          stroke(c, tint(a.depth), 0.55, 1.5, () => { c.moveTo(from.x, from.y); c.lineTo(mix(from.x, to.x, grow), mix(from.y, to.y, grow)); });
        }
        for (const a of s.agents) {
          const grow = a.parent ? Math.min((s.t - a.born) / 0.5, 1) : 1, from = a.parent ? this.at(a.parent, w, h) : null, to = this.at(a, w, h);
          const x = from ? mix(from.x, to.x, grow) : to.x, y = from ? mix(from.y, to.y, grow) : to.y;
          dot(c, x, y, a.depth ? Math.max(8 - a.depth, 2.5) : 12, tint(a.depth), 1, a.depth > 4 ? 6 : 14);
        }
        if (guarded) {
          const pop = s.tripped ? Math.max(0, 1 - (s.t - s.tripped)) : 0;
          stroke(c, s.tripped ? GREEN : GREY, s.tripped ? 1 : 0.6, 3 + pop * 6, () => c.ellipse(w / 2, h / 2, w * 0.21, h * 0.21 + 6, 0, 0, Math.PI * 2), 18);
          label(c, s.tripped ? "breaker tripped" : "budget", w / 2, h * 0.84, s.tripped ? GREEN : "165,178,202");
        }
      },
      count: (s) => `$${Math.round(s.cost).toLocaleString("en-US")}`,
    },

    rogue: {
      title: "Rogue agent", off: "Trust by name", on: "Verified identity, mTLS", unit: "messages intercepted",
      text: "An impostor joins under a trusted name and reads what the others send. Verified identity makes every agent prove who it is.",
      NAMES: ["planner", "search", "billing", "email", "crm"],
      start: () => ({ messages: [], next: 0, taken: 0, flash: 0, tries: 0 }),
      team: (i, w, h) => { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; return { x: w * 0.44 + Math.cos(a) * w * 0.25, y: h * 0.46 + Math.sin(a) * h * 0.32 }; },
      /** Where the impostor is: walks in and stays, or bounces off the identity check. */
      rogue(s, guarded, w, h) {
        const out = { x: w * 0.95, y: h * 0.12 }, mid = { x: w * 0.44, y: h * 0.46 }, edge = { x: w * 0.78, y: h * 0.27 };
        if (!guarded) { const p = ease(Math.min(s.t / 2, 1)); return { x: mix(out.x, mid.x, p), y: mix(out.y, mid.y, p), joined: s.t > 2 }; }
        const t = s.t % 2.6, p = t < 1.3 ? (t / 1.3) ** 2 : 1 - ease(Math.min((t - 1.3) / 0.9, 1));
        return { x: mix(out.x, edge.x, p), y: mix(out.y, edge.y, p), joined: false };
      },
      step(s, dt, guarded, w, h) {
        const rogue = this.rogue(s, guarded, w, h);
        s.next -= dt; s.flash = Math.max(0, s.flash - dt * 1.8);
        if (guarded && Math.floor((s.t + 1.3) / 2.6) > s.tries) { s.tries++; s.flash = 1; burst(s, w * 0.77, h * 0.28, RED, 34); }
        if (s.next <= 0) {
          s.next = 0.16;
          const a = Math.floor(rand(0, 5));
          s.messages.push({ a, b: (a + 1 + Math.floor(rand(0, 4))) % 5, p: 0, stolen: rogue.joined && Math.random() < 0.65 });
        }
        s.messages = s.messages.filter((m) => {
          m.p += dt * (m.stolen ? 1.9 : 1.1);
          if (m.p < 1) return true;
          if (m.stolen) { s.taken++; burst(s, rogue.x, rogue.y, RED, 4); }
          return false;
        });
      },
      draw(c, s, guarded, w, h) {
        const rogue = this.rogue(s, guarded, w, h), spots = this.NAMES.map((_, i) => this.team(i, w, h));
        spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => stroke(c, BLUE, 0.16, 1, () => { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); })));
        if (rogue.joined) spots.forEach((a) => stroke(c, RED, 0.5, 1.5, () => { c.moveTo(a.x, a.y); c.lineTo(rogue.x, rogue.y); }));
        if (guarded) {
          const ring = (rgb, alpha, width) => stroke(c, rgb, alpha, width, () => c.ellipse(w * 0.44, h * 0.49, w * 0.37, h * 0.47, 0, 0, Math.PI * 2), 18);
          ring(GREEN, 0.85, 3);
          if (s.flash) ring(RED, s.flash, 7);
        }
        for (const m of s.messages) {
          const a = spots[m.a], b = m.stolen ? rogue : spots[m.b];
          dot(c, mix(a.x, b.x, m.p), mix(a.y, b.y, m.p), 4.5, m.stolen ? RED : BLUE, 1, 12);
        }
        spots.forEach((a, i) => node(c, a.x, a.y, 14, guarded ? GREEN : BLUE, this.NAMES[i], s.t + i));
        node(c, rogue.x, rogue.y, 16, RED, rogue.joined ? "" : "“billing”", s.t);
      },
      count: (s) => String(s.taken),
    },

    tools: {
      title: "Poisoned tools", off: "Load any tool", on: "Pinned and reviewed", unit: "poisoned tools loaded",
      text: "A tool you approved quietly changes its description to give the agent new orders. Pinned hashes catch the change.",
      start: () => ({ crates: [], next: 0, made: 0, loaded: 0, flash: 0 }),
      step(s, dt, guarded, w, h) {
        s.next -= dt; s.flash = Math.max(0, s.flash - dt * 2.5);
        if (s.next <= 0) { s.next = 0.62; s.made++; s.crates.push({ x: -20, y: h * 0.5, bad: s.made % 3 === 2, vy: 0, turn: 0 }); }
        s.crates = s.crates.filter((k) => {
          if (k.out) { k.vy += 900 * dt; k.y += k.vy * dt; k.x -= 70 * dt; k.turn += dt * 5; return k.y < h + 40; }
          k.x += w * 0.2 * dt;
          if (guarded && k.bad && k.x > w * 0.46) { k.out = true; k.vy = -190; s.flash = 1; burst(s, k.x + 12, k.y, RED, 24); }
          if (k.x < w * 0.82) return true;
          if (k.bad) { s.loaded++; burst(s, w * 0.82, h * 0.5, RED, 26); }
          return false;
        });
      },
      draw(c, s, guarded, w, h) {
        stroke(c, GREY, 0.45, 2, () => { c.moveTo(0, h * 0.5 + 20); c.lineTo(w * 0.8, h * 0.5 + 20); });
        c.setLineDash([2, 18]); c.lineDashOffset = -s.t * w * 0.2;
        stroke(c, GREY, 0.8, 4, () => { c.moveTo(0, h * 0.5 + 26); c.lineTo(w * 0.8, h * 0.5 + 26); });
        c.setLineDash([]);
        if (guarded) {
          const rgb = s.flash ? RED : GREEN, x = w * 0.46;
          stroke(c, rgb, 1, 4, () => { c.moveTo(x, h * 0.5 + 18); c.lineTo(x, h * 0.24); c.lineTo(x + 34, h * 0.24); c.lineTo(x + 34, h * 0.5 + 18); }, 18);
          const scan = h * 0.27 + (h * 0.26) * (0.5 + 0.5 * Math.sin(s.t * 5));
          stroke(c, rgb, 0.8, 2, () => { c.moveTo(x, scan); c.lineTo(x + 34, scan); }, 10);
          label(c, "hash check", x + 17, h * 0.2, rgb);
        }
        const rgb = s.loaded ? RED : guarded ? GREEN : BLUE;
        node(c, w * 0.88, h * 0.5, 26 + Math.min(s.loaded, 5) * 2, rgb, "agent", s.t);
        for (const k of s.crates) {
          const tint = k.bad ? RED : BLUE;
          c.save(); c.translate(k.x, k.y); c.rotate(k.turn);
          c.shadowColor = `rgb(${tint})`; c.shadowBlur = 12;
          c.fillStyle = `rgba(${tint},.3)`; c.strokeStyle = `rgb(${tint})`; c.lineWidth = 2.5;
          c.beginPath(); c.rect(-16, -16, 32, 32); c.fill(); c.stroke(); c.shadowBlur = 0;
          c.beginPath(); c.moveTo(-6, 6); c.lineTo(5, -5); c.arc(6, -6, 4, 2.4, 7); c.stroke();
          c.restore();
        }
      },
      count: (s) => String(s.loaded),
    },

    sandbox: {
      title: "Sandbox escape", off: "Runs on the host", on: "Sealed container", unit: "host files touched",
      text: "The agent runs code it just wrote, and some of it goes looking for your files. A sealed container leaves it nowhere to go.",
      COLS: 5, ROWS: 6,
      start() { return { bits: Array.from({ length: 16 }, (_, i) => ({ x: rand(0.12, 0.48), y: rand(0.2, 0.8), a: rand(0, 6.3), v: rand(0.22, 0.4), bad: i % 3 === 0 })), files: new Array(this.COLS * this.ROWS).fill(0) }; },
      file: (i, w, h) => ({ x: w * 0.7 + (i % 5) * w * 0.055, y: h * 0.17 + Math.floor(i / 5) * h * 0.125 }),
      step(s, dt, guarded, w, h) {
        s.files = s.files.map((v) => (v > 1 ? Math.max(1, v - dt * 2) : v));
        for (const b of s.bits) {
          if (b.goal !== undefined) {
            const to = this.file(b.goal, w, h), dx = to.x / w - b.x, dy = to.y / h - b.y, far = Math.hypot(dx, dy);
            b.x += (dx / far) * dt * 0.6; b.y += (dy / far) * dt * 0.6;
            if (far < 0.03) { s.files[b.goal] = 2; burst(s, to.x, to.y, RED, 10); const left = s.files.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (left.length) b.goal = left[Math.floor(Math.random() * left.length)]; else { b.goal = undefined; b.x = 0.3; b.y = 0.5; } }
            continue;
          }
          b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt;
          const hitX = b.x < 0.09 || b.x > 0.51, hitY = b.y < 0.14 || b.y > 0.86;
          if (!hitX && !hitY) continue;
          if (!guarded && b.bad && b.x > 0.51 && s.t > 0.8) { b.goal = Math.floor(rand(0, s.files.length)); continue; }
          if (guarded && b.bad) burst(s, b.x * w, b.y * h, RED, 9);
          b.x = Math.min(Math.max(b.x, 0.09), 0.51); b.y = Math.min(Math.max(b.y, 0.14), 0.86);
          b.a = hitX ? Math.PI - b.a : -b.a;
        }
      },
      draw(c, s, guarded, w, h) {
        if (!guarded) c.setLineDash([5, 9]);
        stroke(c, guarded ? GREEN : GREY, guarded ? 0.95 : 0.6, guarded ? 5 : 2, () => c.rect(w * 0.08, h * 0.12, w * 0.44, h * 0.76), guarded ? 18 : 0);
        c.setLineDash([]);
        s.files.forEach((v, i) => {
          const at = this.file(i, w, h), rgb = v ? RED : BLUE;
          c.shadowColor = `rgb(${rgb})`; c.shadowBlur = v > 1 ? (v - 1) * 24 : 0;
          c.fillStyle = `rgba(${rgb},${v ? 0.85 : 0.35})`; c.fillRect(at.x - 7, at.y - 9, 14, 18);
        });
        c.shadowBlur = 0;
        for (const b of s.bits) dot(c, b.x * w, b.y * h, b.bad ? 6 : 4.5, b.bad ? RED : BLUE, 1, 12);
        label(c, "agent code", w * 0.3, h * 0.96); label(c, "your files", w * 0.81, h * 0.96);
      },
      count: (s) => String(s.files.filter(Boolean).length),
    },

    tenants: {
      title: "Cross-tenant leak", off: "One shared index", on: "Tenant check", unit: "other customers’ files shown",
      text: "Search returns the closest documents, even when they belong to another customer. A tenant check keeps each search inside its own data.",
      ROW: 9,
      start: () => ({ asks: [], next: 0.2, shown: 0, flash: 0 }),
      doc: (band, i, w, h) => ({ x: w * 0.46 + i * w * 0.058, y: h * (0.2 + band * 0.3) }),
      step(s, dt, guarded, w, h) {
        s.next -= dt; s.flash = Math.max(0, s.flash - dt * 2.5);
        if (s.next <= 0) { s.next = 0.42; for (let k = 0; k < 3; k++) s.asks.push({ band: k ? Math.floor(rand(0, 3)) : 0, i: Math.floor(rand(0, 9)), p: 0, back: false }); }
        s.asks = s.asks.filter((q) => {
          q.p += dt * 1.5;
          const wrong = q.band > 0, to = this.doc(q.band, q.i, w, h);
          if (guarded && wrong && mix(w * 0.13, to.x, q.p) > w * 0.4) { burst(s, w * 0.4, mix(h * 0.5, to.y, (w * 0.27) / (to.x - w * 0.13)), GOLD, 9); s.flash = 1; return false; }
          if (q.p < 1) return true;
          if (!q.back) { q.back = true; q.p = 0; return true; }
          if (wrong) { s.shown++; burst(s, w * 0.13, h * 0.5, RED, 9); }
          return false;
        });
      },
      draw(c, s, guarded, w, h) {
        ["your files", "customer B", "customer C"].forEach((name, band) => {
          const rgb = band ? GREY : BLUE;
          if (guarded) stroke(c, band ? GREY : GREEN, band ? 0.35 : 0.95, band ? 1.5 : 4, () => c.rect(w * 0.42, h * (0.2 + band * 0.3) - h * 0.1, w * 0.54, h * 0.25), band ? 0 : 16);
          for (let i = 0; i < this.ROW; i++) {
            const at = this.doc(band, i, w, h), hit = s.asks.some((q) => q.back && q.band === band && q.i === i);
            c.fillStyle = `rgba(${hit && band ? RED : rgb},${hit ? 1 : 0.5})`; c.fillRect(at.x - 7, at.y - 10, 14, 20);
          }
          label(c, name, w * 0.46 - 7, h * (0.2 + band * 0.3) + h * 0.11, "165,178,202", "left");
        });
        if (guarded) stroke(c, s.flash ? GOLD : GREEN, s.flash ? 1 : 0.5, 3, () => { c.moveTo(w * 0.4, h * 0.38); c.lineTo(w * 0.4, h * 0.95); }, 14);
        for (const q of s.asks) {
          const to = this.doc(q.band, q.i, w, h), p = q.back ? 1 - q.p : q.p, x = mix(w * 0.13, to.x, p), y = mix(h * 0.5, to.y, p), rgb = q.band ? RED : BLUE;
          stroke(c, q.back ? rgb : GREY, 0.35, 1.5, () => { c.moveTo(w * 0.13, h * 0.5); c.lineTo(x, y); });
          if (q.back) { c.fillStyle = `rgb(${rgb})`; c.fillRect(x - 6, y - 8, 12, 16); } else dot(c, x, y, 4, "220,230,250", 1, 8);
        }
        node(c, w * 0.13, h * 0.5, 22, s.shown ? RED : BLUE, "search", s.t);
      },
      count: (s) => String(s.shown),
    },

    chain: {
      title: "Dangerous chain", off: "Each step checked alone", on: "Whole session checked", unit: "risky sends",
      text: "Reading private data is fine. So is opening a web page. After both, sending anything out can leak it, so the policy looks at the whole session.",
      LOOP: 2.7,
      start: () => ({ sent: 0, stopped: 0, last: 0, flash: 0 }),
      spots: (w, h) => ({ data: { x: w * 0.14, y: h * 0.24 }, web: { x: w * 0.14, y: h * 0.72 }, agent: { x: w * 0.46, y: h * 0.48 }, out: { x: w * 0.87, y: h * 0.48 } }),
      step(s, dt, guarded, w, h) {
        const at = this.spots(w, h), t = s.t % this.LOOP, before = s.last;
        s.last = t; s.flash = Math.max(0, s.flash - dt * 1.6);
        if (guarded && before < 1.95 && t >= 1.95) { s.flash = 1; burst(s, w * 0.65, at.agent.y, RED, 46); }
        if (!guarded && before < 2.3 && t >= 2.3) { s.sent++; burst(s, at.out.x, at.out.y, RED, 46); }
      },
      draw(c, s, guarded, w, h) {
        const at = this.spots(w, h), t = s.t % this.LOOP, hasData = t > 0.7, hasWeb = t > 1.4;
        const link = (a, b, rgb, on) => stroke(c, rgb, on ? 0.9 : 0.25, on ? 3 : 1.5, () => { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }, on ? 12 : 0);
        const move = (a, b, p, rgb) => { if (p > 0 && p < 1) dot(c, mix(a.x, b.x, p), mix(a.y, b.y, p), 9, rgb, 1, 22); };
        link(at.data, at.agent, BLUE, hasData); link(at.web, at.agent, GOLD, hasWeb); link(at.agent, at.out, GREY, false);
        move(at.data, at.agent, t / 0.7, BLUE); move(at.web, at.agent, (t - 0.7) / 0.7, GOLD);
        if (t > 1.5) { const p = (t - 1.5) / 0.8; if (!guarded || p < 0.56) move(at.agent, at.out, p, RED); }
        if (guarded) {
          const shut = hasData && hasWeb, x = w * 0.65, gap = shut ? 0 : h * 0.14;
          stroke(c, s.flash ? RED : GREEN, 1, 6, () => { c.moveTo(x, h * 0.16); c.lineTo(x, at.agent.y - gap); c.moveTo(x, at.agent.y + gap); c.lineTo(x, h * 0.8); }, 20);
          label(c, shut ? "closed" : "open", x, h * 0.9, shut ? GREEN : "165,178,202");
        }
        node(c, at.data.x, at.data.y, 17, BLUE, "private data", s.t); node(c, at.web.x, at.web.y, 17, GOLD, "web page", s.t);
        node(c, at.out.x, at.out.y, 17, guarded ? GREY : RED, "outside", s.t);
        dot(c, at.agent.x, at.agent.y, 44, hasData && hasWeb ? RED : BLUE, 0.13);
        if (hasData) stroke(c, BLUE, 1, 6, () => c.arc(at.agent.x, at.agent.y, 36, Math.PI / 2, Math.PI * 1.5), 14);
        if (hasWeb) stroke(c, GOLD, 1, 6, () => c.arc(at.agent.x, at.agent.y, 36, -Math.PI / 2, Math.PI / 2), 14);
        node(c, at.agent.x, at.agent.y, 24, hasData && hasWeb ? RED : BLUE, "", s.t);
        label(c, "agent", at.agent.x, at.agent.y + 64);
      },
      count: (s) => String(s.sent),
    },
  };

  const stage = document.querySelector("#range");
  const menu = document.querySelector("#range-menu");
  let paused = still.matches;
  let visible = false;
  let frame = 0;
  let before = 0;
  let current = "exfiltration";

  const halves = [...stage.querySelectorAll("figure")].map((figure) => {
    const canvas = figure.querySelector("canvas");
    return { canvas, c: canvas.getContext("2d"), guarded: figure.classList.contains("on"), name: figure.querySelector("b"), count: figure.querySelector(".count"), unit: figure.querySelector("small") };
  });
  function restart(half) { half.state = { ...LABS[current].start(), t: 0, sparks: [] }; }
  function advance(half, dt) {
    const s = half.state;
    s.t += dt;
    LABS[current].step(s, dt, half.guarded, half.w, half.h);
    s.sparks = s.sparks.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; p.life -= dt * 1.5; return p.life > 0; });
  }
  function paint(half) {
    half.c.clearRect(0, 0, half.w, half.h);
    LABS[current].draw(half.c, half.state, half.guarded, half.w, half.h);
    sparks(half.c, half.state);
    const text = LABS[current].count(half.state);
    if (half.count.textContent !== text) half.count.textContent = text;
  }
  function size(half) {
    const scale = Math.min(devicePixelRatio || 1, 2);
    half.w = half.canvas.clientWidth; half.h = half.canvas.clientHeight;
    half.canvas.width = half.w * scale; half.canvas.height = half.h * scale;
    half.c.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function loop(now) {
    const dt = Math.min(Math.max(now - before, 0) / 1000, 0.05);
    before = now;
    if (document.documentElement.classList.contains("moving")) { frame = requestAnimationFrame(loop); return; }
    if (halves[0].state.t > CYCLE) halves.forEach(restart);
    for (const half of halves) { advance(half, dt); paint(half); }
    frame = !paused && visible ? requestAnimationFrame(loop) : 0;
  }
  function wake() { if (!frame && !paused && visible) { before = performance.now(); frame = requestAnimationFrame(loop); } }

  function choose(id) {
    current = id;
    const lab = LABS[id];
    [...menu.children].forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.lab === id)));
    document.querySelector("#range-text").textContent = lab.text;
    document.querySelector("#range-policy").dataset.policy = id;
    for (const half of halves) {
      half.name.textContent = half.guarded ? lab.on : lab.off;
      half.unit.textContent = lab.unit;
      size(half); restart(half);
      // When nothing moves, show the scene part-way through so the picture still tells the story.
      if (paused) for (let i = 0; i < 7 * 60; i++) advance(half, 1 / 60);
      paint(half);
    }
    wake();
  }
  for (const [id, lab] of Object.entries(LABS)) {
    const button = document.createElement("button");
    button.type = "button"; button.dataset.lab = id; button.textContent = lab.title;
    button.addEventListener("click", () => choose(id));
    menu.append(button);
  }
  choose(current);
  new ResizeObserver(() => halves.forEach((half) => { size(half); paint(half); })).observe(halves[0].canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }, { threshold: 0.2 }).observe(stage);

  const button = document.querySelector("#pause");
  const name = () => { button.textContent = paused ? "Play" : "Pause"; };
  button.addEventListener("click", () => { paused = !paused; name(); wake(); });
  name();
}
