(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => innerWidth < 768;

/* ---------- film: each shot is scrubbed by the place it has on the screen ---------- */
const SHOTS = { a: { n: 81, focus: 0, focusPhone: .8, y: .62, zoom: .05 } };
const films = $$('canvas[data-film]').map((c) => ({ c, x: c.getContext('2d'), id: c.dataset.film, ...SHOTS[c.dataset.film], seg: c.dataset.seg && c.dataset.seg.split(',').map(Number), imgs: [], p: -1, key: '', asked: false }));
function load(f) {
  f.asked = true; const step = phone() ? 2 : 1, want = []; for (let i = 0; i < f.n; i += step) want.push(i);
  want.sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0) || a - b); let k = 0; // a coarse pass first, then the gaps
  const next = () => { if (k >= want.length) return; const i = want[k++], im = new Image(); im.onload = () => im.decode().catch(() => {}).then(() => { f.imgs[i] = im; f.key = ''; next(); }); im.onerror = next; im.src = `film/${f.id}/${String(i).padStart(3, '0')}.webp`; };
  for (let i = 0; i < 6; i++) next();
}
const nearest = (f, i) => { for (let d = 0; d < f.n; d++) { if (f.imgs[i - d]) return f.imgs[i - d]; if (f.imgs[i + d]) return f.imgs[i + d]; } return null; };
function filmTick(f, now) {
  const r = f.c.getBoundingClientRect(); if (r.top > innerHeight * 2.2 || r.bottom < -innerHeight) return;
  const to = clamp((innerHeight - r.top) / (innerHeight + r.height)); if (!f.asked) load(f);
  if (r.top > innerHeight || r.bottom < 0) return;
  if (f.p < 0) f.p = to; f.p += (to - f.p) * .12; if (Math.abs(to - f.p) < .0004) f.p = to;
  const q = f.p * (f.n - 1), i = Math.floor(q), A = nearest(f, i), key = f.p.toFixed(4) + r.width + r.height; if (!A || key === f.key) return; f.key = key;
  const d = Math.min(devicePixelRatio || 1, 2), w = r.width, h = r.height; if (f.c.width !== Math.round(w * d) || f.c.height !== Math.round(h * d)) { f.c.width = Math.round(w * d); f.c.height = Math.round(h * d); }
  f.x.setTransform(d, 0, 0, d, 0, 0); f.x.imageSmoothingQuality = 'high';
  const z = 1 + (f.zoom || .04) * f.p, fo = innerWidth < 1024 && f.focusPhone || f.focus, put = (im, al) => { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight) * z, iw = im.naturalWidth * s, ih = im.naturalHeight * s; f.x.globalAlpha = al; f.x.drawImage(im, (w - iw) * fo, (h - ih) * (f.y || .5), iw, ih); };
  put(A, 1); const B = f.imgs[i + 1], mix = f.p === to ? Math.round(q - i) : clamp((q - i - .2) / .6); if (B && mix > 0) put(B, mix); f.c.classList.add('ready');
}

/* ---------- opening film: plays once like an ad, then hands over to the profile ---------- */
(() => {
  const op = $('.opening'); if (!op) return;
  const v = $('.op-film', op), skip = $('.op-skip', op), snd = $('.op-sound', op), tEnd = +op.dataset.end;
  const cues = JSON.parse(op.dataset.cues || '[]'), tagEls = $$('.op-line', op);
  const label = () => { snd.setAttribute('aria-pressed', String(!v.muted)); snd.textContent = v.muted ? '소리 켜기' : '소리 끄기'; };
  const quiet = () => { v.muted = true; label(); };
  const finish = () => { op.classList.add('done'); tagEls.forEach((el) => el.classList.remove('on')); };
  if (still || !v.canPlayType('video/mp4')) return;
  op.classList.add('play'); skip.hidden = false; snd.hidden = false;
  let started = false;
  const fail = setTimeout(() => { if (!started) { op.classList.remove('play'); skip.hidden = snd.hidden = true; } }, 2500);
  v.addEventListener('playing', () => { started = true; clearTimeout(fail); }, { once: true });
  v.addEventListener('timeupdate', () => {
    const t = v.currentTime;
    tagEls.forEach((el, i) => el.classList.toggle('on', cues.some(([a, b, k]) => k === i && t >= a && t < b)));
    if (t >= tEnd) finish();
  });
  v.addEventListener('ended', () => { finish(); quiet(); });
  snd.addEventListener('click', () => { v.muted = !v.muted; unmuteOnTouch(false); label(); if (v.paused && !op.classList.contains('done')) v.play().catch(() => {}); });
  skip.addEventListener('click', () => { v.pause(); quiet(); if (v.duration) v.currentTime = v.duration - .05; finish(); $('.op-end .btn', op).focus({ preventScroll: true }); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (!v.ended && !(op.classList.contains('done') && v.paused && v.currentTime > v.duration - .1)) v.play().catch(() => {}); }, { threshold: .35 }).observe(op);
  // sound on by default; browsers that refuse sound before any interaction get a muted start, and sound comes on at the first tap or key
  const giveUp = () => { clearTimeout(fail); op.classList.remove('play'); skip.hidden = snd.hidden = true; };
  const wake = (e) => { if (e.target.closest && e.target.closest('.op-ctl')) return; unmuteOnTouch(false); if (!op.classList.contains('done')) { v.muted = false; label(); } };
  function unmuteOnTouch(on) { ['pointerdown', 'keydown'].forEach((t) => (on ? addEventListener : removeEventListener)(t, wake, true)); }
  v.muted = false; label();
  v.play().catch(() => { v.muted = true; label(); unmuteOnTouch(true); v.play().catch(giveUp); });
})();

/* ---------- tabs follow the section being read ---------- */
const tabs = $$('#tabs a'), nav = $('#tabs'), secs = tabs.map((a) => $(a.hash)); let on = -1;
function tabTick() {
  let n = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) n = i; }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 4) n = secs.length - 1; if (n === on) return; on = n;
  tabs.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: tabs[n].offsetLeft - nav.offsetLeft - nav.clientWidth / 2 + tabs[n].offsetWidth / 2, behavior: still ? 'auto' : 'smooth' });
}

/* ---------- events filter ---------- */
const chips = $$('#chips button');
chips.forEach((b) => { b.onclick = () => { chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b))); $$('#eventlist li').forEach((li) => li.classList.toggle('off', !!b.dataset.k && li.dataset.k !== b.dataset.k)); }; });

/* ---------- the scanned factory ---------- */
const sc = $('#slam'), st = $$('#stations li'); let slam = null, touched = false, seen = false;
try { slam = window.Slam && Slam(sc, { still }); } catch { slam = null; }
function pick(i) { st.forEach((li, k) => { li.classList.toggle('on', k === i); $('button', li).setAttribute('aria-expanded', String(k === i)); }); if (slam) slam.go(i); }
st.forEach((li, i) => { $('button', li).onclick = () => { touched = true; pick(i); }; });
if (!slam) { sc.remove(); $('.slam').style.gridTemplateColumns = '1fr'; }
st[0].classList.add('on');
if (still) pick(0); else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); seen = true; if (!touched) pick(0); } }, { threshold: .3 }).observe($('.slam'));

/* ---------- ontology: a node lights its own links ---------- */
const nds = $$('.nd'), say = $('#ontoSay'), onto = $('#onto'); 
$('#ontoAll').onclick = () => node(nds[0]);
function node(b) { const id = b.dataset.id, near = new Set(); $$('#onto [data-a]').forEach((l) => { const hit = l.dataset.a === id || l.dataset.b === id; l.classList.toggle('on', hit); if (hit) near.add(l.dataset.a).add(l.dataset.b); }); nds.forEach((n) => { n.setAttribute('aria-pressed', String(n === b)); n.classList.toggle('near', n !== b && near.has(n.dataset.id)); }); const t = (k, c, v) => { const e = document.createElement(k); if (c) e.className = c; e.textContent = v; return e; }; say.replaceChildren(t('h4', '', b.textContent), t('p', 's', b.dataset.s), t('p', '', b.dataset.d)); }
nds.forEach((b) => { b.onclick = () => node(b); }); node(nds[0]);
const om = $('.onto-map'), centre = () => { if (om.scrollWidth > om.clientWidth) om.scrollLeft = (om.scrollWidth - om.clientWidth) / 2; }; centre(); addEventListener('resize', centre);
if (!still) $$('.hex,.road').forEach((el) => { el.classList.add('wait'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); el.classList.remove('wait'); } }, { threshold: .25 }).observe(el); });

/* ---------- hexagon: a card lights its own corner ---------- */
const hx = $('.hex'), hl = (i) => $$('[data-i]', hx).forEach((el) => el.classList.toggle('on', el.dataset.i === String(i)));
$$('.tools li').forEach((li) => { ['mouseenter', 'focus'].forEach((t) => li.addEventListener(t, () => hl(li.dataset.i))); ['mouseleave', 'blur'].forEach((t) => li.addEventListener(t, () => hl(-1))); });

/* ---------- agent album ---------- */
const cards = $$('.album button'), ag = $('#agentDlg'); let cur = 0;
function showAgent(i) { cur = (i + cards.length) % cards.length; const b = cards[cur], box = document.createElement('div'); box.className = 'dlg-in'; box.append($('.app', b).cloneNode(true)); $('.dlg-app').replaceChildren(box); $('#agT').textContent = b.dataset.t; $('#agD').textContent = b.dataset.d; $('#agK').textContent = b.dataset.k; if (!ag.open) ag.showModal(); }
cards.forEach((b, i) => { b.onclick = () => showAgent(i); });
$$('[data-go]', ag).forEach((b) => { b.onclick = () => showAgent(cur + +b.dataset.go); });
ag.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') showAgent(cur + 1); if (e.key === 'ArrowLeft') showAgent(cur - 1); });
$$('dialog').forEach((d) => { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); });

/* ---------- mail: opens a filled-in draft in the service the visitor uses ---------- */
const ADDR = 'sfsilver01@gmail.com', ml = $('#mailDlg'), mf = $('#mailForm'), said = $('#mailSaid');
$$('[data-mail]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); said.textContent = ''; ml.showModal(); }));
mf.addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(mf), su = encodeURIComponent(f.get('subject')), bo = encodeURIComponent(f.get('body').trim() + '\n\n' + f.get('who')), k = e.submitter ? e.submitter.value : 'gmail';
  if (k === 'app') location.href = `mailto:${ADDR}?subject=${su}&body=${bo.replace(/%0A/g, '%0D%0A')}`;
  else open(k === 'outlook' ? `https://outlook.office.com/mail/deeplink/compose?to=${ADDR}&subject=${su}&body=${bo}` : `https://mail.google.com/mail/?view=cm&fs=1&to=${ADDR}&su=${su}&body=${bo}`, '_blank', 'noopener');
  said.textContent = '작성 창을 열었습니다. 열리지 않으면 다른 서비스를 고르거나 주소를 복사해 주세요.';
});
$('#copyMail').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(ADDR); } catch { const t = document.createElement('textarea'); t.value = ADDR; ml.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } said.textContent = ok ? '주소를 복사했습니다: ' + ADDR : ADDR; };

/* ---------- close ---------- */
const mail = $('.mail'), contact = $('#contact');
function fitMail() { mail.style.fontSize = '100px'; const w = mail.getBoundingClientRect().width, box = $('.contact-in'), room = box.clientWidth - 2 * parseFloat(getComputedStyle(box).paddingLeft); mail.style.fontSize = Math.floor(100 * room / w * 10) / 10 + 'px'; }
const clock = () => $$('time[data-tz]').forEach((t) => { t.textContent = new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: t.dataset.tz }).format(new Date()); });

/* ---------- start ---------- */
$$('section').forEach((s) => $$('[data-r]', s).forEach((e, i) => e.style.setProperty('--d', (i % 4) * 70 + 'ms')));
const rise = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { rise.unobserve(e.target); void e.target.offsetWidth; e.target.classList.add('in'); } }), { rootMargin: '0px 0px -6% 0px' });
const arm = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { arm.unobserve(e.target); if (e.boundingClientRect.top < innerHeight) return; e.target.classList.add('arm'); rise.observe(e.target); } }), { rootMargin: '0px 0px 70% 0px' });
if (!still) $$('[data-r]').forEach((e) => arm.observe(e));
clock(); setInterval(clock, 15000); fitMail(); document.fonts.ready.then(fitMail); tabTick();
addEventListener('resize', () => { fitMail(); films.forEach((f) => { f.key = ''; }); if (still && slam) slam.draw(); });
addEventListener('scroll', tabTick, { passive: true });
if (!still) { const loop = (now) => { films.forEach((f) => filmTick(f, now)); if (slam && seen) { const r = sc.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) slam.tick(now); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
})();
