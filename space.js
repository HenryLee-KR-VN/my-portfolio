/* The ontology, drawn only with dots: what he does now on the inner ring, what it rests on around it, the goals outside.
   Choosing a node keeps its own links and writes the relation on each of them. The labels are the page's real buttons. */
window.Space = (root, opt) => {
  const canvas = document.createElement('canvas'), g2 = canvas.getContext('2d'); if (!g2) return null;
  canvas.setAttribute('aria-hidden', 'true');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2, BG = '#101213', INK = '#f2f4f4', HOT = '#ff5a2a';
  const RING = { now: 3.3, past: 5.7, goal: 8.1 }, START = { now: .35, past: 2.05, goal: 3.6 };
  const btn = [...root.querySelectorAll('.nd')], groups = { now: [], past: [], goal: [] };
  const P = btn.map((b) => { const g = ['now', 'past', 'goal'].find((k) => b.classList.contains(k)), p = { b, id: b.dataset.id, g, r: g ? .52 : .95, lit: 1, pos: [0, 0, 0] }; if (g) groups[g].push(p); return p; });
  for (const g in groups) groups[g].forEach((p, k, L) => { const t = START[g] + k / L.length * TAU; p.pos = [RING[g] * Math.cos(t), 0, RING[g] * Math.sin(t)]; });
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  const links = [...root.querySelectorAll('.lw line')].map((l) => ({ a: byId[l.dataset.a], b: byId[l.dataset.b], word: l.dataset.r || '', lit: .4 }));
  // evenly spread points on a ball; the goals are drawn sparser because they have not happened yet
  const ball = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), t = i * 2.399963; return [q * Math.cos(t), y, q * Math.sin(t)]; });
  const BALL = { me: ball(300), now: ball(150), past: ball(150), goal: ball(64) };

  let sel = null, hover = null, clock = 0, last = 0, yaw = .5, pitch = .66, zoom = 1, cam = null, held = null, vy = 0, moved = false, w = 0, h = 0;
  function draw() {
    w = root.clientWidth; h = root.clientHeight; if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    g2.setTransform(d, 0, 0, d, 0, 0); g2.fillStyle = BG; g2.fillRect(0, 0, w, h);
    const asp = w / h, wide = asp > 1.25, small = w < 700, focus = sel && sel.g ? sel : null;
    const goal = [focus ? focus.pos[0] * .3 : 0, focus ? focus.pos[2] * .3 : 0, (wide ? 24.5 : asp < .8 ? 35 : 27) * zoom * (focus ? .9 : 1)];
    cam = !cam || opt.still ? goal : cam.map((v, i) => v + (goal[i] - v) * .06);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), F = h * 1.42, ox = w * (wide ? .57 : .5), oy = h * (wide ? .47 : .36);
    const at = (x, y, z) => { x -= cam[0]; z -= cam[1]; const X = x * cy - z * sy, Z = x * sy + z * cy, dep = cam[2] - (Z * cp + y * sp), s = F / dep; return [ox + X * s, oy - (y * cp - Z * sp) * s, s, dep]; };
    const dot = (x, y, r) => g2.fillRect(x - r, y - r, r * 2, r * 2);

    // rings
    for (const g in RING) { const n = Math.round(RING[g] * 26); g2.fillStyle = '#7d8588'; for (let i = 0; i < n; i++) { const t = i / n * TAU, q = at(RING[g] * Math.cos(t), 0, RING[g] * Math.sin(t)); g2.globalAlpha = clamp(1.5 - q[3] / cam[2], .18, .62); dot(q[0], q[1], .8); } }

    // links: rows of dots, a little arched so that two never hide each other
    const words = [];
    for (const l of links) {
      const hot = sel && (l.a === sel || l.b === sel), to = hot ? 1 : sel && sel.g ? .1 : .34; l.lit = opt.still ? to : l.lit + (to - l.lit) * .1;
      const a = l.a.pos, b = l.b.pos, len = Math.hypot(a[0] - b[0], a[2] - b[2]), lift = len * .16, ra = l.a.r * 1.25 / len, rb = l.b.r * 1.25 / len, n = Math.round(len * 5.5);
      const on = (t) => at(a[0] + (b[0] - a[0]) * t, 4 * lift * t * (1 - t), a[2] + (b[2] - a[2]) * t);
      g2.fillStyle = hot ? HOT : '#c3cacc';
      for (let i = 0; i <= n; i++) { const t = ra + (1 - ra - rb) * i / n, q = on(t); g2.globalAlpha = l.lit * clamp(1.75 - q[3] / cam[2], .4, 1); dot(q[0], q[1], hot ? 1.5 : 1.05); }
      if (hot) { const t = ra + (1 - ra - rb) * ((clock * .22) % 1), q = on(l.a === sel ? t : 1 - t); g2.globalAlpha = 1; g2.fillStyle = INK; dot(q[0], q[1], 2.4); words.push([l.word, on(.52)]); }
    }

    // nodes, far to near; each first clears its own disc so nothing shows through it
    const near = new Set(sel ? links.flatMap((l) => l.a === sel || l.b === sel ? [l.a, l.b] : []) : []);
    const seen = P.map((p) => ({ p, q: at(...p.pos) })).sort((a, b) => b.q[3] - a.q[3]);
    for (const { p, q } of seen) {
      const on = p === sel, to = !sel || !sel.g || on || near.has(p) ? 1 : .28; p.lit = opt.still ? to : p.lit + (to - p.lit) * .1;
      const R = p.r * q[2] * (on || p === hover ? 1.12 : 1), spin = clock * .25, cs = Math.cos(spin), sn = Math.sin(spin); p.sx = q[0]; p.sy = q[1]; p.sr = R;
      g2.globalAlpha = 1; g2.fillStyle = BG; g2.beginPath(); g2.arc(q[0], q[1], R * 1.08, 0, TAU); g2.fill();
      g2.fillStyle = on ? HOT : p.g === 'past' ? '#98a0a3' : INK;
      for (const [x, y, z] of BALL[p.g || 'me']) { const X = x * cs - z * sn, Z = x * sn + z * cs, zz = Z * cp + y * sp; if (zz < 0) continue; g2.globalAlpha = p.lit * (.3 + .7 * zz); dot(q[0] + X * R, q[1] - (y * cp - Z * sp) * R, (small ? .85 : 1.1) * (.7 + .6 * zz)); }
    }

    // names under their nodes, then the relation words wherever there is room
    const say = root.querySelector('.onto-say'), taken = [[say.offsetLeft - 8, say.offsetTop, say.offsetLeft + say.offsetWidth + 8, h]], hits = (b) => taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
    seen.reverse().sort((a, b) => (b.p === sel) - (a.p === sel) || (b.p === hover) - (a.p === hover) || near.has(b.p) - near.has(a.p));
    for (const { p, q } of seen) {
      const lw = p.b.offsetWidth, x = clamp(q[0], lw / 2 + 10, w - lw / 2 - 10), y = q[1] + p.sr, box = [x - lw / 2, y, x + lw / 2, y + 30], off = hits(box) || q[0] < -p.sr * .3 || q[0] > w + p.sr * .3 || y > h - 30; if (!off) taken.push(box);
      p.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; p.b.style.setProperty('--rad', Math.max(22, p.sr).toFixed(0) + 'px'); p.b.style.opacity = off ? 0 : clamp(p.lit, .4, 1).toFixed(2);
    }
    for (const { p, q } of seen) taken.push([q[0] - p.sr, q[1] - p.sr, q[0] + p.sr, q[1] + p.sr]);
    g2.font = `500 ${small ? 13 : 15}px "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    for (const [t, q] of words) { const m = g2.measureText(t).width / 2 + 7, box = [q[0] - m, q[1] - 12, q[0] + m, q[1] + 12]; if (!t || hits(box) || box[0] < 4 || box[2] > w - 4) continue; taken.push(box); g2.globalAlpha = 1; g2.fillStyle = BG; g2.fillRect(box[0], box[1], m * 2, 24); g2.fillStyle = '#ffb199'; g2.fillText(t, q[0], q[1] + 1); }
    g2.globalAlpha = 1;
  }
  function tick(now) { const dt = clamp((now - (last || now)) / 1000, 0, .05); last = now; clock += dt; if (!held) { if (!hover) yaw += dt * .022; yaw += vy; vy *= .93; } draw(); }
  const pickAt = (e) => { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; return P.filter((p) => Math.hypot(p.sx - x, p.sy - y) < Math.max(22, p.sr * 1.15)).sort((a, c) => c.sr - a.sr)[0] || null; };
  canvas.addEventListener('pointerdown', (e) => { held = [e.clientX, e.clientY, yaw, pitch]; moved = false; vy = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!held) { hover = e.pointerType === 'mouse' ? pickAt(e) : null; canvas.style.cursor = hover ? 'pointer' : 'grab'; return; } const dx = e.clientX - held[0], dy = e.clientY - held[1]; if (Math.hypot(dx, dy) > 5) moved = true; const was = yaw; yaw = held[2] - dx * .005; vy = (yaw - was) * .3; if (e.pointerType === 'mouse') pitch = clamp(held[3] + dy * .004, .25, 1.4); if (opt.still) draw(); });
  canvas.addEventListener('pointerup', (e) => { if (held && !moved) { const p = pickAt(e); if (p) opt.pick(p.b); } held = null; });
  canvas.addEventListener('pointercancel', () => { held = null; }); canvas.addEventListener('pointerleave', () => { hover = null; });
  btn.forEach((b, i) => { b.addEventListener('pointerenter', () => { hover = P[i]; }); b.addEventListener('pointerleave', () => { hover = null; }); });
  root.prepend(canvas); root.classList.add('live');
  return { draw, tick, go(b) { sel = P[btn.indexOf(b)]; if (opt.still) draw(); }, zoom(k) { zoom = clamp(zoom * k, .55, 1.4); if (opt.still) draw(); } };
};
