/* Hero turntable: 120 Unreal Engine frames of one humanoid, turning slowly; drag to turn it yourself. */
(() => {
  const op = document.querySelector('.hl');
  if (!op) return;
  const cv = op.querySelector('.hl-cv'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 120, portrait = () => op.clientHeight > op.clientWidth * 1.05;
  let set = '', imgs = [], loaded = 0, frame = 0, pos = 0, drag = null, vel = 0, on = true, raf = 0, last = 0;
  const ctx = cv.getContext('2d');
  function load() {
    const want = portrait() ? 'm' : 'd';
    if (want === set) return; set = want; loaded = 0;
    imgs = Array.from({ length: N }, () => null);
    // the first frame, then every 8th, then the rest, so turning works early
    const order = [...Array(N).keys()].sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0) || a - b);
    let i = 0;
    const next = () => {
      if (i >= N || set !== want) return;
      const k = order[i++], im = new Image(); im.decoding = 'async';
      im.onload = () => { if (set !== want) return; imgs[k] = im; loaded++; if (loaded === 1) { op.classList.add('ready'); size(); draw(); } next(); };
      im.onerror = next; im.src = `fps/g1/${want}/${String(k).padStart(4, '0')}.webp`;
    };
    for (let p = 0; p < 4; p++) next();
  }
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(op.clientWidth * d); cv.height = Math.round(op.clientHeight * d); draw();
  }
  function pick(f) { // nearest loaded frame
    for (let o = 0; o < N; o++) { const a = imgs[(f + o) % N] || imgs[(f - o + N) % N]; if (a) return a; }
    return null;
  }
  function draw() {
    const im = pick(frame); if (!im) return;
    const W = cv.width, H = cv.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (W - w) / 2, set === 'm' ? 0 : (H - h) / 2, w, h); // phone frames keep the head in view
  }
  function tick(t) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (!on || document.hidden) return;
    if (!drag) { vel += ((still ? 0 : 7) - vel) * Math.min(1, dt * 1.5); pos += vel * dt; }
    const f = ((Math.round(pos) % N) + N) % N;
    if (f !== frame) { frame = f; draw(); }
  }
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, p: pos, t: performance.now() }; op.classList.add('grab'); op.classList.add('used'); });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const np = drag.p - (e.clientX - drag.x) * (N / Math.max(600, op.clientWidth)) * 1.2, now = performance.now();
    vel = ((np - pos) / Math.max(1, now - drag.t)) * 1000; drag.t = now; pos = np;
  });
  const up = () => { if (!drag) return; drag = null; op.classList.remove('grab'); vel = Math.max(-40, Math.min(40, vel)); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  new IntersectionObserver((e) => { on = e[0].isIntersecting; }, { threshold: 0.01 }).observe(op);
  addEventListener('resize', () => { load(); size(); });
  load(); size(); raf = requestAnimationFrame(tick);
  window.__hl = { state: () => ({ set, loaded, frame }), go: (f) => { pos = f; } };
})();
/* the first-person talk: opens on arrival, and again from "로봇과 대화하기" */
(() => {
  const go = document.querySelector('.ta-go'), tk = document.querySelector('.ta');
  if (!go || !tk) return;
  document.documentElement.classList.add('ta-ok');
  let busy = false;
  go.addEventListener('click', async () => {
    if (busy) return; busy = true;
    tk.querySelector('.ta-load').hidden = false; tk.querySelector('.ta-load').textContent = '로봇을 깨우는 중';
    tk.querySelector('.ta-say').hidden = true; tk.querySelector('.ta-opts').hidden = true; tk.querySelector('.ta-card').hidden = true;
    tk.hidden = false; document.documentElement.classList.add('ta-lock');
    try { (await import('./talkv.js')).start(tk); } catch (e) { console.error(e); tk.hidden = true; document.documentElement.classList.remove('ta-lock'); busy = false; }
  });
  tk.addEventListener('ta-close', (e) => {
    tk.hidden = true; document.documentElement.classList.remove('ta-lock'); busy = false;
    const to = e.detail && e.detail.to && document.querySelector(e.detail.to);
    if (to) { to.scrollIntoView({ behavior: 'smooth', block: 'start' }); history.replaceState(null, '', e.detail.to); } else go.focus({ preventScroll: true });
  });
  // the talk opens on arrival; a visitor who came for a section (a link with #contact, say) goes straight there instead
  if (!location.hash || location.hash === '#top') go.click();
})();
