/* First-person talk with the humanoid: each answer and action is a clip rendered in Unreal (Unitree G1 CAD model, BSD-3),
   every clip starting and ending in the same stance so one clip cuts straight into the next; between them an idle loop plays.
   The robot's voice is pre-recorded (see "speech" below). Typed questions are matched to the answers below by keyword (there is no language model behind it).
   "돌려 보기" swaps the clips for a grid of still views (36 around x 5 heights) that the visitor turns by dragging. */
const CLIPS = ['intro', 'idle', 'who', 'work', 'robot', 'shake', 'bye', 'hi5', 'vsign', 'clap', 'dance', 'bow', 'think', 'guide', 'poke'];
const ORBIT = { yaw: 36, pitch: 5, start: 2 }; // fps/talk/orbit/p{row}_y{col}.webp, row 0 = eye level
const HAND_OUT = 1.45; // handshake clip: hand held out
const HI5_OUT = 1.1; // high-five clip: palm up, slap at 1.35s

const A = {
  who: { q: '이승현은 어떤 사람이야?', clip: 'who', say: ['사업기획·사업개발 전문가입니다.', '현장의 고민을 직접 듣고, 그 문제를 AI로 함께 푸는 일을 합니다.', '베트남 공장 현장에서 시작해, 지금은 Rikkeisoft에서 한국 사업개발을 총괄하고 있어요.'] },
  work: { q: '어떤 성과를 냈어?', clip: 'work', card: true, say: ['오른쪽 기록을 보세요.', 'Rikkeisoft 한국지사 설립 멤버로 20개월 동안 1,093번 연락하고, 173번 만나고, 92건을 제안해 15건을 수주했습니다.', '입사 1년 4개월 만에 총괄로 승진했어요. 한국인으로는 처음이에요.'] },
  robot: { q: '로봇은 왜 공부해?', clip: 'robot', say: ['다음 사업은 사람 곁에서 일하는 로봇이라고 봤기 때문이에요.', '그래서 ROS 2와 SLAM, Isaac Sim, 6축 협동로봇을 직접 다루며 공부하고 있습니다.', '저 같은 로봇을 현장에 들이는 사업, 그게 그가 그리는 다음 장입니다.'] },
  vietnam: { q: '베트남에서는 무슨 일을 했어?', clip: 'who', say: ['베트남어를 한마디도 못하던 때 하노이로 갔어요.', '부딪히며 익힌 말로 공장 현장을 배웠고, 지금은 한국 고객과 하노이 개발 조직 사이를 베트남어로 바로 조율합니다.', '2026년 10월에는 베트남 과학기술부 장관님께 한국 시장을 브리핑했어요.'] },
  career: { clip: 'robot', say: ['베트남 생산법인에서 4년 동안 선행개발과 공정 분석을 맡았어요.', '2024년 12월부터는 Rikkeisoft 한국지사 설립 멤버로 사업개발을 총괄하고 있습니다.'] },
  agents: { clip: 'who', say: ['필요한 일은 AI 에이전트를 직접 만들어서 써요.', '기업 분석, RFP 작성, 제안서 제작 에이전트를 Claude와 MCP로 만들어 영업에 쓰고 있어요.'] },
  skills: { clip: 'robot', say: ['영업 전략, 제안과 RFP, 제조업 이해가 가장 단단한 무기예요.', '그 위에 로봇 자동화와 소프트웨어 개발 이해를 더하고 있습니다.'] },
  events: { clip: 'who', say: ['로봇, 제조, AI 행사 40곳을 발로 찾아다녔어요.', 'World IT Show에서는 2025년과 2026년 연속으로 부스를 직접 기획했습니다.'] },
  clients: { clip: 'who', say: ['고객사 이름은 업종으로만 알려 드릴게요.', '국내 대기업 로봇계열사, 글로벌 제약회사, 일본 종합상사 같은 곳과 PI부터 수주까지 함께했습니다.', '벨기에 기업 가드스퀘어와는 국내 파트너십 MOU를 맺었어요.'] },
  me: { clip: 'robot', say: ['저는 실제 휴머노이드 G1의 설계 데이터로 만든 안내 로봇이에요.', '언리얼 엔진으로 동작 하나하나를 렌더링했답니다.'] },
  hello: { clip: 'bow', say: ['안녕하세요! 만나서 반가워요.'] },
  thanks: { clip: 'bow', say: ['천만에요. 더 궁금한 게 있으면 물어보세요.'] },
  unknown: { clip: 'think', say: ['음… 그건 아직 제가 배우지 못했어요.', '경력, 성과, 베트남, 로봇, AI 에이전트, 연락처를 물어보세요. 춤이나 하이파이브도 할 수 있어요.'] },
  vsign: { act: '브이', clip: 'vsign', say: ['찰칵, 브이!'] },
  clap: { act: '박수', clip: 'clap', say: ['짝짝짝. 와 주셔서 고마워요.'] },
  dance: { act: '춤추기', clip: 'dance', say: ['음악은 없지만 리듬은 있어요.'] },
  bow: { act: '꾸벅 인사', clip: 'bow', say: ['꾸벅. 잘 부탁드립니다.'] },
  hi5: { act: '하이파이브' },
  shake: { act: '악수하기' },
  turn: { act: '돌려 보기' },
  guide: { act: '프로필 보기' },
  contact: {},
};
const QUESTIONS = ['who', 'work', 'robot', 'vietnam'];
const ACTIONS = ['hi5', 'shake', 'clap', 'dance', 'vsign', 'bow', 'turn', 'guide'];
const POKES = ['앗, 간지러워요.', '깜짝이야!', '저 여기 있어요.', '살살 눌러 주세요.'];
const KEYS = [ // first match wins; compared without spaces, lower case
  ['turn', ['돌려', '돌아', '회전', '뒷모습', '뒤에', '뒤쪽', '뒤돌', '360', '둘러']], ['dance', ['춤', '댄스', 'dance']], ['hi5', ['하이파이브', '하이5', 'highfive']],
  ['vsign', ['브이', 'v포즈', '사진', '포즈']], ['clap', ['박수', '짝짝']], ['shake', ['악수']], ['bow', ['꾸벅', '절해', '절하', '인사해']],
  ['guide', ['프로필', '이력서']], ['me', ['너는', '넌누구', '네이름', '너이름', '너누구', 'g1', '유니트리', '언리얼', '어떻게만들']],
  ['contact', ['연락', '이메일', '메일', '전화', '커피', '만나', '채용', '면접', '링크드인']], ['vietnam', ['베트남', '하노이', '동남아', '장관']],
  ['clients', ['고객', '가드스퀘어', 'guardsquare', 'mou', '파트너']], ['work', ['성과', '실적', '수주', '숫자', '계약', 'rikkei', '리케이', '승진']],
  ['career', ['경력', '이력', '공장', '제조', '생산', '현진']], ['agents', ['에이전트', 'agent', 'claude', '클로드', '자동화', 'ai']],
  ['events', ['전시', '행사', '세미나', '부스']], ['skills', ['강점', '장점', '스킬', '역량', '잘하', '능력']],
  ['robot', ['로봇', 'ros', 'slam', 'isaac', '협동']], ['who', ['누구', '어떤사람', '소개', '이승현', 'henry', '헨리', '하는일', '직무']],
  ['hello', ['안녕', '하이', 'hello', 'hi', '반가']], ['thanks', ['고마', '감사', 'thank']],
];
const match = (s) => { s = s.toLowerCase().replace(/\s+/g, ''); for (const [k, ws] of KEYS) if (ws.some((w) => s.includes(w))) return k; return 'unknown'; };
const CARD = `<h2>숫자로 본 이승현</h2><dl><div><dt>연락</dt><dd>1,093번</dd></div><div><dt>미팅</dt><dd>173번</dd></div><div><dt>제안</dt><dd>92건</dd></div><div><dt>수주</dt><dd>15건</dd></div></dl><p>Rikkeisoft 한국지사, 2024년 12월부터 20개월<br>입사 1년 4개월 만에 한국 사업개발 총괄</p>`;

export function start(root) {
  const stage = root.querySelector('.ta-stage'), sayBox = root.querySelector('.ta-say'), txt = root.querySelector('.ta-text'),
    opts = root.querySelector('.ta-opts'), card = root.querySelector('.ta-card'), load = root.querySelector('.ta-load'), voiceBtn = root.querySelector('.ta-voice');
  let alive = true, busy = false;

  /* ---------------- clips ---------------- */
  stage.innerHTML = ''; stage.classList.remove('on', 'off');
  const V = {}; let z = 1, cur = null;
  for (const n of CLIPS) {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = n === 'intro' || n === 'idle' ? 'auto' : 'metadata';
    v.loop = n === 'idle'; v.className = 'ta-v'; v.src = `fps/talk/${n}.mp4`; stage.append(v); V[n] = v;
  }
  V.intro.poster = 'fps/talk/poster.webp';
  function show(n) {
    const v = V[n], old = cur; cur = v;
    v.currentTime = 0; v.style.zIndex = ++z; v.classList.add('on');
    const hide = () => { if (old && old !== v) { old.classList.remove('on'); old.pause(); } };
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(hide); else v.addEventListener('playing', hide, { once: true });
    v.play().catch(() => {});
  }
  const play = (n) => new Promise((res) => { show(n); V[n].onended = () => { V[n].onended = null; if (alive) show('idle'); res(); }; });
  const ready = (v) => new Promise((res) => (v.readyState >= 3 ? res() : v.addEventListener('canplay', res, { once: true })));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // play a clip up to a moment (the offered hand) and hold it there
  const holdAt = (n, t) => new Promise((res) => {
    const v = V[n]; show(n);
    const check = () => { if (!alive) return; if (v.currentTime >= t) { v.pause(); if (v.currentTime > t + 0.04) v.currentTime = t; res(); } else if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(check); else setTimeout(check, 30); };
    check();
  });
  const resume = (n) => new Promise((res) => { const v = V[n]; v.onended = () => { v.onended = null; if (alive) show('idle'); res(); }; v.play().catch(res); });

  /* ---------------- speech ---------------- */
  // every line is pre-spoken in one synthetic male voice (Qwen3-TTS, generated offline); fps/talk/voice/index.json maps line -> file.
  // Browsers refuse sound before the visitor's first tap, so the greeting starts as subtitles and the voice joins on that tap.
  let voice = true, unlocked = false, VO = {};
  fetch('fps/talk/voice/index.json').then((r) => r.json()).then((j) => { VO = j; }).catch(() => {});
  const audio = new Audio(); audio.preload = 'auto';
  const setBtn = () => { voiceBtn.textContent = !unlocked ? '소리 켜기' : voice ? '음성 끄기' : '음성 켜기'; voiceBtn.setAttribute('aria-pressed', String(unlocked && voice)); };
  // a few milliseconds of silence played inside the first tap, so later lines may start on their own (iOS needs this)
  const SILENT = (() => { const n = 400, b = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); })();
  let voiceNow = null; // the line on screen that has not been voiced yet, so the unlocking tap can start it
  function wakeVoice() {
    if (unlocked) return; unlocked = true; setBtn();
    if (voiceNow) voiceNow(); else if (audio.paused) { audio.src = SILENT; audio.play().catch(() => {}); }
  }
  setBtn();
  voiceBtn.onclick = () => { if (!unlocked) return wakeVoice(); voice = !voice; setBtn(); if (!voice) audio.pause(); };
  let skip = null;
  function speak(line) {
    return new Promise((res) => {
      sayBox.hidden = false; txt.textContent = '';
      if (window.__rec) { txt.textContent = line; skip = res; return; } // recording: lines advance only on skip()
      let i = 0, doneTyping = false, spoken = true, over = false;
      const finish = () => { if (doneTyping && spoken && !over) { over = true; voiceNow = null; setTimeout(res, 450); } };
      const f = VO[line];
      const say = () => {
        voiceNow = null; if (over || !voice || !f) return;
        spoken = false;
        const end = () => { if (!spoken) { spoken = true; audio.onended = audio.onerror = null; finish(); } };
        audio.onended = audio.onerror = end; audio.src = `fps/talk/voice/${f}.m4a`;
        audio.play().catch(end);
        setTimeout(end, 4000 + line.length * 260); // never wait forever on a stalled file
      };
      if (unlocked) say(); else voiceNow = say;
      const typer = setInterval(() => { i++; txt.textContent = line.slice(0, i); if (i >= line.length) { clearInterval(typer); doneTyping = true; setTimeout(finish, spoken ? 900 + line.length * 25 : 0); } }, 32);
      skip = () => { clearInterval(typer); txt.textContent = line; doneTyping = true; spoken = true; voiceNow = null; audio.pause(); audio.onended = audio.onerror = null; if (!over) { over = true; res(); } };
    });
  }
  async function sayAll(lines) { for (const l of lines) { if (!alive) return; await speak(l); } skip = null; }

  /* ---------------- menu ---------------- */
  let tab = 'ask';
  const asked = new Set();
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function opt(parent, label, main, fn, href) {
    const b = el(href ? 'a' : 'button', 'ta-opt' + (main ? ' main' : ''), label);
    if (href) b.href = href; else b.type = 'button';
    b.addEventListener('click', fn); parent.append(b); return b;
  }
  const sizeOpts = () => root.style.setProperty('--opts-h', opts.hidden ? '0px' : opts.offsetHeight + 'px');
  function menu(focus = true) {
    if (!alive) return;
    busy = false; card.hidden = true; opts.innerHTML = ''; opts.hidden = false;
    const tabs = el('div', 'ta-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '대화 방식');
    for (const [k, label] of [['ask', '물어보기'], ['act', '시켜 보기']]) {
      const t = el('button', 'ta-tab', label); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(tab === k));
      t.onclick = () => { if (tab !== k) { tab = k; menu(false); tabs.isConnected || opts.querySelector(`.ta-tab:nth-child(${k === 'ask' ? 1 : 2})`).focus({ preventScroll: true }); } };
      tabs.append(t);
    }
    const list = el('div', 'ta-list' + (tab === 'act' ? ' grid' : ''));
    if (tab === 'ask') for (const k of QUESTIONS) { const b = opt(list, A[k].q, false, () => run(k)); if (asked.has(k)) b.classList.add('seen'); }
    else for (const k of ACTIONS) opt(list, A[k].act, false, () => run(k));
    const form = el('form', 'ta-ask'), inp = el('input'), go = el('button', '', '묻기');
    inp.type = 'text'; inp.placeholder = '직접 물어보기'; inp.setAttribute('aria-label', '로봇에게 직접 물어보기'); inp.maxLength = 80; inp.enterKeyHint = 'send'; inp.autocomplete = 'off';
    go.type = 'submit';
    form.onsubmit = (e) => { e.preventDefault(); const q = inp.value.trim(); if (q) { inp.blur(); run(match(q)); } };
    form.append(inp, go); opts.append(tabs, list, form);
    sizeOpts();
    if (focus) list.querySelector('button').focus({ preventScroll: true });
  }
  function only(items) { // a short list of buttons, no tabs
    opts.innerHTML = ''; opts.hidden = false;
    const list = el('div', 'ta-list'); opts.append(list);
    const made = items.map(([label, main, fn, href]) => opt(list, label, main, fn, href)); sizeOpts(); made[0].focus({ preventScroll: true }); return made;
  }
  const quiet = () => { opts.hidden = true; card.hidden = true; sizeOpts(); };

  /* ---------------- answers and actions ---------------- */
  async function run(k) {
    if (busy || !alive) return; busy = true; quiet();
    if (QUESTIONS.includes(k)) asked.add(k);
    if (k === 'shake') return handshake();
    if (k === 'hi5') return highFive();
    if (k === 'turn') return turn();
    if (k === 'guide') return guide();
    if (k === 'contact') return contact();
    const a = A[k];
    if (a.card) setTimeout(() => { if (alive && busy) { card.innerHTML = CARD; card.hidden = false; } }, 900);
    await Promise.all([play(a.clip), sayAll(a.say)]);
    if (a.card) await wait(600);
    menu();
  }
  async function handshake() {
    await Promise.all([holdAt('shake', HAND_OUT), sayAll(['좋아요. 손을 내밀게요.'])]);
    sayBox.hidden = true;
    const [b] = only([['손 잡기', true, () => {}]]);
    await new Promise((res) => b.addEventListener('click', res, { once: true }));
    quiet(); root.classList.add('ta-shake');
    await resume('shake'); root.classList.remove('ta-shake');
    await Promise.all([play('bye'), sayAll(['반갑습니다. 손이 따뜻하네요.', '이야기를 더 나누고 싶으시면 커피챗을 제안해 주세요. 그가 기다리고 있어요.'])]);
    only([['커피챗 제안하기', true, (e) => { e.preventDefault(); close('#contact'); }, '#contact'], ['다른 것 해 보기', false, () => menu()]]);
  }
  async function highFive() {
    await Promise.all([holdAt('hi5', HI5_OUT), sayAll(['하이파이브! 손바닥을 맞춰 주세요.'])]);
    const [b] = only([['짝!', true, () => {}]]);
    await new Promise((res) => b.addEventListener('click', res, { once: true }));
    quiet(); const done = resume('hi5');
    setTimeout(() => { root.classList.add('ta-hit'); setTimeout(() => root.classList.remove('ta-hit'), 380); }, 200);
    await Promise.all([done, sayAll(['좋은 타이밍이에요!'])]);
    menu();
  }
  async function guide() {
    await Promise.all([play('guide'), sayAll(['프로필로 안내할게요. 이쪽입니다.'])]);
    close('#about');
  }
  async function contact() {
    await Promise.all([play('who'), sayAll(['그는 커피 한잔하며 이야기 나누는 걸 좋아해요.', '연락처로 바로 안내할까요?'])]);
    only([['연락처 보기', true, (e) => { e.preventDefault(); close('#contact'); }, '#contact'], ['다른 것 해 보기', false, () => menu()]]);
  }
  async function poke() {
    if (busy || !alive || cur !== V.idle) return; busy = true; quiet();
    await Promise.all([play('poke'), sayAll([POKES[Math.floor(Math.random() * POKES.length)]])]);
    menu(false);
  }

  /* ---------------- turn it around ---------------- */
  const orb = el('div', 'ta-orb'), img = el('img');
  img.alt = '휴머노이드 로봇을 사방에서 본 모습'; img.draggable = false; orb.append(img); orb.hidden = true; stage.after(orb);
  const frames = []; let orbLoaded = null, yi = 0, pi = ORBIT.start, spin = 0;
  const src = (p, y) => `fps/talk/orbit/p${p}_y${y}.webp`;
  function loadOrbit(progress) {
    if (orbLoaded) return orbLoaded;
    let n = 0; const total = ORBIT.yaw * ORBIT.pitch;
    // the starting row first, so turning sideways works while the rest arrives
    const order = [ORBIT.start, ...[...Array(ORBIT.pitch).keys()].filter((p) => p !== ORBIT.start)];
    orbLoaded = new Promise((res) => {
      for (const p of order) for (let y = 0; y < ORBIT.yaw; y++) {
        const im = new Image(); im.decoding = 'async'; (frames[p] ||= [])[y] = im;
        im.onload = im.onerror = () => { n++; progress(n / total); if (n === total) res(); };
        im.src = src(p, y);
      }
    });
    return orbLoaded;
  }
  const draw = () => { const f = frames[pi] && frames[pi][yi]; const s = f && f.complete && f.naturalWidth ? f.src : src(pi, yi); if (img.getAttribute('src') !== s) img.src = s; };
  let drag = null, ax = 0, ay = 0;
  orb.addEventListener('pointerdown', (e) => { cancelAnimationFrame(spin); drag = { x: e.clientX, y: e.clientY }; orb.setPointerCapture(e.pointerId); orb.classList.add('drag'); });
  orb.addEventListener('pointermove', (e) => {
    if (!drag) return;
    ax += e.clientX - drag.x; ay += e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
    const step = Math.max(8, Math.min(innerWidth, 1200) / 60), rowStep = 40; // a sixtieth of the width turns 10 degrees
    while (ax > step) { ax -= step; yi = (yi + ORBIT.yaw - 1) % ORBIT.yaw; }
    while (ax < -step) { ax += step; yi = (yi + 1) % ORBIT.yaw; }
    while (ay > rowStep && pi < ORBIT.pitch - 1) { ay -= rowStep; pi++; }
    while (ay < -rowStep && pi > 0) { ay += rowStep; pi--; }
    ay = Math.max(-rowStep, Math.min(rowStep, ay));
    draw();
  });
  const up = () => { drag = null; orb.classList.remove('drag'); };
  orb.addEventListener('pointerup', up); orb.addEventListener('pointercancel', up);
  function orbKey(e) {
    if (orb.hidden || e.target.closest('input')) return;
    const m = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!m) return; e.preventDefault(); cancelAnimationFrame(spin);
    yi = (yi + ORBIT.yaw + m[0]) % ORBIT.yaw; pi = Math.max(0, Math.min(ORBIT.pitch - 1, pi + m[1])); draw();
  }
  async function turn() {
    const said = sayAll(['끌어서 위아래, 좌우로 저를 돌려 보세요.']);
    load.hidden = false;
    await new Promise((r) => loadOrbit((f) => { load.textContent = `사방에서 본 모습을 불러오는 중 ${Math.round(f * 100)}%`; if (f >= 1 / ORBIT.pitch) r(); }).then(r));
    if (!alive) return;
    load.hidden = true; yi = 0; pi = ORBIT.start; draw();
    orb.hidden = false; stage.classList.add('off'); root.classList.add('ta-turning');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { // one slow lap so it is clear it turns
      const t0 = performance.now();
      const lap = (t) => { const k = Math.min(1, (t - t0) / 2800), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; yi = Math.round(e * ORBIT.yaw) % ORBIT.yaw; draw(); if (k < 1) spin = requestAnimationFrame(lap); };
      spin = requestAnimationFrame(lap);
    }
    await said; if (alive) await wait(1200); sayBox.hidden = true;
    only([['돌아가기', true, () => { cancelAnimationFrame(spin); orb.hidden = true; stage.classList.remove('off'); root.classList.remove('ta-turning'); show('idle'); menu(); }]]);
  }

  /* ---------------- input ---------------- */
  const onDown = (e) => {
    if (!unlocked && e.target !== voiceBtn) { // the first tap anywhere lets the voice in; on the stage it does only that
      wakeVoice(); if (!e.target.closest('button,a,input,form')) return;
    }
    if (e.target.closest('button,a,input,form,.ta-orb,.ta-card,.ta-opts')) return;
    if (skip) { skip(); return; }
    if (!e.target.closest('.ta-say')) poke();
  };
  root.addEventListener('pointerdown', onDown);
  const onKey = (e) => {
    if (e.key === 'Escape') return close();
    if (!unlocked && !e.repeat && e.key !== 'Tab') wakeVoice();
    orbKey(e);
    if ((e.key === ' ' || e.key === 'Enter') && skip && !e.target.closest('button,a,input')) { e.preventDefault(); skip(); }
  };
  addEventListener('keydown', onKey);
  const ro = new ResizeObserver(sizeOpts); ro.observe(opts);

  async function begin() {
    await ready(V.intro); if (!alive) return;
    load.hidden = true; stage.classList.add('on'); busy = true;
    const intro = play('intro');
    for (const n of CLIPS) if (V[n].preload !== 'auto') V[n].preload = 'auto';
    await wait(1900);
    await sayAll(['안녕하세요. 이승현의 포트폴리오를 안내하는 휴머노이드 로봇입니다.']);
    await intro;
    await sayAll(['궁금한 걸 묻거나 동작을 시켜 보세요. 저를 콕 눌러 봐도 돼요.']);
    menu();
  }
  begin();

  function close(to) {
    if (!alive) return; alive = false;
    audio.pause(); audio.onended = audio.onerror = null;
    cancelAnimationFrame(spin); ro.disconnect(); orb.remove(); root.classList.remove('ta-turning', 'ta-shake', 'ta-hit'); stage.classList.remove('off');
    opts.hidden = true; card.hidden = true; sayBox.hidden = true;
    for (const v of Object.values(V)) { v.pause(); v.removeAttribute('src'); v.load(); }
    removeEventListener('keydown', onKey); root.removeEventListener('pointerdown', onDown);
    root.dispatchEvent(new CustomEvent('ta-close', { detail: { to: typeof to === 'string' ? to : null } }));
  }
  root.querySelector('.ta-exit').onclick = () => close();
  window.__tk = {
    V, run, match, poke, audio, unlocked: () => unlocked, skip: () => skip && skip(),
    state: () => ({ clip: cur && CLIPS.find((n) => V[n] === cur), t: cur ? +cur.currentTime.toFixed(2) : 0, say: txt.textContent, busy, turning: !orb.hidden, view: [pi, yi],
      opts: opts.hidden ? [] : [...opts.querySelectorAll('.ta-opt,.ta-tab')].map((b) => b.textContent) }),
  };
  return close;
}
