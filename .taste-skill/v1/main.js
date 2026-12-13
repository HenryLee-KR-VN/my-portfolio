(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => innerWidth < 768;
const dpr = () => Math.min(devicePixelRatio || 1, 2);
if (still) document.documentElement.classList.add('still');
const fit = (c) => { const r = c.getBoundingClientRect(), d = dpr(), w = Math.round(r.width * d), h = Math.round(r.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [r.width, r.height, d]; };
const held = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const near = (el, m = 200) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < innerHeight + m; };

/* ---------- film: the scroll drives real frames on a canvas ---------- */
const film = $('#film'), fc = $('.film-canvas'), fx = fc.getContext('2d'), beats = $$('.beat');
const SHOTS = (window.FILM || []).map((s) => ({ ...s, imgs: [] }));
const EDGE = .09; // half width of the dissolve between two shots, in shots
const LEAD = .2; // cuts fall between whole screens, so a page-down never rests inside a dissolve
let fp = 0, beatNow = 0, lastKey = '', resting = false;
const t0 = performance.now();
function loadFilm() {
  if (still || !SHOTS.length) return;
  const step = phone() ? 2 : 1, want = [];
  SHOTS.forEach((s, si) => { for (let i = 0; i < s.n; i += step) want.push([si, i]); });
  // a coarse pass first (every 8th frame of every shot), then the gaps
  want.sort((a, b) => (a[1] % 8 ? 1 : 0) - (b[1] % 8 ? 1 : 0) || a[0] - b[0] || a[1] - b[1]);
  let k = 0;
  const next = () => {
    if (k >= want.length) return;
    const [si, i] = want[k++], im = new Image(); im.decoding = 'async';
    im.onload = () => im.decode().catch(() => {}).then(() => { SHOTS[si].imgs[i] = im; lastKey = ''; next(); });
    im.onerror = next;
    im.src = `film/${SHOTS[si].id}/${String(i).padStart(3, '0')}.webp`;
  };
  for (let i = 0; i < 8; i++) next();
}
const nearest = (s, i) => { for (let d = 0; d < s.n; d++) { if (s.imgs[i - d]) return s.imgs[i - d]; if (s.imgs[i + d]) return s.imgs[i + d]; } return null; };
function cover(im, w, h, focus, zoom, a) {
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight) * zoom, iw = im.naturalWidth * k, ih = im.naturalHeight * k;
  fx.globalAlpha = a; fx.drawImage(im, (w - iw) * focus, (h - ih) * .5, iw, ih);
}
function drawShot(s, t, w, h, a) {
  const f = clamp(t) * (s.n - 1), i = Math.floor(f), A = nearest(s, i); if (!A) return false;
  const z = 1 + (s.zoom || .05) * clamp(t), fo = phone() ? s.focusPhone : s.focus, B = s.imgs[i + 1], mix = resting ? Math.round(f - i) : clamp((f - i - .2) / .6);
  cover(A, w, h, fo, z, a); if (B && mix > 0) cover(B, w, h, fo, z, a * mix);
  return true;
}
function filmTick(now) {
  if (still || !near(film, 50)) return;
  const to = held(film); fp += (to - fp) * (Math.abs(to - fp) > .3 ? 1 : .14); if (Math.abs(to - fp) < .0002) fp = to; resting = fp === to;
  const N = SHOTS.length || beats.length, wake = ease(clamp((now - t0) / 3200)) * .16;
  const pos = fp ? Math.min(N, fp * N + LEAD * Math.min(1, fp * N / LEAD / 2)) : 0, si = Math.min(N - 1, Math.floor(pos)), key = resting + fp.toFixed(5) + (si ? '' : wake.toFixed(3)) + innerWidth + 'x' + innerHeight;
  if (SHOTS.length && key !== lastKey) {
    const [w, h, d] = fit(fc); fx.setTransform(d, 0, 0, d, 0, 0); fx.imageSmoothingQuality = 'high';
    const at = (i) => { const a = i ? EDGE : 0, b = i < N - 1 ? EDGE : 0, t = (pos - i + a) / (1 + a + b); return i ? t : wake + t * (1 - wake); };
    if (drawShot(SHOTS[si], at(si), w, h, 1)) {
      const into = si + 1 - pos, out = pos - si;
      if (into < EDGE && si < N - 1) drawShot(SHOTS[si + 1], at(si + 1), w, h, .5 * (1 - into / EDGE));
      if (out < EDGE && si > 0) drawShot(SHOTS[si - 1], at(si - 1), w, h, .5 * (1 - out / EDGE));
      fc.style.opacity = 1; lastKey = key;
    }
  }
  if (si !== beatNow) { beats.forEach((el, i) => { el.classList.toggle('is-on', i === si); el.classList.toggle('was', i < si); }); beatNow = si; }
}

/* ---------- the floor: an AMR that finds the dock by lidar ---------- */
const JOBS = [
  ['AMR 관제', 'AMR 관제·클라우드 QA', '대기업 로봇 자회사', '2026.01', '자율주행 로봇의 관제 시스템과 클라우드 환경을 검증했습니다. 관제 시나리오와 미션 설계, 주행 검증 요건까지 다뤘습니다.', '서로 다른 기종의 로봇을 함께 관제하는 구조를 이해하고 검증 범위를 정했습니다.', '수주, 딜리버리 관리'],
  ['상권분석 AI', '상권분석 AI', '유통 대기업', '2025.04', '출점과 매장 운영을 위한 상권 분석, 입지 추천 AI입니다.', '상권과 매출 데이터를 파악해 추천 모델의 범위를 정하고 데이터 검증을 조율했습니다.', '수주, 요건 관리'],
  ['풍력 입지', '풍력발전 입지분석·법규 검토', '대기업', '2025.12', '풍력발전 입지를 분석하고 추천하며 국내 인허가와 법규 위험을 검토합니다.', '풍황, 지형, 계통 조건과 법규 요건을 파악해 분석 범위를 정했습니다.', '수주, 요건 관리'],
  ['AI 작업지시', 'AI 작업지시서 자동화', '의류 중소기업', '2026.03', 'AI가 작업지시서를 고치고 자재업체와 바로 연결하는 SaaS 플랫폼입니다.', '생산 현장의 지시서 발행과 자재 발주 흐름을 파악해 범위를 정했습니다.', '수주, 범위 관리'],
  ['WMS', 'WMS 구축 (Odoo)', '중견 제조기업', '2026.05', 'Odoo로 입출고와 재고를 추적하는 창고 관리 시스템입니다.', '입출고와 재고 프로세스를 파악해 커스터마이징 범위를 정했습니다.', '수주, 범위 관리'],
  ['IoT 앱', 'IoT 앱 메인터넌스', '일본 보일러 대기업', '2026.02', '보일러 IoT 모니터링 앱의 유지보수와 기능 개선을 맡았습니다.', '기존 앱 구조와 이슈를 파악해 대응 범위와 SLA를 정했습니다.', '수주, 범위 관리'],
  ['RPA', 'RPA 업무 자동화', '유통 대기업', '2025.01', '데이터 입력, 정산, 리포트 같은 반복 업무를 자동화했습니다.', '부서별 업무를 진단해 우선순위와 투자 효과를 계산했습니다.', '수주, 범위 관리'],
  ['AI 챗봇', '게임형 AI 챗봇', 'AI 스타트업', '2025.03', '애니메이션 게임 캐릭터와 대화하는 AI 챗봇 서비스입니다.', '캐릭터 IP와 기획을 이해해 챗봇 구조와 개발 범위를 정했습니다.', '수주, 협업 관리'],
  ['콜센터 SAP', '콜센터 SAP 연동', '중견기업', '2024.12', '콜센터 솔루션과 SAP를 Java Connector로 실시간 연결했습니다.', '상담 데이터와 업무 처리가 나뉘어 있던 문제를 풀었습니다.', '수주, 요건 정의, 딜리버리 관리'],
  ['FX 결제', 'FX 트레이딩 결제 시스템', '외국계 중소기업', '2025.06', 'MT5 기반 환투자 거래와 거래소 결제 시스템입니다.', '거래 흐름과 정산 요건을 파악하고 보안 검증을 관리했습니다.', '수주, 딜리버리 관리'],
  ['인사관리', '인사관리 솔루션', '중견 HR기업', '2025.10', '흩어진 인사와 조직 운영을 하나로 묶은 솔루션입니다.', '인사 운영 과정을 이해해 기능 범위와 일정을 관리했습니다.', '수주, 요건 관리'],
  ['노무·안전', '노무·안전 관리 플랫폼', '중견 HR기업', '2025.11', '중대재해와 노무 규제에 대응하는 관리 플랫폼입니다.', '산업안전 요건과 규제를 파악해 기능 범위를 정했습니다.', '수주, 범위 관리'],
  ['약물관리', '약물관리 시스템', '나스닥 상장 제약 대기업', '2026.05', '약물의 재고와 유효기한, 규제 준수를 추적하는 시스템입니다.', '제약 규제 요구사항과 추적 과정을 파악해 범위를 정했습니다.', '수주, 범위 관리'],
  ['APM', '애플리케이션 모니터링', '고객사 비공개', '2026.06', '애플리케이션의 성능과 장애를 지켜보는 체계입니다.', '기존 운영 환경에서 비어 있던 부분을 찾아 도입 범위를 정했습니다.', '수주, 범위 관리'],
  ['여행 ERP', '여행 ERP 자동화', '여행업 강소기업', '2026.07', '관광지, 렌터카, 숙박 등 300여 명이 손으로 하던 일을 하나의 ERP로 묶습니다.', '예약, 배차, 정산 과정을 이해해 자동화 순서를 정했습니다.', '수주, 범위 관리'],
];
const map = $('#map'), mc = $('canvas', map), mx = mc.getContext('2d'), docks = $('#docks'), job = $('#job');
const trace = document.createElement('canvas'), tx = trace.getContext('2d');
let W = 0, H = 0, D = 1, CELL = 24, cols = 0, rows = 0, racks = [], blocked = null, dockAt = [], bot = null, trip = null, current = 0, spin = 0, toured = false;
JOBS.forEach((j, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button" aria-pressed="false">${j[0]}</button>`; li.firstChild.onclick = () => { toured = true; go(i); }; docks.append(li); });
const btns = $$('button', docks);
function show(i, quiet) {
  const j = JOBS[i];
  job.innerHTML = `<div><h3>${j[1]}</h3><p>${j[2]}, ${j[3]} 수주</p></div><p>${j[4]}</p><dl><dt>이승현이 한 일</dt><dd>${j[5]}</dd><dt>역할</dt><dd>${j[6]}</dd></dl>`;
  if (!quiet) { job.classList.remove('swap'); void job.offsetWidth; job.classList.add('swap'); }
}
function layout() {
  const r = map.getBoundingClientRect(); if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
  [W, H, D] = fit(mc); trace.width = mc.width; trace.height = mc.height; tx.setTransform(D, 0, 0, D, 0, 0);
  const tall = W < 768, A = 8, B = 7; CELL = tall ? 12 : Math.max(14, W / 64);
  cols = Math.floor(W / CELL); rows = Math.floor(H / CELL); dockAt = []; racks = [];
  const g = tall ? 6 : 8, bw = tall ? 92 : 0;
  btns.forEach((b, i) => {
    const first = i < A, n = first ? A : B, k = first ? i : i - A;
    if (tall) {
      const h = (H - g * (n - 1)) / n, y = k * (h + g);
      Object.assign(b.style, { left: (first ? 0 : W - bw) + 'px', top: y + 'px', width: bw + 'px', height: h + 'px' });
      dockAt.push([first ? bw + CELL * 1.6 : W - bw - CELL * 1.6, clamp(y + h / 2, CELL * 1.5, H - CELL * 1.5)]);
    } else {
      const w = (W - g * (n - 1)) / n, x = k * (w + g);
      Object.assign(b.style, { left: x + 'px', top: (first ? 0 : H - 52) + 'px', width: w + 'px', height: '52px' });
      dockAt.push([x + w / 2, first ? 52 + CELL * 1.5 : H - 52 - CELL * 1.5]);
    }
  });
  if (tall) {
    const x0 = bw + CELL * 3.4, w = W - 2 * x0, n = 6, gap = CELL * 2.6, h = (H - CELL * 5 - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) racks.push([x0, CELL * 2.5 + i * (h + gap), w, h]);
  } else {
    const top = 52 + CELL * 3.4, gy = CELL * 2.6, rh = (H - 2 * top - gy * 2) / 3, n = 6, gx = CELL * 2.8, x0 = CELL * 3, rw = (W - x0 * 2 - gx * (n - 1)) / n;
    for (let y = 0; y < 3; y++) for (let i = 0; i < n; i++) racks.push([x0 + i * (rw + gx), top + y * (rh + gy), rw, rh]);
  }
  blocked = new Uint8Array(cols * rows); const pad = CELL * .45;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const cx = (x + .5) * CELL, cy = (y + .5) * CELL;
    if (racks.some(([a, b, c, d]) => cx > a - pad && cx < a + c + pad && cy > b - pad && cy < b + d + pad)) blocked[y * cols + x] = 1;
    if (tall ? (cx < bw || cx > W - bw) : (cy < 52 || cy > H - 52)) blocked[y * cols + x] = 1;
  }
  trip = null; bot = { x: dockAt[current][0], y: dockAt[current][1], a: tall ? 0 : Math.PI / 2 }; sweep(360);
}
// Dijkstra over (cell, heading): a turn costs more than a step, as it does for a real AMR
function path(from, to) {
  const c = (p) => [clamp(Math.floor(p[0] / CELL), 0, cols - 1), clamp(Math.floor(p[1] / CELL), 0, rows - 1)], [sx, sy] = c(from), [ex, ey] = c(to);
  const N = cols * rows, dist = new Float64Array(N * 4).fill(1e9), prev = new Int32Array(N * 4).fill(-1), dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]], q = [];
  const push = (d, s) => { let i = q.length; q.push([d, s]); while (i) { const p = (i - 1) >> 1; if (q[p][0] <= q[i][0]) break; [q[p], q[i]] = [q[i], q[p]]; i = p; } };
  const pop = () => { const r = q[0], l = q.pop(); if (q.length) { q[0] = l; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= q.length) break; if (a + 1 < q.length && q[a + 1][0] < q[a][0]) a++; if (q[a][0] >= q[i][0]) break; [q[a], q[i]] = [q[i], q[a]]; i = a; } } return r; };
  for (let k = 0; k < 4; k++) { const s = (sy * cols + sx) * 4 + k; dist[s] = 0; push(0, s); }
  let end = -1;
  while (q.length) {
    const [d, s] = pop(); if (d > dist[s]) continue;
    const cell = s >> 2, k = s & 3, x = cell % cols, y = (cell / cols) | 0; if (x === ex && y === ey) { end = s; break; }
    for (let n = 0; n < 4; n++) {
      const nx = x + dirs[n][0], ny = y + dirs[n][1]; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || blocked[ny * cols + nx]) continue;
      const ns = (ny * cols + nx) * 4 + n, nd = d + 1 + (n === k ? 0 : 4); if (nd < dist[ns]) { dist[ns] = nd; prev[ns] = s; push(nd, ns); }
    }
  }
  const pts = [to]; for (let s = end; s >= 0; s = prev[s]) { const cell = s >> 2; pts.push([(cell % cols + .5) * CELL, (((cell / cols) | 0) + .5) * CELL]); } pts.push(from); pts.reverse();
  let p = pts; for (let k = 0; k < 3; k++) p = p.map((v, i) => i && i < p.length - 1 ? [(p[i - 1][0] + v[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + v[1] * 2 + p[i + 1][1]) / 4] : v);
  const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, len, total: len.at(-1) };
}
const along = (t, s) => { let i = 1; while (i < t.len.length - 1 && t.len[i] < s) i++; const a = t.p[i - 1], b = t.p[i], k = clamp((s - t.len[i - 1]) / Math.max(.001, t.len[i] - t.len[i - 1])); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
function go(i) {
  btns[current].classList.add('seen'); current = i; btns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); show(i);
  if (still) { bot.x = dockAt[i][0]; bot.y = dockAt[i][1]; sweep(360); drawMap(); return; }
  const t = path([bot.x, bot.y], dockAt[i]); trip = { ...t, start: performance.now(), ms: clamp(t.total / .62, 500, 2400), s: 0 };
}
function ray(a) {
  const dx = Math.cos(a), dy = Math.sin(a), tall = W < 768, x0 = tall ? 92 : 0, x1 = W - x0, y0 = tall ? 0 : 52, y1 = H - y0; let best = 1e9;
  best = Math.min(best, ((dx > 0 ? x1 : x0) - bot.x) / dx, ((dy > 0 ? y1 : y0) - bot.y) / dy);
  for (const [x, y, w, h] of racks) {
    const a1 = (x - bot.x) / dx, a2 = (x + w - bot.x) / dx, b1 = (y - bot.y) / dy, b2 = (y + h - bot.y) / dy;
    const n = Math.max(Math.min(a1, a2), Math.min(b1, b2)), f = Math.min(Math.max(a1, a2), Math.max(b1, b2)); if (n > 0 && n < f && n < best) best = n;
  }
  return [bot.x + dx * best, bot.y + dy * best, best];
}
const jit = () => (Math.random() - .5) * 2.4;
function sweep(n) { for (let i = 0; i < n; i++) { const [x, y, d] = ray(spin + i / n * Math.PI * 2 + 1e-4); tx.fillStyle = `rgba(226,233,233,${clamp(.75 - d / 1100, .14, .75)})`; tx.fillRect(x + jit(), y + jit(), 1.6, 1.6); } }
function drawMap() {
  mx.setTransform(D, 0, 0, D, 0, 0); mx.clearRect(0, 0, W, H);
  mx.fillStyle = '#17191b'; for (const r of racks) mx.fillRect(...r);
  // what the robot sees right now
  mx.beginPath(); for (let i = 0; i < 220; i++) { const [x, y] = ray(i / 220 * Math.PI * 2 + 1e-4); i ? mx.lineTo(x, y) : mx.moveTo(x, y); } mx.closePath(); mx.fillStyle = 'rgba(226,233,233,.075)'; mx.fill();
  mx.drawImage(trace, 0, 0, W, H);
  if (trip) {
    mx.beginPath(); mx.moveTo(bot.x, bot.y); for (let s = trip.s; s < trip.total; s += 9) mx.lineTo(...along(trip, s)); mx.lineTo(...trip.p.at(-1));
    mx.strokeStyle = '#ff5a2a'; mx.lineWidth = 3; mx.lineCap = mx.lineJoin = 'round'; mx.stroke();
  }
  const k = W < 768 ? .72 : 1; mx.save(); mx.translate(bot.x, bot.y); mx.rotate(bot.a); mx.scale(k, k);
  mx.fillStyle = '#eef1f1'; mx.beginPath(); mx.roundRect(-19, -13, 38, 26, 5); mx.fill();
  mx.fillStyle = '#ff5a2a'; mx.fillRect(13, -9, 4, 18);
  mx.fillStyle = '#16181a'; mx.beginPath(); mx.roundRect(-13, -8, 20, 16, 3); mx.fill(); mx.restore();
}
function mapTick(now) {
  if (still || !near(map, 0)) return;
  spin += .031;
  if (trip) {
    const k = clamp((now - trip.start) / trip.ms); trip.s = ease(k) * trip.total;
    const [x, y] = along(trip, trip.s), [nx, ny] = along(trip, Math.min(trip.total, trip.s + 8)); bot.x = x; bot.y = y;
    if (Math.hypot(nx - x, ny - y) > 1) { let d = Math.atan2(ny - y, nx - x) - bot.a; d = Math.atan2(Math.sin(d), Math.cos(d)); bot.a += d * .3; }
    sweep(70); if (k >= 1) { trip = null; if (toured && phone() && job.getBoundingClientRect().top > innerHeight * .7) job.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  } else sweep(3);
  drawMap();
}

/* ---------- dots: every dot is one outreach ---------- */
const dots = $('#sales'), dc = $('#dotfield'), dx = dc.getContext('2d'), steps = $$('#funnel div'), TOT = 1093;
const rank = (() => { const a = [...Array(TOT).keys()]; let s = 20261211; for (let i = TOT - 1; i > 0; i--) { s = (s * 48271) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } const r = []; a.forEach((v, i) => { r[v] = i; }); return r; })();
let dp = -1, dotKey = '';
function dotTick() {
  if (!near(dots, 0)) return;
  const want = (still ? 1 : held(dots)) * 3.5; if (dp < 0 || still) dp = want; dp += (want - dp) * .16; if (Math.abs(want - dp) < .001) dp = want;
  const [w, h, d] = fit(dc), key = dp.toFixed(3) + '/' + w + '/' + h; if (key === dotKey) return; dotKey = key;
  let C = Math.ceil(Math.sqrt(TOT * w / h)), R = Math.ceil(TOT / C); while (w / C * R > h) { C++; R = Math.ceil(TOT / C); }
  const g = w / C, r = g * .3, oy = (h - R * g) / 2;
  dx.setTransform(d, 0, 0, d, 0, 0); dx.clearRect(0, 0, w, h);
  for (let i = 0; i < TOT; i++) {
    const k = rank[i], lv = k < 15 ? 3 : k < 92 ? 2 : k < 173 ? 1 : 0, x = (i % C + .5) * g, y = oy + (((i / C) | 0) + .5) * g;
    // a dot goes out when its stage passes, in a wave from the left
    const off = lv === 3 ? 0 : ease(clamp((dp - lv - .12) * 1.6 - (i % C) / C * .5)), on = lv === 3 ? ease(clamp(dp - 2.1)) : 0;
    dx.fillStyle = on > .5 ? '#ff5a2a' : off > .5 ? '#34383a' : '#e9eded';
    dx.beginPath(); dx.arc(x, y, r * (1 - off * .45) * (1 + on * .55) * (1 - .35 * Math.sin(Math.PI * off)), 0, 7); dx.fill();
  }
  const n = Math.min(3, Math.floor(dp + .25)); if (!still) steps.forEach((el, i) => el.classList.toggle('is-on', i === n));
}

/* ---------- agents: cards cross the aisle ---------- */
const ag = $('#agents'), track = $('#track'), abg = $('.agents-bg'); let ap = 0;
function agentTick() {
  if (still || !near(ag)) return;
  if (phone()) { track.style.transform = abg.style.transform = ''; return; }
  ap += (held(ag) - ap) * .14; track.style.transform = `translate3d(${(-ap * (track.scrollWidth - innerWidth)).toFixed(1)}px,0,0)`; abg.style.transform = `scale(${(1.02 + ap * .12).toFixed(4)})`;
}

/* ---------- career picture follows the job being read ---------- */
const career = $('#career'), jobsLi = $$('.jobs>li'), pics = $$('.career-pic img'); let jn = 0;
function careerTick() {
  if (!near(career, 0)) return;
  let n = 0; jobsLi.forEach((li, i) => { if (li.getBoundingClientRect().top < innerHeight * .5) n = i; });
  if (n !== jn) { pics.forEach((p, i) => { p.classList.toggle('was', i === jn); p.classList.toggle('is-on', i === n); }); jn = n; }
}

/* ---------- close ---------- */
const mail = $('.mail'), contact = $('#contact');
function fitMail() { mail.style.fontSize = '100px'; const w = mail.getBoundingClientRect().width, room = contact.clientWidth - 2 * parseFloat(getComputedStyle($('.contact-in')).paddingLeft); mail.style.fontSize = Math.floor(100 * room / w * 10) / 10 + 'px'; }
// the last shot: the robot rolls out to the open door while the section scrolls into place
const ec = $('.contact-film'), ex = ec.getContext('2d'), END = { n: 41, imgs: [] }; let ep = 0, eKey = '', eAsked = false;
function contactTick() {
  if (still || !near(contact, innerHeight * 2)) return;
  if (!eAsked) { eAsked = true; const step = phone() ? 2 : 1; for (let i = 0; i < END.n; i += step) { const im = new Image(); im.onload = () => im.decode().catch(() => {}).then(() => { END.imgs[i] = im; eKey = ''; }); im.src = `film/e/${String(i).padStart(3, '0')}.webp`; } }
  if (!near(contact, 0)) return;
  const r = contact.getBoundingClientRect(), to = clamp(1 - r.top / innerHeight); ep += (to - ep) * .1; if (Math.abs(to - ep) < .0004) ep = to;
  const f = ep * (END.n - 1), i = Math.floor(f), A = nearest(END, i), k = ep.toFixed(4) + innerWidth; if (!A || k === eKey) return; eKey = k;
  const [w, h, d] = fit(ec); ex.setTransform(d, 0, 0, d, 0, 0);
  const put = (im, al) => { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight); ex.globalAlpha = al; ex.drawImage(im, (w - im.naturalWidth * s) / 2, (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); };
  put(A, 1); if (END.imgs[i + 1] && f > i) put(END.imgs[i + 1], f - i);
}
const clock = () => $$('time[data-tz]').forEach((t) => { t.textContent = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: t.dataset.tz }).format(new Date()); });

/* ---------- bar ---------- */
const bar = $('#bar'); let ly = scrollY;
addEventListener('scroll', () => { const y = scrollY; bar.classList.toggle('solid', film.getBoundingClientRect().bottom < 64); if (Math.abs(y - ly) > 6) { bar.classList.toggle('away', y > ly && y > 80); ly = y; } }, { passive: true });

/* ---------- start ---------- */
$$('section').forEach((s) => $$('[data-r]', s).forEach((e, i) => e.style.setProperty('--d', (i % 4) * 80 + 'ms')));
const rise = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { rise.unobserve(e.target); void e.target.offsetWidth; e.target.classList.add('in'); } }), { rootMargin: '0px 0px -8% 0px' });
const arm = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { arm.unobserve(e.target); e.target.classList.add('arm'); rise.observe(e.target); } }), { rootMargin: '0px 0px 70% 0px' });
if (!still) $$('[data-r]').forEach((e) => arm.observe(e));
current = still ? 0 : 11; layout(); show(0, true); btns[0].setAttribute('aria-pressed', 'true'); drawMap();
if (!still) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); setTimeout(() => toured || go(0), 350); } }, { threshold: .45 }).observe(map);
loadFilm(); clock(); setInterval(clock, 15000); fitMail(); document.fonts.ready.then(() => { fitMail(); lastKey = ''; });
addEventListener('resize', () => { layout(); drawMap(); fitMail(); lastKey = ''; dotKey = ''; });
const loop = (now) => { filmTick(now); mapTick(now); dotTick(); agentTick(); careerTick(); contactTick(); requestAnimationFrame(loop); };
requestAnimationFrame(loop);
})();
