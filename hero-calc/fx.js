/* Full-screen canvas effects + WebAudio synth. Effects are aimed at a target point
   (usually the pressed key) and optionally start at a source point (the portrait). */
(function () {
  const cv = document.getElementById("fx"), ctx = cv.getContext("2d");
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, DPR = 1, running = false, last = 0;
  const parts = [], shapes = [];
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const TAU = Math.PI * 2;

  function resize() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + "px"; cv.style.height = H + "px"; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  addEventListener("resize", resize); resize();

  const MAXP = REDUCE ? 250 : 1600;
  function P(o) {
    if (parts.length > MAXP) return null;
    const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, drag: .985, life: 1, t: 0, size: 3, grow: 0, color: "#fff", shape: "circle", rot: 0, vr: 0, alpha: 1, add: true }, o);
    parts.push(p); kick(); return p;
  }
  function S(dur, draw, delay = 0) { shapes.push({ t: -delay, dur, draw }); kick(); }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  function burst(x, y, n, o = {}) {
    const n2 = REDUCE ? Math.ceil(n / 4) : n;
    for (let i = 0; i < n2; i++) {
      const a = o.angle != null ? o.angle + R(-(o.spread || .5), o.spread || .5) : R(0, TAU), sp = R(o.min || 80, o.max || 420);
      P(Object.assign({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: R(o.lmin || .35, o.lmax || .9), size: R(o.smin || 1.5, o.smax || 4), color: Array.isArray(o.color) ? pick(o.color) : (o.color || "#fff"), shape: o.shape || "spark" }, o.extra || {}));
    }
  }

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    ctx.clearRect(0, 0, W, H);
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i]; s.t += dt; if (s.t < 0) continue;
      const k = s.t / s.dur; if (k >= 1) { shapes.splice(i, 1); continue; }
      ctx.save(); try { s.draw(ctx, k, s.t); } catch (e) { shapes.splice(i, 1); } ctx.restore();
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt; if (p.t >= p.life) { parts.splice(i, 1); continue; }
      if (p.update) p.update(p, dt);
      p.vx += p.ax * dt; p.vy += p.ay * dt; const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const k = p.t / p.life, a = p.alpha * (p.hold ? (k < p.hold ? 1 : 1 - (k - p.hold) / (1 - p.hold)) : 1 - k), sz = Math.max(.1, p.size + p.grow * p.t);
      drawP(p, a, sz, k);
    }
    if (parts.length || shapes.length) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  function drawP(p, a, sz, k) {
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.globalCompositeOperation = p.add ? "lighter" : "source-over";
    const col = p.colors ? p.colors[Math.min(p.colors.length - 1, (k * p.colors.length) | 0)] : p.color;
    ctx.fillStyle = ctx.strokeStyle = col;
    switch (p.shape) {
      case "circle": ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, TAU); ctx.fill(); break;
      case "spark": { ctx.lineWidth = sz; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(p.x - p.vx * .035, p.y - p.vy * .035); ctx.lineTo(p.x, p.y); ctx.stroke(); break; }
      case "square": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-sz / 2, -sz / 2, sz, sz); ctx.restore(); break;
      case "tri": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * .7, sz * .8); ctx.lineTo(-sz * .6, sz * .6); ctx.closePath(); ctx.fill(); if (p.edge) { ctx.strokeStyle = p.edge; ctx.lineWidth = 1; ctx.stroke(); } ctx.restore(); break;
      case "blade": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.moveTo(0, -sz * 3); ctx.lineTo(sz * .35, 0); ctx.lineTo(0, sz * .6); ctx.lineTo(-sz * .35, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = p.edge || "#22c55e"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); break;
      case "ring": ctx.lineWidth = p.lw || 2; ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, TAU); ctx.stroke(); break;
      case "flame": { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, TAU); ctx.fill(); break; }
      case "smoke": { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, TAU); ctx.fill(); break; }
      case "text": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.font = `${sz}px ${p.font || "Bangers, Impact, sans-serif"}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.text, 0, 0); ctx.restore(); break;
      case "card": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.shadowColor = "#ec4899"; ctx.shadowBlur = 14; ctx.fillStyle = "#fdf2f8"; ctx.fillRect(-sz * .7, -sz, sz * 1.4, sz * 2); ctx.fillStyle = "#db2777"; ctx.font = `${sz}px Bangers, Impact`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.text || "♦", 0, 0); ctx.restore(); break;
      case "leaf": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, sz, sz * .45, 0, 0, TAU); ctx.fill(); ctx.restore(); break;
      case "crescent": ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.shadowColor = "#e0f2fe"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(0, 0, sz, .3 * Math.PI, 1.7 * Math.PI); ctx.arc(sz * .45, 0, sz * .8, 1.6 * Math.PI, .4 * Math.PI, true); ctx.closePath(); ctx.fill(); ctx.restore(); break;
    }
  }

  /* ── drawing helpers ── */
  function boltPts(x1, y1, x2, y2, d) {
    if (d < 6) return [[x2, y2]];
    const mx = (x1 + x2) / 2 + R(-d, d) * .6, my = (y1 + y2) / 2 + R(-d, d) * .6;
    return [...boltPts(x1, y1, mx, my, d / 2), ...boltPts(mx, my, x2, y2, d / 2)];
  }
  function strokeBolt(c, x1, y1, x2, y2, col, w, jag) {
    const pts = [[x1, y1], ...boltPts(x1, y1, x2, y2, jag || Math.hypot(x2 - x1, y2 - y1) / 3)];
    c.globalCompositeOperation = "lighter"; c.lineJoin = "round"; c.lineCap = "round";
    for (const [lw, cl, al] of [[w * 4, col, .25], [w * 1.8, col, .7], [w * .6, "#fff", 1]]) {
      c.globalAlpha *= 1; c.lineWidth = lw; c.strokeStyle = cl; const ga = c.globalAlpha; c.globalAlpha = ga * al;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); c.globalAlpha = ga;
    }
  }
  function flash(col, a = .35, dur = .25) { if (REDUCE) a *= .4; S(dur, (c, k) => { c.globalAlpha = a * (1 - k); c.fillStyle = col; c.fillRect(0, 0, W, H); }); }
  function ring(x, y, col, r0 = 10, r1 = 160, dur = .6, lw = 4, delay = 0) {
    S(dur, (c, k) => { c.globalCompositeOperation = "lighter"; c.globalAlpha = 1 - k; c.strokeStyle = col; c.lineWidth = lw * (1 - k) + .5; c.beginPath(); c.arc(x, y, r0 + (r1 - r0) * (1 - Math.pow(1 - k, 3)), 0, TAU); c.stroke(); }, delay);
  }
  function shake(el, cls = "fx-shake", ms = 450) { if (REDUCE || !el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }
  const ease = k => 1 - Math.pow(1 - k, 3);
  const lerp = (a, b, k) => a + (b - a) * k;
  const calcEl = () => document.getElementById("calc");

  /* ── effects ── */
  const VAR = { red: ["#ef4444", "#fecaca"], yellow: ["#facc15", "#fef9c3"], white: ["#f8fafc", "#bae6fd"], green: ["#22c55e", "#bbf7d0"], blue: ["#3b82f6", "#bfdbfe"], purple: ["#a855f7", "#e9d5ff"], gold: ["#f59e0b", "#fde68a"], pink: ["#ec4899", "#fbcfe8"], orange: ["#f97316", "#fed7aa"], dark: ["#7c2d12", "#fb923c"] };
  const cols = (ch, v) => VAR[v] || [ch.c[2], ch.c[0]];

  const FX = {
    lightning(ch, t, s, v) {
      const [c1] = cols(ch, v || "white"); const col = v ? c1 : (ch.c[2] || "#bfdbfe");
      flash(col, .28, .3);
      for (let i = 0; i < 3; i++) {
        const sx = t.x + R(-W * .35, W * .35);
        S(.38, (c, k) => { c.globalAlpha = (k < .5 ? 1 : 1 - (k - .5) * 2) * (Math.random() > .25 ? 1 : .3); strokeBolt(c, sx, -10, t.x + R(-6, 6), t.y, col, 3); }, i * .07);
      }
      burst(t.x, t.y, 40, { color: [col, "#fff"], max: 520 }); ring(t.x, t.y, col, 6, 130, .5, 5);
      shake(document.getElementById("shell"), "fx-shake", 350);
    },
    zap(ch, t, s, v) {
      const col = v ? VAR[v][0] : ch.c[2];
      for (let i = 0; i < 7; i++) {
        const a = R(0, TAU), r = R(40, 90);
        S(.22, (c, k) => { c.globalAlpha = 1 - k; strokeBolt(c, t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, t.x, t.y, col, 1.6, 14); }, i * .045);
      }
      burst(t.x, t.y, 26, { color: [col, "#fff"], max: 300 });
    },
    beam(ch, t, s, v) {
      const col = v ? VAR[v][0] : ch.c[2]; const sx = s.x, sy = s.y;
      S(.6, (c, k) => {
        const w = 22 * (k < .12 ? k / .12 : 1 - (k - .12) / .88);
        c.globalCompositeOperation = "lighter"; c.lineCap = "round";
        c.strokeStyle = col; c.globalAlpha = .45; c.lineWidth = w * 2.4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(t.x, t.y); c.stroke();
        c.globalAlpha = .9; c.lineWidth = w; c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = w * .35; c.stroke();
        c.globalAlpha = .8; c.fillStyle = "#fff"; c.beginPath(); c.arc(t.x, t.y, w * 1.4, 0, TAU); c.fill();
      });
      burst(t.x, t.y, 46, { color: [col, "#fff"], max: 480 }); ring(t.x, t.y, col, 8, 120, .5, 6); flash(col, .15, .2);
    },
    web(ch, t, s, v) {
      const col = v === "pink" ? "#f9a8d4" : "#f8fafc"; const sx = s.x, sy = s.y;
      S(.25, (c, k) => { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(lerp(sx, t.x, ease(k)), lerp(sy, t.y, ease(k))); c.stroke(); });
      S(1.5, (c, k) => {
        const sc = ease(Math.min(1, k * 4)), R0 = 110 * sc; c.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3;
        c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
        const n = 12;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + .2; c.moveTo(t.x, t.y); c.lineTo(t.x + Math.cos(a) * R0, t.y + Math.sin(a) * R0); }
        for (let r = 1; r <= 4; r++) { const rr = R0 * r / 4; for (let i = 0; i <= n; i++) { const a = i / n * TAU + .2, a2 = (i + .5) / n * TAU + .2; const x = t.x + Math.cos(a) * rr, y = t.y + Math.sin(a) * rr; if (i === 0) c.moveTo(x, y); else c.quadraticCurveTo(t.x + Math.cos(a2 - Math.PI / n) * rr * .85, t.y + Math.sin(a2 - Math.PI / n) * rr * .85, x, y); } }
        c.stroke();
      }, .2);
      burst(t.x, t.y, 18, { color: col, max: 220, extra: { add: false } });
    },
    shield(ch, t, s, v) {
      const rings = v === "task" ? ["#ea580c", "#f8fafc", "#ea580c", "#1e40af"] : ["#dc2626", "#f8fafc", "#dc2626", "#1d4ed8"];
      const y0 = t.y - 60;
      S(1.05, (c, k) => {
        let x, y;
        if (k < .42) { const q = ease(k / .42); x = lerp(-60, t.x, q); y = lerp(y0, t.y, q); }
        else { const q = (k - .42) / .58; x = lerp(t.x, W + 80, q * q); y = t.y - Math.sin(q * Math.PI) * 140 + q * 40; }
        c.translate(x, y); c.rotate(k * 30);
        const r = 30;
        rings.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r * (1 - i * .23), 0, TAU); c.fill(); });
        c.fillStyle = "#f8fafc"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 3.5 : 8.5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill();
        c.strokeStyle = "#0b0b12"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
        if (Math.random() < .8) P({ x: x + R(-8, 8), y: y + R(-8, 8), vx: R(-40, 40), vy: R(-40, 40), life: .35, size: R(2, 5), color: pick(rings), shape: "circle" });
      });
      setTimeout(() => { burst(t.x, t.y, 34, { color: ["#fff", "#93c5fd", "#fca5a5"], max: 500 }); ring(t.x, t.y, "#fff", 10, 110, .4, 5); SND.play("clang"); }, 440);
    },
    smash(ch, t, s, v) {
      const col = v ? VAR[v][0] : ch.c[2];
      shake(document.getElementById("shell"), "fx-shake-big", 600); flash("#fff", .3, .15);
      const cracks = [];
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R(-.2, .2), L = R(80, 240); cracks.push([[t.x, t.y], ...boltPts(t.x, t.y, t.x + Math.cos(a) * L, t.y + Math.sin(a) * L, 26)]); }
      S(1.4, (c, k) => {
        const reveal = Math.min(1, k * 6); c.globalAlpha = k < .6 ? 1 : 1 - (k - .6) / .4; c.lineJoin = "round";
        for (const pts of cracks) { const n = Math.max(2, (pts.length * reveal) | 0); for (const [lw, st] of [[5, "rgba(0,0,0,.75)"], [1.5, "rgba(255,255,255,.85)"]]) { c.lineWidth = lw; c.strokeStyle = st; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); } }
      });
      ring(t.x, t.y, col, 10, 220, .6, 8); ring(t.x, t.y, "#fff", 10, 150, .45, 3, .05);
      for (let i = 0; i < 26; i++) { const a = R(-Math.PI, 0) + R(-.4, .4), sp = R(200, 640); P({ x: t.x, y: t.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ay: 1300, life: R(.7, 1.2), size: R(4, 11), color: pick(["#57534e", "#78716c", "#a8a29e", ch.c[0]]), shape: "tri", vr: R(-10, 10), add: false, edge: "#0b0b12", hold: .7 }); }
      burst(t.x, t.y, 30, { color: [col, "#fff"], max: 520 });
    },
    portal(ch, t, s, v) {
      const pal = v === "dark" ? ["#7c2d12", "#ea580c", "#fde047", "#a855f7"] : v === "gold" ? ["#f59e0b", "#fde68a", "#fff"] : ["#f97316", "#fbbf24", "#fde68a", "#fff"];
      const Rr = 74;
      S(1.4, (c, k, tt) => {
        const g = k < .15 ? k / .15 : k > .8 ? 1 - (k - .8) / .2 : 1;
        c.globalCompositeOperation = "lighter"; c.globalAlpha = g;
        c.strokeStyle = pal[1]; c.lineWidth = 2; c.setLineDash([6, 8]); c.lineDashOffset = -tt * 120;
        c.beginPath(); c.arc(t.x, t.y, Rr * g, 0, TAU); c.stroke();
        c.beginPath(); c.arc(t.x, t.y, Rr * .7 * g, 0, TAU); c.stroke(); c.setLineDash([]);
        c.save(); c.translate(t.x, t.y); c.rotate(tt * 1.4); c.strokeStyle = pal[0]; c.lineWidth = 1.5;
        c.strokeRect(-Rr * .5 * g, -Rr * .5 * g, Rr * g, Rr * g); c.rotate(Math.PI / 4); c.strokeRect(-Rr * .5 * g, -Rr * .5 * g, Rr * g, Rr * g); c.restore();
        if (!REDUCE) for (let i = 0; i < 9; i++) { const a = R(0, TAU), rr = Rr * g; P({ x: t.x + Math.cos(a) * rr, y: t.y + Math.sin(a) * rr, vx: -Math.sin(a) * R(150, 420), vy: Math.cos(a) * R(150, 420) + 40, ay: 380, life: R(.25, .6), size: R(1.5, 3), color: pick(pal), shape: "spark" }); }
      });
    },
    hex(ch, t, s, v) {
      const pal = VAR[v] ? [VAR[v][0], VAR[v][1], "#fff"] : [ch.c[0], ch.c[2], "#fff"];
      for (let i = 0; i < 70; i++) {
        const ang = R(0, TAU), rad = R(60, 190), w = R(2.5, 5) * (Math.random() < .5 ? 1 : -1);
        P({ x: t.x, y: t.y, life: R(.8, 1.5), size: R(4, 10), grow: -3, color: pick(pal), shape: "flame", ang, rad, w, update(p, dt) { p.ang += p.w * dt; p.rad *= Math.pow(.25, dt); p.x = t.x + Math.cos(p.ang) * p.rad; p.y = t.y + Math.sin(p.ang) * p.rad * .8; } });
      }
      S(1.2, (c, k, tt) => { c.globalCompositeOperation = "lighter"; c.globalAlpha = (1 - k) * .8; c.strokeStyle = pal[0]; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU * 2.2 + tt * 4, r = 20 + i * 1.4; c.lineTo(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r * .8); } c.stroke(); });
      flash(pal[0], .12, .4);
    },
    fire(ch, t, s, v) {
      const pal = v === "red" ? ["#fff1f2", "#fda4af", "#ef4444", "#7f1d1d", "#1c0505"] : ["#fffbe6", "#fde047", "#f97316", "#dc2626", "#2a0a02"];
      const n = REDUCE ? 20 : 90;
      for (let i = 0; i < n; i++) P({ x: R(0, W), y: H + 20, vx: R(-30, 30), vy: R(-520, -220), life: R(.6, 1.3), size: R(14, 34), grow: -10, colors: pal, shape: "flame", drag: .99 });
      for (let i = 0; i < 40; i++) P({ x: t.x + R(-20, 20), y: t.y, vx: R(-120, 120), vy: R(-380, -120), life: R(.5, 1), size: R(10, 24), grow: -12, colors: pal, shape: "flame" });
      flash("#f97316", .18, .4); ring(t.x, t.y, pal[2], 10, 140, .5, 6);
    },
    ice(ch, t) {
      const branches = [];
      const grow = (x, y, a, len, depth) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; branches.push([x, y, x2, y2, depth]); if (depth < 3) { grow(x2, y2, a + R(.4, .8), len * .6, depth + 1); grow(x2, y2, a - R(.4, .8), len * .6, depth + 1); } };
      for (let i = 0; i < 7; i++) { grow(R(0, W), 0, Math.PI / 2 + R(-.4, .4), R(50, 110), 0); grow(R(0, W), H, -Math.PI / 2 + R(-.4, .4), R(50, 110), 0); }
      for (let i = 0; i < 4; i++) { grow(0, R(0, H), R(-.4, .4), R(50, 110), 0); grow(W, R(0, H), Math.PI + R(-.4, .4), R(50, 110), 0); }
      S(1.8, (c, k) => {
        c.globalAlpha = k < .7 ? .22 : .22 * (1 - (k - .7) / .3); c.fillStyle = "#7dd3fc"; c.fillRect(0, 0, W, H);
        c.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3; c.strokeStyle = "#e0f2fe"; c.lineCap = "round"; c.shadowColor = "#38bdf8"; c.shadowBlur = 8;
        const rv = Math.min(1, k * 3);
        for (const [x, y, x2, y2, d] of branches) { const q = Math.max(0, Math.min(1, rv * 4 - d)); if (!q) continue; c.lineWidth = 3.5 - d * .8; c.beginPath(); c.moveTo(x, y); c.lineTo(lerp(x, x2, q), lerp(y, y2, q)); c.stroke(); }
      });
      for (let i = 0; i < 34; i++) P({ x: t.x, y: t.y, vx: R(-260, 260), vy: R(-260, 260), life: R(.6, 1.2), size: R(10, 18), color: pick(["#e0f2fe", "#bae6fd", "#fff"]), shape: "text", text: "❄", font: "sans-serif", vr: R(-3, 3) });
      ring(t.x, t.y, "#bae6fd", 10, 150, .6, 5);
    },
    slash(ch, t, s, v) {
      const col = v ? VAR[v][0] : ch.c[2]; const a = -.9 + R(-.2, .2);
      const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, L = 170;
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 26, cx = t.x + nx * off, cy = t.y + ny * off;
        S(.7, (c, k) => {
          const rv = Math.min(1, k * 5), fade = k < .4 ? 1 : 1 - (k - .4) / .6;
          const x1 = cx - dx * L, y1 = cy - dy * L, x2 = cx - dx * L + dx * 2 * L * rv, y2 = cy - dy * L + dy * 2 * L * rv;
          c.globalCompositeOperation = "lighter"; c.globalAlpha = fade; c.lineCap = "round";
          c.strokeStyle = col; c.lineWidth = 12; c.globalAlpha = fade * .45; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
          c.globalAlpha = fade; c.strokeStyle = "#fff"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        }, i * .05);
      }
      burst(t.x, t.y, 30, { color: [col, "#fff"], max: 420, angle: a + Math.PI / 2, spread: 1.2 });
      shake(calcEl(), "fx-shake", 300);
    },
    shrink(ch, t) {
      shake(calcEl(), "fx-shrink", 800);
      for (let i = 0; i < 50; i++) { const a = R(0, TAU), r = R(140, 260); P({ x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 1.6, vy: -Math.sin(a) * r * 1.6, drag: 1, life: .6, size: R(1.5, 3.5), color: pick(["#ef4444", "#93c5fd", "#fff"]), shape: "circle" }); }
      ring(t.x, t.y, "#ef4444", 200, 6, .6, 3); ring(t.x, t.y, "#93c5fd", 6, 200, .6, 3, .6);
    },
    bamf(ch, t) {
      const puff = (x, y) => { for (let i = 0; i < 26; i++) P({ x: x + R(-14, 14), y: y + R(-14, 14), vx: R(-120, 120), vy: R(-140, 60), drag: .94, life: R(.8, 1.4), size: R(14, 26), grow: 34, color: pick(["rgba(76,29,149,.85)", "rgba(30,27,75,.85)", "rgba(107,114,128,.8)", "rgba(15,23,42,.9)"]), shape: "smoke", add: false }); };
      puff(t.x, t.y); const x2 = R(W * .15, W * .85), y2 = R(H * .15, H * .6); setTimeout(() => puff(x2, y2), 180);
      burst(t.x, t.y, 12, { color: "#c4b5fd", max: 160 });
    },
    symbiote(ch, t, s, v) {
      const main = v === "red" ? "#991b1b" : "#050505", hi = v === "red" ? "#fbbf24" : (ch.id === "knull" ? "#dc2626" : "#e5e7eb");
      const tend = [];
      for (let i = 0; i < 8; i++) {
        const e = i % 4, sx = e === 0 ? R(0, W) : e === 1 ? W + 20 : e === 2 ? R(0, W) : -20, sy = e === 0 ? -20 : e === 1 ? R(0, H) : e === 2 ? H + 20 : R(0, H);
        tend.push({ sx, sy, ph: R(0, TAU), w: R(10, 18), ex: t.x + R(-50, 50), ey: t.y + R(-50, 50) });
      }
      S(1.5, (c, k, tt) => {
        const reach = k < .35 ? ease(k / .35) : k < .7 ? 1 : 1 - ease((k - .7) / .3);
        for (const td of tend) {
          const ex = lerp(td.sx, td.ex, reach), ey = lerp(td.sy, td.ey, reach);
          const mx = (td.sx + ex) / 2 + Math.sin(tt * 6 + td.ph) * 60, my = (td.sy + ey) / 2 + Math.cos(tt * 5 + td.ph) * 60;
          c.lineCap = "round"; c.strokeStyle = main; c.lineWidth = td.w; c.beginPath(); c.moveTo(td.sx, td.sy); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
          c.strokeStyle = hi; c.globalAlpha = .55; c.lineWidth = 2; c.beginPath(); c.moveTo(td.sx, td.sy); c.quadraticCurveTo(mx - 4, my - 4, ex, ey); c.stroke(); c.globalAlpha = 1;
        }
      });
      S(.9, (c, k) => { c.globalAlpha = .35 * (1 - k); c.fillStyle = main; c.fillRect(0, 0, W, H); }, .3);
    },
    cosmic(ch, t, s, v) {
      const pal = v === "gold" ? ["#fde68a", "#f59e0b", "#fff"] : [ch.c[2], ch.c[0], "#fff", "#c4b5fd"];
      const cx = W / 2, cy = H / 2;
      for (let i = 0; i < (REDUCE ? 30 : 140); i++) { const a = R(0, TAU), r = R(10, 80); P({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, ax: Math.cos(a) * 2600, ay: Math.sin(a) * 2600, drag: 1, life: R(.5, .9), size: R(1, 2.5), color: pick(pal), shape: "spark" }); }
      S(1.2, (c, k) => { const g = c.createRadialGradient(t.x, t.y, 0, t.x, t.y, 220); g.addColorStop(0, pal[0]); g.addColorStop(1, "rgba(0,0,0,0)"); c.globalCompositeOperation = "lighter"; c.globalAlpha = .55 * Math.sin(k * Math.PI); c.fillStyle = g; c.fillRect(t.x - 220, t.y - 220, 440, 440); });
      burst(t.x, t.y, 40, { color: pal, max: 360, shape: "circle", smin: 1, smax: 3 });
      flash(pal[1], .2, .5);
    },
    stones(ch, t) {
      const st = ["#3b82f6", "#facc15", "#ef4444", "#a855f7", "#22c55e", "#f97316"];
      S(1.3, (c, k, tt) => {
        const r = k < .7 ? 70 : 70 * (1 - (k - .7) / .3);
        st.forEach((col, i) => { const a = i / 6 * TAU + tt * 5, x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r * .8; c.globalCompositeOperation = "lighter"; c.shadowColor = col; c.shadowBlur = 18; c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); });
      });
      setTimeout(() => { flash("#fde68a", .5, .35); st.forEach(col => burst(t.x, t.y, 14, { color: [col, "#fff"], max: 520 })); ring(t.x, t.y, "#fde68a", 10, 260, .7, 8); shake(document.getElementById("shell"), "fx-shake-big", 500); }, 1050);
    },
    magnet(ch, t) {
      const shards = [];
      for (let i = 0; i < 22; i++) shards.push(P({ x: t.x, y: t.y, life: 1.5, size: R(6, 12), color: pick(["#9ca3af", "#d1d5db", "#6b7280"]), edge: "#0b0b12", shape: "tri", add: false, ang: R(0, TAU), rad: R(70, 130), w: R(3, 5), vr: R(-6, 6), hold: .8, update(p, dt) { if (p.t < .9) { p.ang += p.w * dt; p.x = t.x + Math.cos(p.ang) * p.rad; p.y = t.y + Math.sin(p.ang) * p.rad * .75; } else if (!p.flung) { p.flung = true; p.vx = Math.cos(p.ang) * 700; p.vy = Math.sin(p.ang) * 700; } } }));
      S(1.2, (c, k, tt) => { c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.sin(k * Math.PI) * .8; for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? "#a855f7" : "#ef4444"; c.lineWidth = 2; c.beginPath(); c.ellipse(t.x, t.y, 50 + i * 26, 22 + i * 12, tt * (i % 2 ? 1.5 : -1.5), 0, TAU); c.stroke(); } });
    },
    arrows(ch, t, s, v) {
      for (let i = 0; i < (v === "darts" ? 5 : 3); i++) {
        const sx = -30, sy = t.y + R(-160, 160), tx = t.x + R(-12, 12), ty = t.y + R(-12, 12), ang = Math.atan2(ty - sy, tx - sx);
        S(.32, (c, k) => {
          const q = ease(k), x = lerp(sx, tx, q), y = lerp(sy, ty, q);
          c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(lerp(sx, tx, Math.max(0, q - .3)), lerp(sy, ty, Math.max(0, q - .3))); c.lineTo(x, y); c.stroke();
          c.translate(x, y); c.rotate(ang); c.strokeStyle = v === "darts" ? "#e5e7eb" : "#a16207"; c.lineWidth = 3; c.beginPath(); c.moveTo(-40, 0); c.lineTo(0, 0); c.stroke();
          c.fillStyle = v === "darts" ? "#f8fafc" : "#a855f7"; c.beginPath(); c.moveTo(6, 0); c.lineTo(-6, -5); c.lineTo(-6, 5); c.fill();
          if (v !== "darts") { c.fillStyle = "#facc15"; c.fillRect(-42, -4, 8, 3); c.fillRect(-42, 1, 8, 3); }
        }, i * .12);
        setTimeout(() => { burst(tx, ty, 16, { color: [ch.c[2], "#fff"], max: 300 }); SND.play("thunk"); }, i * 120 + 320);
      }
    },
    gunfire(ch, t) {
      for (let i = 0; i < 10; i++) setTimeout(() => {
        const side = Math.random() < .5 ? -10 : W + 10, sy = R(H * .2, H * .8), tx = t.x + R(-30, 30), ty = t.y + R(-30, 30), a = Math.atan2(ty - sy, tx - side);
        P({ x: side, y: sy, vx: Math.cos(a) * 3200, vy: Math.sin(a) * 3200, drag: 1, life: Math.hypot(tx - side, ty - sy) / 3200, size: 2.5, color: "#fde68a", shape: "spark" });
        burst(tx, ty, 6, { color: ["#fde68a", "#fff"], max: 240, lmax: .3 });
        P({ x: tx, y: ty, vx: R(-120, 120), vy: R(-260, -120), ay: 1200, life: .8, size: 5, color: "#ca8a04", shape: "square", vr: R(-12, 12), add: false });
      }, i * 60);
      flash("#fde68a", .1, .6);
    },
    blaster(ch, t, s, v) {
      const col = v ? VAR[v][0] : "#f97316";
      for (let i = 0; i < 5; i++) {
        const ox = R(-16, 16), oy = R(-16, 16);
        S(.22, (c, k) => {
          const x = lerp(s.x, t.x + ox, k), y = lerp(s.y, t.y + oy, k), a = Math.atan2(t.y - s.y, t.x - s.x);
          c.globalCompositeOperation = "lighter"; c.translate(x, y); c.rotate(a); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col; c.fillRect(-26, -3.5, 52, 7); c.fillStyle = "#fff"; c.fillRect(-20, -1.5, 40, 3);
        }, i * .09);
        setTimeout(() => burst(t.x + ox, t.y + oy, 12, { color: [col, "#fff"], max: 280 }), i * 90 + 220);
      }
    },
    glitch(ch, t) {
      shake(calcEl(), "fx-glitch", 650);
      S(.65, (c, k) => {
        for (let i = 0; i < 14; i++) { if (Math.random() < .4) continue; c.globalAlpha = R(.15, .6); c.fillStyle = pick([ch.c[0], ch.c[1], "#ef4444", "#22d3ee", "#fff"]); c.fillRect(R(0, W), R(0, H), R(40, 300), R(2, 18)); }
        c.globalAlpha = .12; c.fillStyle = "#000"; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5);
      });
      burst(t.x, t.y, 20, { color: ["#ef4444", "#22d3ee"], shape: "square", max: 300 });
    },
    cube(ch, t) {
      const V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
      S(1.3, (c, k, tt) => {
        const sz = 40 + ease(Math.min(1, k * 2)) * 30, ay = tt * 3, ax = tt * 2;
        const pr = V.map(([x, y, z]) => { let x1 = x * Math.cos(ay) - z * Math.sin(ay), z1 = x * Math.sin(ay) + z * Math.cos(ay); let y1 = y * Math.cos(ax) - z1 * Math.sin(ax); return [t.x + x1 * sz, t.y + y1 * sz]; });
        c.globalCompositeOperation = "lighter"; c.globalAlpha = k < .8 ? 1 : 1 - (k - .8) / .2; c.shadowColor = "#38bdf8"; c.shadowBlur = 16; c.strokeStyle = "#7dd3fc"; c.lineWidth = 3;
        c.beginPath(); for (const [a, b] of E) { c.moveTo(pr[a][0], pr[a][1]); c.lineTo(pr[b][0], pr[b][1]); } c.stroke();
        if (Math.random() < .5) strokeBolt(c, t.x, t.y, t.x + R(-120, 120), t.y + R(-120, 120), "#38bdf8", 1.2, 12);
      });
      setTimeout(() => { burst(t.x, t.y, 50, { color: ["#38bdf8", "#e0f2fe", "#fff"], max: 600 }); flash("#38bdf8", .25, .3); }, 1100);
    },
    rings(ch, t) {
      const pal = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#f8fafc", "#a3e635"];
      S(1.3, (c, k, tt) => {
        pal.forEach((col, i) => {
          const a = i / 10 * TAU + tt * 3, r = k < .6 ? 80 : 80 + (k - .6) * 900;
          const x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r * .55;
          c.globalCompositeOperation = "lighter"; c.globalAlpha = k < .85 ? 1 : 1 - (k - .85) / .15; c.shadowColor = col; c.shadowBlur = 14; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.stroke();
        });
      });
      ring(t.x, t.y, "#22c55e", 10, 120, .5, 4);
    },
    wings(ch, t, s, v) {
      const col = v === "green" ? ["#4ade80", "#d1fae5"] : ["#f8fafc", "#cbd5e1", "#fca5a5"];
      S(.55, (c, k) => {
        c.globalCompositeOperation = "lighter"; c.globalAlpha = 1 - k; c.strokeStyle = col[0]; c.lineWidth = 6 * (1 - k) + 1; c.lineCap = "round";
        c.beginPath(); c.moveTo(-20, t.y - 200); c.quadraticCurveTo(t.x, t.y + 120, W + 20, t.y - 160 + k * 40); c.stroke();
      });
      for (let i = 0; i < 40; i++) P({ x: R(0, W), y: t.y + R(-100, 60), vx: R(-60, 60), vy: R(-30, 90), life: R(.8, 1.5), size: R(6, 12), color: pick(col), shape: "leaf", vr: R(-4, 4), add: false, update(p, dt) { p.vx += Math.sin(p.t * 6 + p.size) * 20; } });
    },
    phase(ch, t) {
      shake(calcEl(), "fx-phase", 900);
      for (let i = 0; i < 40; i++) P({ x: t.x + R(-80, 80), y: t.y + R(-40, 40), vx: R(-20, 20), vy: R(-120, -40), life: R(.7, 1.3), size: R(6, 14), color: ch.c[2], shape: "flame", alpha: .5 });
      ring(t.x, t.y, ch.c[2], 30, 90, .9, 2); ring(t.x, t.y, ch.c[2], 30, 130, .9, 2, .2);
    },
    drain(ch, t) {
      for (let i = 0; i < 80; i++) { const sx = Math.random() < .5 ? R(0, W) : (Math.random() < .5 ? 0 : W), sy = sx === 0 || sx === W ? R(0, H) : (Math.random() < .5 ? 0 : H); const d = .7 + R(0, .3); P({ x: sx, y: sy, vx: (t.x - sx) / d, vy: (t.y - sy) / d, drag: 1, life: d, size: R(1.5, 3.5), color: pick(["#22c55e", "#facc15", "#f8fafc", "#a855f7", "#38bdf8"]), shape: "spark" }); }
      setTimeout(() => { ring(t.x, t.y, "#22c55e", 4, 120, .5, 6); burst(t.x, t.y, 20, { color: ["#22c55e", "#fff"] }); }, 750);
    },
    cards(ch, t, s) {
      const suits = ["♠", "♥", "♦", "♣", "K", "A"];
      for (let i = 0; i < 6; i++) {
        const ox = R(-30, 30), oy = R(-30, 30), d = .35 + i * .05;
        P({ x: s.x, y: s.y, vx: (t.x + ox - s.x) / d, vy: (t.y + oy - s.y) / d, drag: 1, life: d, size: 11, shape: "card", text: pick(suits), vr: R(10, 20), add: false, alpha: 1, hold: .99 });
        setTimeout(() => { burst(t.x + ox, t.y + oy, 22, { color: ["#ec4899", "#f9a8d4", "#fff"], max: 380 }); ring(t.x + ox, t.y + oy, "#ec4899", 4, 60, .35, 4); SND.play("pop"); }, d * 1000);
      }
    },
    vines(ch, t) {
      const segs = [];
      const grow = (x, y, a, len, d) => { if (d > 5) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; segs.push({ x, y, x2, y2, d }); grow(x2, y2, a + R(-.5, .3), len * .85, d + 1); if (Math.random() < .55) grow(x2, y2, a + R(.4, .9) * (Math.random() < .5 ? 1 : -1), len * .6, d + 2); };
      for (let i = 0; i < 6; i++) { const sx = (i + .5) / 6 * W; grow(sx, H + 5, Math.atan2(t.y - H, t.x - sx) + R(-.3, .3), R(60, 100), 0); }
      S(1.8, (c, k) => {
        c.globalAlpha = k < .75 ? 1 : 1 - (k - .75) / .25; c.lineCap = "round";
        for (const sg of segs) { const q = Math.max(0, Math.min(1, k * 7 - sg.d)); if (!q) continue; const x2 = lerp(sg.x, sg.x2, q), y2 = lerp(sg.y, sg.y2, q); c.strokeStyle = "#5b3a1c"; c.lineWidth = 9 - sg.d * 1.3; c.beginPath(); c.moveTo(sg.x, sg.y); c.lineTo(x2, y2); c.stroke(); if (q === 1 && sg.d > 1) { c.fillStyle = "#4ade80"; c.beginPath(); c.ellipse(x2, y2, 7, 3.5, sg.d, 0, TAU); c.fill(); } }
      });
      for (let i = 0; i < 30; i++) P({ x: t.x + R(-60, 60), y: t.y + R(-60, 60), vx: R(-30, 30), vy: R(-60, -10), life: R(1, 1.8), size: R(2, 4), color: pick(["#a3e635", "#fef08a", "#4ade80"]), shape: "circle" });
    },
    moon(ch, t, s) {
      for (let i = 0; i < 3; i++) {
        const ox = R(-20, 20), oy = R(-20, 20), d = .32;
        setTimeout(() => {
          P({ x: s.x, y: s.y, vx: (t.x + ox - s.x) / d, vy: (t.y + oy - s.y) / d, drag: 1, life: d, size: 14, shape: "crescent", color: "#f1f5f9", vr: 22, add: false, hold: .99 });
          setTimeout(() => { burst(t.x + ox, t.y + oy, 16, { color: ["#e0f2fe", "#fff"], max: 300 }); SND.play("thunk"); }, d * 1000);
        }, i * 110);
      }
      S(1, (c, k) => { c.globalAlpha = .18 * Math.sin(k * Math.PI); c.fillStyle = "#020617"; c.fillRect(0, 0, W, H); c.globalAlpha = .6 * Math.sin(k * Math.PI); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(W * .85, H * .15, 40, 0, TAU); c.fill(); });
    },
    psychic(ch, t, s, v) {
      const col = v === "phoenix" ? "#f97316" : v === "green" ? "#4ade80" : ch.c[2];
      for (let i = 0; i < 6; i++) ring(t.x, t.y, col, 6, 200 + i * 10, 1, 3, i * .1);
      if (v === "phoenix") {
        S(1.1, (c, k) => {
          c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.sin(k * Math.PI); c.fillStyle = "#f97316"; c.shadowColor = "#fde047"; c.shadowBlur = 30;
          const sc = 1 + k * .8; c.translate(t.x, t.y - 20); c.scale(sc, sc);
          c.beginPath(); c.moveTo(0, 30); c.lineTo(-8, 6); c.quadraticCurveTo(-60, -10, -90, -50); c.quadraticCurveTo(-40, -30, -12, -10); c.lineTo(0, -34); c.lineTo(12, -10); c.quadraticCurveTo(40, -30, 90, -50); c.quadraticCurveTo(60, -10, 8, 6); c.closePath(); c.fill();
        });
        for (let i = 0; i < 40; i++) P({ x: t.x + R(-90, 90), y: t.y + R(-40, 30), vx: R(-40, 40), vy: R(-200, -60), life: R(.6, 1.1), size: R(8, 16), grow: -8, colors: ["#fffbe6", "#fde047", "#f97316", "#7f1d1d"], shape: "flame" });
      } else {
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P({ x: t.x + Math.cos(a) * 160, y: t.y + Math.sin(a) * 160, vx: -Math.cos(a) * 200, vy: -Math.sin(a) * 200, drag: 1, life: .8, size: 3, color: col, shape: "circle" }); }
      }
      shake(calcEl(), "fx-psy", 900);
    },
    radar(ch, t) {
      S(1.4, (c, k, tt) => {
        c.globalCompositeOperation = "lighter";
        for (let i = 0; i < 5; i++) { const r = ((k * 2 + i * .2) % 1) * 260; c.globalAlpha = (1 - r / 260) * .9; c.strokeStyle = "#ef4444"; c.lineWidth = 2; c.setLineDash([10, 6]); c.beginPath(); c.arc(t.x, t.y, r, 0, TAU); c.stroke(); }
        c.setLineDash([]); c.globalAlpha = .35 * (1 - k); c.fillStyle = "#ef4444"; c.beginPath(); c.moveTo(t.x, t.y); c.arc(t.x, t.y, 240, tt * 6, tt * 6 + .5); c.closePath(); c.fill();
      });
      setTimeout(() => { burst(t.x, t.y, 18, { color: ["#fca5a5", "#fff"], max: 300 }); shake(calcEl(), "fx-shake", 250); }, 500);
    },
    chi(ch, t, s, v) {
      const col = v === "red" ? "#ef4444" : "#facc15";
      for (let i = 0; i < 50; i++) { const a = R(0, TAU), r = R(80, 160); P({ x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r, life: .55, size: R(5, 10), color: col, shape: "flame", ang: a, rad: r, update(p, dt) { p.ang += 7 * dt; p.rad *= Math.pow(.04, dt); p.x = t.x + Math.cos(p.ang) * p.rad; p.y = t.y + Math.sin(p.ang) * p.rad; } }); }
      setTimeout(() => {
        flash(col, .3, .2); ring(t.x, t.y, col, 10, 200, .55, 8); ring(t.x, t.y, "#fff", 10, 120, .4, 3);
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P({ x: t.x, y: t.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, drag: .9, life: .4, size: 4, color: col, shape: "spark" }); }
        shake(document.getElementById("shell"), "fx-shake", 300);
      }, 520);
    },
    helix(ch, t) {
      S(1.4, (c, k, tt) => {
        c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.sin(k * Math.PI);
        const x0 = lerp(-200, W + 200, k) - 300;
        for (let i = 0; i < 40; i++) { const x = x0 + i * 16, ph = i * .45 + tt * 6, y1 = t.y + Math.sin(ph) * 40, y2 = t.y - Math.sin(ph) * 40;
          c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2); c.stroke();
          c.fillStyle = "#ef4444"; c.beginPath(); c.arc(x, y1, 4.5, 0, TAU); c.fill(); c.fillStyle = "#f1f5f9"; c.beginPath(); c.arc(x, y2, 4.5, 0, TAU); c.fill(); }
      });
      burst(t.x, t.y, 20, { color: ["#ef4444", "#fff"], max: 260 });
    },
    stretch(ch, t) { shake(calcEl(), "fx-stretch", 900); for (let i = 0; i < 4; i++) ring(t.x, t.y, "#38bdf8", 10, 160, .7, 4, i * .12); burst(t.x, t.y, 20, { color: ["#38bdf8", "#fff"], max: 260 }); },
    invisible(ch, t) {
      shake(calcEl(), "fx-invis", 1200);
      S(1.3, (c, k) => {
        const r = 30 + ease(Math.min(1, k * 2.5)) * 140; c.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3;
        const g = c.createRadialGradient(t.x, t.y, r * .6, t.x, t.y, r); g.addColorStop(0, "rgba(165,243,252,0)"); g.addColorStop(.85, "rgba(165,243,252,.22)"); g.addColorStop(1, "rgba(224,242,254,.9)");
        c.fillStyle = g; c.beginPath(); c.arc(t.x, t.y, r, 0, TAU); c.fill();
        c.strokeStyle = "rgba(224,242,254,.45)"; c.lineWidth = 1;
        for (let a = 0; a < TAU; a += TAU / 12) { c.beginPath(); c.ellipse(t.x, t.y, r, r * Math.abs(Math.cos(a)), 0, 0, TAU); c.stroke(); }
      });
    },
    swarm(ch, t, s, v) {
      const squirrel = v === "squirrel";
      for (let i = 0; i < (squirrel ? 26 : 70); i++) {
        const a = R(0, TAU), r = R(160, 360);
        P({ x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r, life: R(1.1, 1.6), size: squirrel ? R(18, 26) : R(2.5, 4), color: squirrel ? "#92400e" : pick(["#15803d", "#facc15", "#3f6212"]), shape: squirrel ? "text" : "circle", text: "🐿️", font: "sans-serif", add: !squirrel, hold: .7,
          update(p, dt) { const dx = t.x - p.x, dy = t.y - p.y; p.vx += dx * 3 * dt + R(-600, 600) * dt; p.vy += dy * 3 * dt + R(-600, 600) * dt; p.vx *= .97; p.vy *= .97; } });
      }
      if (!squirrel) S(1.2, (c, k) => { c.globalAlpha = .2 * Math.sin(k * Math.PI); c.fillStyle = "#14532d"; c.fillRect(0, 0, W, H); });
    },
    wave(ch, t) {
      S(1.4, (c, k, tt) => {
        const h = Math.sin(k * Math.PI) * H * .45;
        c.globalAlpha = .55; c.fillStyle = "#0ea5e9"; c.beginPath(); c.moveTo(0, H);
        for (let x = 0; x <= W; x += 20) c.lineTo(x, H - h + Math.sin(x * .02 + tt * 8) * 18);
        c.lineTo(W, H); c.fill();
        c.globalAlpha = .8; c.strokeStyle = "#e0f2fe"; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= W; x += 20) c.lineTo(x, H - h + Math.sin(x * .02 + tt * 8) * 18); c.stroke();
      });
      for (let i = 0; i < 60; i++) P({ x: t.x + R(-40, 40), y: t.y, vx: R(-300, 300), vy: R(-600, -200), ay: 1400, life: R(.6, 1.1), size: R(3, 6), color: pick(["#38bdf8", "#e0f2fe", "#0ea5e9"]), shape: "circle", add: false });
    },
    fourthwall(ch, t) {
      shake(calcEl(), "fx-tilt", 1400);
      for (let i = 0; i < 60; i++) P({ x: R(0, W), y: -10, vx: R(-60, 60), vy: R(80, 260), ay: 300, life: R(1.2, 2), size: R(5, 9), color: pick(["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#ec4899", "#fff"]), shape: "square", vr: R(-10, 10), add: false });
      FX.slash(ch, t, t, "white");
    },
    embiggen(ch, t) {
      const por = document.querySelector(".portrait"); shake(por, "fx-embiggen", 700);
      S(.6, (c, k) => { c.globalAlpha = 1 - k; c.font = `${60 + k * 120}px Bangers, Impact`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#facc15"; c.strokeStyle = "#0b0b12"; c.lineWidth = 6; c.strokeText("👊", t.x, t.y); c.fillText("👊", t.x, t.y); });
      setTimeout(() => FX.smash(ch, t, t, "gold"), 250);
    },
    sonic(ch, t, s) {
      shake(document.getElementById("shell"), "fx-shake-big", 900); flash("#e0e7ff", .45, .4);
      for (let i = 0; i < 7; i++) ring(s.x, s.y, i % 2 ? "#93c5fd" : "#e0e7ff", 10, Math.max(W, H), 1.1, 10 - i, i * .08);
      burst(t.x, t.y, 40, { color: ["#e0e7ff", "#93c5fd"], max: 700 });
    },
    time(ch, t, s, v) {
      const col = v === "green" ? "#22c55e" : "#38bdf8";
      S(1.4, (c, k, tt) => {
        const g = Math.sin(k * Math.PI); c.globalCompositeOperation = "lighter"; c.globalAlpha = g; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 12;
        for (const r of [60, 90]) { c.lineWidth = 2; c.beginPath(); c.arc(t.x, t.y, r, 0, TAU); c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(t.x + Math.cos(a) * (r - 6), t.y + Math.sin(a) * (r - 6)); c.lineTo(t.x + Math.cos(a) * (r + 6), t.y + Math.sin(a) * (r + 6)); c.stroke(); } }
        c.lineWidth = 4; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x + Math.cos(-tt * 9) * 70, t.y + Math.sin(-tt * 9) * 70); c.stroke();
        c.lineWidth = 3; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(t.x + Math.cos(-tt * 2) * 46, t.y + Math.sin(-tt * 2) * 46); c.stroke();
        c.font = "16px Bangers, Impact"; c.fillStyle = col; c.textAlign = "center"; ["XII", "III", "VI", "IX"].forEach((n, i) => { const a = -Math.PI / 2 + i * Math.PI / 2 - tt * 1.5; c.fillText(n, t.x + Math.cos(a) * 118, t.y + Math.sin(a) * 118 + 6); });
      });
      for (let i = 0; i < 30; i++) P({ x: t.x, y: t.y, life: 1.2, size: 2.5, color: col, shape: "circle", ang: R(0, TAU), rad: R(100, 150), update(p, dt) { p.ang -= 4 * dt; p.x = t.x + Math.cos(p.ang) * p.rad; p.y = t.y + Math.sin(p.ang) * p.rad; } });
    },
    bombs(ch, t, s) {
      for (let i = 0; i < 3; i++) {
        const sx = s.x + R(-30, 30), sy = s.y, tx = t.x + R(-40, 40), ty = t.y + R(-25, 25), d = .55 + i * .08;
        S(d, (c, k) => {
          const x = lerp(sx, tx, k), y = lerp(sy, ty, k) - Math.sin(k * Math.PI) * 160;
          c.translate(x, y); c.rotate(k * 9);
          c.fillStyle = "#f97316"; c.strokeStyle = "#0b0b12"; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); c.stroke();
          c.fillStyle = "#0b0b12"; c.beginPath(); c.moveTo(-6, -3); c.lineTo(-2, -7); c.lineTo(-1, -2); c.fill(); c.beginPath(); c.moveTo(6, -3); c.lineTo(2, -7); c.lineTo(1, -2); c.fill();
          c.beginPath(); c.moveTo(-7, 4); c.lineTo(-3, 7); c.lineTo(0, 4); c.lineTo(3, 7); c.lineTo(7, 4); c.stroke();
          c.fillStyle = "#16a34a"; c.fillRect(-2, -17, 4, 6);
        }, i * .14);
        setTimeout(() => {
          flash("#fdba74", .2, .15); ring(tx, ty, "#f97316", 6, 130, .45, 7); ring(tx, ty, "#4ade80", 6, 90, .4, 3);
          burst(tx, ty, 34, { color: ["#fde047", "#f97316", "#ef4444", "#fff"], max: 520 });
          for (let j = 0; j < 12; j++) P({ x: tx, y: ty, vx: R(-120, 120), vy: R(-160, 20), drag: .93, life: R(.8, 1.3), size: R(12, 22), grow: 30, color: pick(["rgba(68,64,60,.8)", "rgba(87,83,78,.75)", "rgba(22,101,52,.55)"]), shape: "smoke", add: false });
          shake(document.getElementById("shell"), "fx-shake", 300); SND.play("boom");
        }, (d + i * .14) * 1000);
      }
    },
    tentacles(ch, t) {
      const roots = [[-30, H + 30], [W + 30, H + 30], [-30, H * .45], [W + 30, H * .45]];
      const arms = roots.map(([x, y]) => ({ x, y, ph: R(0, TAU), ex: t.x + R(-70, 70), ey: t.y + R(-50, 50) }));
      S(1.6, (c, k, tt) => {
        const reach = k < .3 ? ease(k / .3) : k < .7 ? 1 : 1 - ease((k - .7) / .3);
        for (const a of arms) {
          const ex = lerp(a.x, a.ex, reach), ey = lerp(a.y, a.ey, reach), mx = (a.x + ex) / 2 + Math.sin(tt * 4 + a.ph) * 70, my = (a.y + ey) / 2 - 80 + Math.cos(tt * 3 + a.ph) * 40;
          const n = 22; let px = a.x, py = a.y;
          for (let i = 0; i <= n; i++) {
            const q = i / n, u = 1 - q, x = u * u * a.x + 2 * u * q * mx + q * q * ex, y = u * u * a.y + 2 * u * q * my + q * q * ey, r = 13 - q * 6;
            c.fillStyle = "#0b0b12"; c.beginPath(); c.arc(x, y, r + 2.5, 0, TAU); c.fill();
            c.fillStyle = i % 2 ? "#9ca3af" : "#6b7280"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
            if (i === n) { const ang = Math.atan2(y - py, x - px); c.translate(x, y); c.rotate(ang); c.strokeStyle = "#e5e7eb"; c.lineWidth = 4; c.lineCap = "round"; const open = .5 + Math.sin(tt * 10) * .3; for (const s2 of [-1, 0, 1]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(s2 * open) * 20, Math.sin(s2 * open) * 20); c.stroke(); } c.setTransform(DPR, 0, 0, DPR, 0, 0); }
            px = x; py = y;
          }
        }
      });
      setTimeout(() => { burst(t.x, t.y, 24, { color: ["#facc15", "#fff"], max: 380 }); shake(calcEl(), "fx-shake", 300); SND.play("clang"); }, 500);
    },
    illusion(ch, t, s, v) {
      shake(calcEl(), "fx-illusion", 1100);
      const pal = v === "blue" ? ["rgba(37,99,235,.55)", "rgba(220,38,38,.45)", "rgba(250,204,21,.45)"] : ["rgba(74,222,128,.55)", "rgba(167,243,208,.5)", "rgba(107,33,168,.5)"];
      for (let i = 0; i < 40; i++) P({ x: t.x + R(-60, 60), y: t.y + R(-30, 30), vx: R(-160, 160), vy: R(-140, 60), drag: .95, life: R(.9, 1.5), size: R(16, 30), grow: 40, color: pick(pal), shape: "smoke", add: false });
      S(1.2, (c, k, tt) => {
        c.globalAlpha = Math.sin(k * Math.PI) * .7; c.strokeStyle = v === "blue" ? "#facc15" : "#a7f3d0"; c.lineWidth = 3;
        for (const ox of [-60, 60]) { c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 3 + tt * 5, r = i * .7; c.lineTo(t.x + ox + Math.cos(a) * r, t.y + Math.sin(a) * r); } c.stroke(); }
      });
    },
    sand(ch, t) {
      for (let i = 0; i < (REDUCE ? 40 : 160); i++) {
        const y0 = t.y + R(-10, 120);
        P({ x: t.x, y: y0, life: R(1, 1.6), size: R(1.5, 3.5), color: pick(["#d6b27a", "#c9a46c", "#a07a45", "#f3dfb5"]), shape: "circle", add: false, ang: R(0, TAU), h: R(0, 40), w: R(6, 10), baseY: y0,
          update(p, dt) { p.ang += p.w * dt; p.h += 120 * dt; const rad = 10 + p.h * .9; p.x = t.x + Math.cos(p.ang) * rad; p.y = p.baseY - p.h * 1.6 + Math.sin(p.ang) * rad * .25; } });
      }
      for (let i = 0; i < 20; i++) P({ x: t.x, y: t.y, vx: R(-300, 300), vy: R(-200, 0), ay: 600, life: R(.6, 1), size: R(2, 4), color: "#c9a46c", shape: "square", add: false });
      S(1.4, (c, k) => { c.globalAlpha = .15 * Math.sin(k * Math.PI); c.fillStyle = "#c9a46c"; c.fillRect(0, 0, W, H); });
    },
    necro(ch, t, s, v) {
      const glowc = v === "gold" ? "#fde047" : "#22c55e";
      for (let i = 0; i < 14; i++) setTimeout(() => {
        const sx = t.x + R(-260, 260), sy = -30, d = .35, ang = Math.atan2(t.y - sy, t.x - sx);
        P({ x: sx, y: sy, vx: (t.x + R(-40, 40) - sx) / d, vy: (t.y + R(-20, 20) - sy) / d, drag: 1, life: d, size: 10, color: "#0a0a0a", edge: glowc, shape: "blade", rot: ang + Math.PI / 2 + Math.PI, add: false, hold: .99 });
        setTimeout(() => burst(t.x, t.y, 6, { color: [glowc, "#000"], max: 260, lmax: .5 }), d * 1000);
      }, i * 50);
      S(1.2, (c, k) => { c.globalAlpha = .3 * Math.sin(k * Math.PI); c.fillStyle = "#020617"; c.fillRect(0, 0, W, H); });
    }
  };

  /* ── snap dust: rasterize the display text and blow it away ── */
  function dust(el) {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const cs = getComputedStyle(el), off = document.createElement("canvas"), w = Math.ceil(r.width), h = Math.ceil(r.height);
    off.width = w; off.height = h; const o = off.getContext("2d");
    o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; o.textBaseline = "middle"; o.textAlign = cs.textAlign === "right" || cs.textAlign === "end" ? "right" : "left"; o.fillStyle = cs.color;
    o.fillText(el.textContent, o.textAlign === "right" ? w - parseFloat(cs.paddingRight || 0) : parseFloat(cs.paddingLeft || 0), h / 2);
    const data = o.getImageData(0, 0, w, h).data, step = REDUCE ? 6 : 3;
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      if (data[(y * w + x) * 4 + 3] > 120) { const delay = (x / w) * .5; P({ x: r.left + x, y: r.top + y, vx: 0, vy: 0, life: 1.4 + delay, size: step * .7, color: Math.random() < .3 ? "#a8a29e" : cs.color, shape: "square", add: false, hold: .5, dl: delay, update(p, dt) { if (p.t > p.dl) { p.vx += R(80, 240) * dt * 3; p.vy += R(-160, 40) * dt * 3; } } }); }
    }
  }

  /* ── stone trail: from a key to a gem ── */
  function trail(from, to, col) {
    const d = .55;
    S(d, (c, k) => {
      const q = ease(k), x = lerp(from.x, to.x, q), y = lerp(from.y, to.y, q) - Math.sin(k * Math.PI) * 80;
      c.globalCompositeOperation = "lighter"; c.shadowColor = col; c.shadowBlur = 18; c.fillStyle = col; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill();
      P({ x, y, vx: R(-30, 30), vy: R(-30, 30), life: .4, size: 3, color: col, shape: "circle" });
    });
    setTimeout(() => burst(to.x, to.y, 16, { color: [col, "#fff"], max: 180 }), d * 1000);
  }

  /* ── audio ── */
  const SND = (() => {
    let ac = null, master = null, on = true;
    try { on = localStorage.getItem("herocalc.sound") !== "off"; } catch (e) {}
    function ctxA() {
      if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); master = ac.createGain(); master.gain.value = .32; master.connect(ac.destination); }
      if (ac.state === "suspended") ac.resume(); return ac;
    }
    function tone(type, f1, f2, dur, vol = .3, delay = 0) {
      const a = ctxA(); if (!a) return; const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .05);
    }
    let nbuf = null;
    function noise(dur, vol, type, f1, f2, delay = 0) {
      const a = ctxA(); if (!a) return;
      if (!nbuf) { nbuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t0 = a.currentTime + delay, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = nbuf; f.type = type; f.frequency.setValueAtTime(f1, t0); f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + dur); f.Q.value = 1.2;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(master); src.start(t0, Math.random()); src.stop(t0 + dur + .05);
    }
    const LIB = {
      zap() { noise(.25, .35, "highpass", 3000, 7000); tone("sawtooth", 900, 110, .25, .12); },
      beam() { tone("sine", 220, 1500, .4, .22); tone("square", 110, 700, .4, .04); },
      boom() { tone("sine", 130, 30, .7, .55); noise(.5, .45, "lowpass", 900, 80); },
      thwip() { noise(.14, .35, "bandpass", 2200, 5200); tone("triangle", 1300, 2600, .08, .08); },
      slash() { noise(.18, .4, "highpass", 2500, 9000); tone("sawtooth", 2000, 600, .12, .04); },
      magic() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone("sine", f, f * 1.01, .5, .1, i * .05)); },
      fire() { noise(.8, .35, "lowpass", 500, 1800); tone("sawtooth", 70, 50, .6, .05); },
      dark() { tone("sawtooth", 82, 41, .8, .12); noise(.7, .25, "lowpass", 400, 120); },
      clang() { [880, 1320, 1975].forEach(f => tone("triangle", f, f * .97, .7, .1)); },
      thunk() { tone("square", 300, 80, .08, .1); },
      pop() { noise(.1, .3, "bandpass", 1500, 400); },
      gun() { for (let i = 0; i < 6; i++) noise(.06, .4, "lowpass", 2400, 400, i * .07); },
      pew() { for (let i = 0; i < 5; i++) tone("square", 1600, 220, .12, .07, i * .09); },
      chime() { [1318, 1568, 2093, 2637].forEach((f, i) => tone("sine", f, f, .7, .08, i * .05)); },
      poof() { noise(.35, .4, "lowpass", 1400, 150); },
      hum() { tone("sine", 110, 220, .7, .18); tone("sine", 165, 330, .7, .1); },
      whoosh() { noise(.45, .3, "bandpass", 300, 2600); },
      boing() { tone("sine", 180, 640, .14, .25); tone("sine", 640, 150, .32, .2, .13); },
      shrink() { tone("sine", 1700, 180, .4, .14); },
      glitch() { for (let i = 0; i < 6; i++) tone("square", 200 + Math.random() * 1600, 100 + Math.random() * 800, .05, .06, i * .05); },
      snap() { noise(.05, .7, "highpass", 2000, 4000); noise(1.4, .2, "bandpass", 800, 3000, .1); },
      fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone("square", f, f, .22, .06, i * .11)); tone("square", 1046, 1046, .5, .06, .44); },
      doom() { [196, 185, 165, 131].forEach((f, i) => tone("sawtooth", f, f * .98, .4, .07, i * .18)); },
      stone() { tone("sine", 880, 1760, .25, .1); tone("sine", 1320, 2640, .25, .06, .05); },
      click() { tone("square", 640, 520, .03, .04); },
      sonic() { tone("sine", 60, 30, 1.2, .6); noise(1, .5, "lowpass", 3000, 60); }
    };
    return {
      play(n) { if (!on || !LIB[n]) return; try { LIB[n](); } catch (e) {} },
      get on() { return on; },
      toggle() { on = !on; try { localStorage.setItem("herocalc.sound", on ? "on" : "off"); } catch (e) {} if (on) ctxA(); return on; }
    };
  })();

  const SOUND_OF = { lightning: "zap", zap: "zap", beam: "beam", web: "thwip", shield: "whoosh", smash: "boom", portal: "magic", hex: "magic", fire: "fire", ice: "chime", slash: "slash", shrink: "shrink", bamf: "poof", symbiote: "dark", cosmic: "beam", stones: "hum", magnet: "hum", arrows: "whoosh", gunfire: "gun", blaster: "pew", glitch: "glitch", cube: "hum", rings: "hum", wings: "whoosh", phase: "magic", drain: "dark", cards: "whoosh", vines: "whoosh", moon: "whoosh", psychic: "magic", radar: "zap", chi: "whoosh", helix: "hum", stretch: "boing", invisible: "magic", swarm: "dark", wave: "whoosh", fourthwall: "boing", embiggen: "boing", sonic: "sonic", time: "magic", necro: "dark" };

  window.HC_FX = {
    run(name, ch, target, source, variant) { const f = FX[name] || FX.cosmic; try { f(ch, target, source || target, variant); } catch (e) { console.warn(e); } SND.play(SOUND_OF[name] || "whoosh"); },
    names: Object.keys(FX), dust, trail, burst, ring, flash, shake, SND, REDUCE
  };
})();
