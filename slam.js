/* A machining plant that only exists where the robot has scanned it. Raw WebGL points, no library. */
window.Slam = (canvas, opt) => {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

  /* ---------- the building, as points: x, y (up), z, kind (1 = route), station ---------- */
  const P = []; let st = -1;
  const pt = (x, y, z, j = .02, kind = 0) => P.push(x + (rnd() - .5) * j, Math.max(0, y + (rnd() - .5) * j), z + (rnd() - .5) * j, kind, st);
  const line = (a, b, n, j = .02) => { for (let i = 0; i < n; i++) { const k = (i + rnd()) / n; pt(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, j); } };
  // surface of a box standing at (x, y0, z) centre, d points per square metre
  const box = (x, y0, z, w, h, l, d, j = .02) => {
    const f = [[w * l, () => [rnd() * w, h, rnd() * l]], [w * h, () => [rnd() * w, rnd() * h, 0]], [w * h, () => [rnd() * w, rnd() * h, l]], [l * h, () => [0, rnd() * h, rnd() * l]], [l * h, () => [w, rnd() * h, rnd() * l]]];
    for (const [a, g] of f) for (let i = 0, n = Math.max(1, Math.round(a * d)); i < n; i++) { const p = g(); pt(x - w / 2 + p[0], y0 + p[1], z - l / 2 + p[2], j); }
  };
  const tube = (a, b, r, n) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, u = d.map((v) => v / L), s = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    let e = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]]; const m = Math.hypot(...e); e = e.map((v) => v / m);
    const g = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    for (let i = 0; i < n; i++) { const k = rnd(), t = rnd() * 6.2832, c = Math.cos(t) * r, q = Math.sin(t) * r; pt(a[0] + d[0] * k + e[0] * c + g[0] * q, a[1] + d[1] * k + e[1] * c + g[1] * q, a[2] + d[2] * k + e[2] * c + g[2] * q, .012); }
  };
  const ball = (c, r, n) => { for (let i = 0; i < n; i++) { const y = rnd() * 2 - 1, t = rnd() * 6.2832, q = Math.sqrt(1 - y * y); pt(c[0] + r * q * Math.cos(t), c[1] + r * y, c[2] + r * q * Math.sin(t), .012); } };
  const arm = (o, s, n) => { // six joints: base, shoulder, elbow, three at the wrist
    const J = [[0, 0, 0], [0, .42, 0], [.12, .62, 0], [-.42, 1.55, .1], [.5, 1.95, .12], [.86, 1.78, .12], [.9, 1.42, .12]].map((p) => [o[0] + p[0] * s, o[1] + p[1] * s, o[2] + p[2] * s]), R = [.2, .17, .13, .11, .09, .08];
    for (let i = 0; i < 6; i++) { tube(J[i], J[i + 1], R[i] * s, n); ball(J[i + 1], R[i] * s * 1.25, n * .4 | 0); }
    const e = J[6]; line(e, [e[0] - .12 * s, e[1] - .3 * s, e[2]], n * .2 | 0); line(e, [e[0] + .12 * s, e[1] - .3 * s, e[2]], n * .2 | 0);
  };
  const desk = (x, z, w = 2, l = .9, d = 130) => { box(x, .74, z, w, .05, l, d); for (const a of [-1, 1]) for (const b of [-1, 1]) line([x + a * (w / 2 - .06), 0, z + b * (l / 2 - .06)], [x + a * (w / 2 - .06), .74, z + b * (l / 2 - .06)], 26); };

  const X = 18, Z = 11, HT = 6.2;
  for (let i = 0; i < 9000; i++) pt((rnd() * 2 - 1) * X, 0, (rnd() * 2 - 1) * Z, .02);
  for (const z of [-Z, Z]) { for (let i = 0; i < 3400; i++) { const x = (rnd() * 2 - 1) * X, y = rnd() ** 1.3 * HT, w = ((x + X) % 4.5); if (!(y > 2.3 && y < 4.8 && w > .9 && w < 3.6)) pt(x, y, z, .03); } for (let k = 0; k < 8; k++) { const x = -X + k * 4.5 + .9; for (const y of [2.3, 4.8]) line([x, y, z], [x + 2.7, y, z], 90); for (const q of [0, 1.35, 2.7]) line([x + q, 2.3, z], [x + q, 4.8, z], 80); } }
  for (const x of [-X, X]) for (let i = 0; i < 2600; i++) { const z = (rnd() * 2 - 1) * Z, y = rnd() ** 1.2 * HT; if (!(Math.abs(z) < 2.4 && y < 4)) pt(x, y, z, .03); }
  for (let k = 0; k < 5; k++) { const x = -14 + k * 7; for (const z of [-10.6, 10.6]) box(x, 0, z, .34, HT, .34, 46); for (let s = 0; s < 10; s++) { const z = -11 + s * 2.2; line([x, HT, z], [x, HT, z + 2.2], 34); line([x, HT + .9, z], [x, HT + .9, z + 2.2], 30); line([x, HT, z], [x, HT + .9, z + 1.1], 18); line([x, HT + .9, z + 1.1], [x, HT, z + 2.2], 18); } }
  // two rows of CNC machines back to back, each with a door window, a panel and a signal light
  for (let i = 0; i < 6; i++) for (const q of [-1, 1]) { const x = -8 + i * 3.2, z = q * .8, f = q * 1.46; box(x, 0, z, 2.3, 1.5, 1.3, 46); for (const a of [-1.15, 1.15]) line([x + a, 0, f], [x + a, 1.5, f], 70, .008); for (const y of [.02, .62, 1.5]) line([x - 1.15, y, f], [x + 1.15, y, f], 110, .008); for (const a of [-.85, .35]) line([x + a, .66, f], [x + a, 1.36, f], 60, .006); for (const y of [.66, 1.36]) line([x - .85, y, f], [x + .35, y, f], 80, .006); tube([x - .25, 1.5, z], [x - .25, .95, z], .12, 150); box(x - .25, .68, z, .7, .06, .4, 420, .006); box(x - .25, .74, z, .24, .14, .2, 1500, .006); box(x + .78, .8, f, .34, .5, .05, 900, .006); tube([x + .95, 1.5, z], [x + .95, 1.95, z], .05, 90); }
  for (const x of [-15.6, 15.6]) for (let k = 0; k < 4; k++) { box(x, 0, -7 + k * 4.6, 1.6, 1.5, 2, 40); box(x, 1.5, -7 + k * 4.6, .7, .8, 1.1, 70); }

  /* stations, all seen from the loop */
  const R = { x: 11, z: 4.1 }; // half size of the loop the robot drives
  const S = [[-8.4, 1], [-8.4, -1], [0, -1], [8.4, -1], [8.4, 1], [0, 1]]; // x, side
  st = 0; { const z = 7.6; desk(-8.4, z, 2.6, 1, 200); for (const x of [-9.1, -8]) { box(x, 1.02, z + .1, 1, .6, .04, 900); line([x, .8, z + .1], [x, 1.02, z + .1], 30); } box(-7.4, .8, z - .1, .5, .02, .34, 900); line([-7.65, .82, z + .07], [-7.4, 1.1, z + .18], 30); box(-7.4, .82, z + .12, .5, .32, .02, 900); tube([-9.9, 0, z - .3], [-9.9, .22, z - .3], .24, 420); tube([-9.9, .22, z - .3], [-9.9, .32, z - .3], .09, 200); }
  st = 1; for (let k = 0; k < 3; k++) { const x = -11.2 + k * 2.8, z = -8.1; for (const a of [-1.2, 1.2]) for (const b of [-.5, .5]) line([x + a, 0, z + b], [x + a, 3.4, z + b], 130); for (let s = 0; s < 4; s++) { const y = .3 + s * .95; box(x, y, z, 2.4, .05, 1, 70); for (let b = 0; b < 3; b++) if (rnd() > .12) box(x - .78 + b * .78, y + .05, z, .64, .4 + rnd() * .28, .74, 120); } }
  st = 2; { const x = 0, z = -7.8, w = 2.3, l = 1.5, h = 2.9; for (const a of [-w, w]) { for (const b of [-l, l]) line([x + a, 0, z + b], [x + a, h, z + b], 170, .008); for (const y of [0, h]) line([x + a, y, z - l], [x + a, y, z + l], 190, .008); } for (const b of [-l, l]) for (const y of [0, h]) line([x - w, y, z + b], [x + w, y, z + b], 260, .008); for (let i = 1; i < 8; i++) line([x - w + i * w / 4, .02, z - l], [x - w + i * w / 4, .02, z + l], 80, .006); for (let i = 1; i < 5; i++) line([x - w, .02, z - l + i * l / 2.5], [x + w, .02, z - l + i * l / 2.5], 120, .006); arm([-.7, .02, z], .95, 190); const cage = (cx, cz, a, b, c) => { for (const u of [-a, a]) { for (const v of [-b, b]) line([cx + u, .12, cz + v], [cx + u, c, cz + v], 26, .006); for (const y of [.12, c]) line([cx + u, y, cz - b], [cx + u, y, cz + b], 40, .006); } for (const v of [-b, b]) for (const y of [.12, c]) line([cx - a, y, cz + v], [cx + a, y, cz + v], 60, .006); }; cage(1.2, z + .2, .5, .35, .46); }
  st = 3; { const x = 8.4, z = -7.5; box(x, 0, z, .9, .62, .9, 330); arm([x, .62, z], 1.35, 620); desk(x + 1.75, z + .1, 1.3, .9, 200); box(x + 1.5, .8, z + .1, .26, .16, .2, 2200, .006); box(x + 1.95, .8, z - .05, .2, .24, .2, 2200, .006); for (const a of [-1.6, 3]) line([x + a, 0, z + 1.5], [x + a, .9, z + 1.5], 60); line([x - 1.6, .9, z + 1.5], [x + 3, .9, z + 1.5], 170); }
  st = 4; { const x = 8.4, z = 7.2; box(x, 0, z, 3.4, .5, 1.9, 150); for (const s of [1, .62]) { const a = 1.5 * s, b = .8 * s; for (const v of [-b, b]) line([x - a, .51, z + v], [x + a, .51, z + v], 190, .01); for (const u of [-a, a]) line([x + u, .51, z - b], [x + u, .51, z + b], 110, .01); } for (const [a, b] of [[-1.2, -.6], [.3, -.62], [1.2, .35]]) { box(x + a, .56, z + b, .34, .2, .3, 2600, .006); tube([x + a, .76, z + b], [x + a, .86, z + b], .09, 170); for (const w of [-.18, .18]) tube([x + a - .02, .6, z + b + w], [x + a + .02, .6, z + b + w], .08, 60); } }
  st = 5; { const z = 7.4; desk(0, z, 2.4, 1, 190); for (const x of [-.55, .6]) { box(x, .79, z, .26, .08, .26, 900); arm([x, .86, z], .46, 260); } box(1.02, .79, z - .22, .12, .12, .12, 2600); box(.1, .79, z - .28, .12, .12, .12, 2600); box(-1, .79, z + .1, .12, .12, .12, 2600); }
  st = -1;
  // the route itself, left on the floor behind the robot
  const LEN = 4 * R.x + 4 * R.z, rc = 1.1;
  const spot = (s) => { s = ((s % LEN) + LEN) % LEN; const a = 2 * R.x, b = 2 * R.z; if (s < a) return [-R.x + s, -R.z, 0]; s -= a; if (s < b) return [R.x, -R.z + s, Math.PI / 2]; s -= b; if (s < a) return [R.x - s, R.z, Math.PI]; s -= a; return [-R.x, R.z - s, -Math.PI / 2]; };
  const where = (s) => { let x = 0, z = 0; for (let k = -6; k <= 6; k++) { const p = spot(s + k * rc / 3); x += p[0]; z += p[1]; } return [x / 13, z / 13]; };
  const routeFrom = P.length / 5; for (let i = 0; i < 620; i++) { const [x, z] = where(i / 620 * LEN); P.push(x, .02, z, 1, -1); }
  const stopAt = S.map(([x, side]) => side < 0 ? x + R.x : 2 * R.x + 2 * R.z + (R.x - x));

  const N = P.length / 5, pos = new Float32Array(P), seen = new Float32Array(N).fill(-1);
  /* the robot: body, light, a small arm and a monitor on top */
  const at = P.length; seed = 99; box(0, .1, 0, 1.25, .34, .86, 420, .006); for (const y of [.1, .44]) { for (const q of [-.43, .43]) line([-.625, y, q], [.625, y, q], 110, .004); for (const q of [-.625, .625]) line([q, y, -.43], [q, y, .43], 80, .004); } arm([-.2, .46, 0], .62, 420); box(.36, .72, 0, .05, .42, .7, 2600, .005); tube([.36, .46, 0], [.36, .72, 0], .03, 80); tube([.5, .46, .3], [.5, .6, .3], .07, 160);
  const bodyN = (P.length - at) / 5, body = new Float32Array(P.splice(at)); for (let i = 0; i < bodyN; i++) if (body[i * 5] > .6 && body[i * 5 + 1] > .24 && body[i * 5 + 1] < .36) body[i * 5 + 3] = 1;
  const beam = new Float32Array(90 * 5);

  /* ---------- gl ---------- */
  const VS = `attribute vec4 a;attribute float s,t;uniform mat4 vp;uniform vec4 m;uniform float now,sel,size,live;varying vec4 c;
void main(){vec3 p=a.xyz;if(live>.5){p=vec3(p.x*m.z-p.z*m.w+m.x,p.y,p.x*m.w+p.z*m.z+m.y);}
float age=live>.5?9.:now-t;gl_Position=vp*vec4(p,1.);float w=gl_Position.w;
if(live<.5&&(t<0.||age<0.)){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;c=vec4(0.);return;}
float f=1.-smoothstep(0.,1.5,age),on=step(abs(s-sel),.1)*step(-.5,s);
vec3 base=mix(vec3(.56,.60,.62),vec3(.80,.84,.85),clamp(p.y/4.5,0.,1.));base=mix(base,vec3(1.),on);
float fog=clamp(1.-(w-10.)/30.,.26,1.);float al=mix(.72,1.,on)*fog;
if(p.y<.05&&a.w<.5)al*=.62;
if(live>.5){base=vec3(.97);al=1.;}
if(a.w>.5){base=vec3(1.,.353,.165);al=1.;}
c=vec4(mix(base,vec3(1.,.353,.165),f),min(1.,al+f*.5));
gl_PointSize=clamp(size*(a.w>.5&&live<.5?2.1:1.+on*.25+f*.7)/w,1.,9.);}`;
  const FS = `precision mediump float;varying vec4 c;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(c.rgb*c.a,c.a);}`;
  const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const A = ['a', 's', 't'].map((n) => gl.getAttribLocation(pr, n)), U = {}; for (const n of ['vp', 'm', 'now', 'sel', 'size', 'live']) U[n] = gl.getUniformLocation(pr, n);
  const buf = (d, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, u); return b; };
  const bPos = buf(pos), bSeen = buf(seen, gl.DYNAMIC_DRAW), bBody = buf(body), bBeam = buf(beam, gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(12 / 255, 13 / 255, 14 / 255, 1);
  const bind = (b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(A[0]); gl.vertexAttribPointer(A[0], 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(A[1]); gl.vertexAttribPointer(A[1], 1, gl.FLOAT, false, 20, 16); };

  /* ---------- robot, scan, camera ---------- */
  let bot = { s: stopAt[0] + LEN * .5, x: 0, z: 0, a: 0 }, trip = null, sel = 0, spin = 0, last = 0, clock = 0, drag = 0, tilt = 0, held = null, wide = 1, cam = null, dirty = true;
  const place = () => { const [x, z] = where(bot.s), [u, v] = where(bot.s + .3 * (trip ? trip.dir : 1)); bot.x = x; bot.z = z; const want = Math.atan2(v - z, u - x); let d = want - bot.a; d = Math.atan2(Math.sin(d), Math.cos(d)); bot.a += trip ? d * .25 : 0; };
  place(); bot.a = Math.PI;
  const RANGE = 8.5;
  function scan(step) {
    let lo = N, hi = 0; const a0 = spin, a1 = step;
    for (let i = 0, k = 0; i < N; i++, k += 5) {
      if (seen[i] >= 0) continue; const dx = pos[k] - bot.x, dz = pos[k + 2] - bot.z, d = dx * dx + dz * dz;
      if (i >= routeFrom) { if (d < .2) { seen[i] = clock; lo = Math.min(lo, i); hi = i; } continue; }
      if (d > RANGE * RANGE) continue; let q = (Math.atan2(dz, dx) - a0) % 6.2832; if (q < 0) q += 6.2832;
      if (q < a1) { seen[i] = clock + Math.sqrt(d) * .035; lo = Math.min(lo, i); hi = i; }
    }
    if (hi >= lo && lo < N) { gl.bindBuffer(gl.ARRAY_BUFFER, bSeen); gl.bufferSubData(gl.ARRAY_BUFFER, lo * 4, seen.subarray(lo, hi + 1)); }
    spin = (spin + step) % 6.2832;
  }
  function all() { seen.fill(0); gl.bindBuffer(gl.ARRAY_BUFFER, bSeen); gl.bufferData(gl.ARRAY_BUFFER, seen, gl.DYNAMIC_DRAW); clock = 9; }
  function go(i) {
    sel = i; dirty = true; let d = ((stopAt[i] - bot.s) % LEN + LEN) % LEN, dir = 1; if (d > LEN / 2) { d = LEN - d; dir = -1; }
    if (opt.still) { bot.s = stopAt[i]; place(); bot.a = S[i][1] < 0 ? 0 : Math.PI; cam = null; return draw(); }
    if (d > .05) trip = { from: bot.s, d, dir, t: 0, T: clamp(d / 7, .9, 4.2) };
  }
  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
    // look over the sewing lines at the station; further back while driving
    const asp = w / h, side = S[sel][1], far = (asp < 1 ? 1.5 : 1.12) * (1 + wide * .75), goal = [trip ? bot.x * .75 + S[sel][0] * .25 : S[sel][0] + (asp > 1.2 ? .3 : 0), 1 + wide * .4, trip ? bot.z * .7 : side * 6.6, side < 0 ? 0 : Math.PI];
    if (!cam) cam = goal.slice(); const k = opt.still ? 1 : .045; for (let i = 0; i < 3; i++) cam[i] += (goal[i] - cam[i]) * k; { let q = goal[3] - cam[3]; q = Math.atan2(Math.sin(q), Math.cos(q)); cam[3] += q * k; }
    const yaw = cam[3] + drag + (opt.still ? .3 : .3 + Math.sin(clock * .16) * .14), pit = clamp(.4 + wide * .16 + tilt, .12, 1.3), r = 7.4 * far;
    const ex = cam[0] + Math.sin(yaw) * Math.cos(pit) * r, ey = cam[1] + Math.sin(pit) * r, ez = cam[2] + Math.cos(yaw) * Math.cos(pit) * r;
    const f = [cam[0] - ex, cam[1] - ey, cam[2] - ez], fl = Math.hypot(...f); f.forEach((v, i) => { f[i] = v / fl; });
    const rl = Math.hypot(f[0], f[2]), rx = -f[2] / rl, rz = f[0] / rl, ux = -rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1];
    const F = 1 / Math.tan(.42), n = .2, z2 = 80, A1 = F / asp, c = (z2 + n) / (n - z2), e = 2 * z2 * n / (n - z2), tx = -(rx * ex + rz * ez), ty = -(ux * ex + uy * ey + uz * ez), tz = f[0] * ex + f[1] * ey + f[2] * ez;
    gl.uniformMatrix4fv(U.vp, false, [A1 * rx, F * ux, -c * f[0], f[0], 0, F * uy, -c * f[1], f[1], A1 * rz, F * uz, -c * f[2], f[2], A1 * tx, F * ty, c * tz + e, -tz]);
    gl.uniform1f(U.now, clock); gl.uniform1f(U.sel, trip ? -9 : sel); gl.uniform1f(U.size, h * d * .024); gl.uniform4f(U.m, bot.x, bot.z, Math.cos(bot.a), Math.sin(bot.a));
    gl.uniform1f(U.live, 0); bind(bPos); gl.bindBuffer(gl.ARRAY_BUFFER, bSeen); gl.enableVertexAttribArray(A[2]); gl.vertexAttribPointer(A[2], 1, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, N);
    gl.disableVertexAttribArray(A[2]); gl.vertexAttrib1f(A[2], 0); gl.uniform1f(U.live, 1); bind(bBody); gl.drawArrays(gl.POINTS, 0, bodyN);
    if (!opt.still) { for (let i = 0; i < 90; i++) { const q = i / 90 * RANGE; beam.set([Math.cos(spin - bot.a) * q, .5, Math.sin(spin - bot.a) * q, 1, -1], i * 5); } gl.bindBuffer(gl.ARRAY_BUFFER, bBeam); gl.bufferSubData(gl.ARRAY_BUFFER, 0, beam); bind(bBeam); gl.uniform1f(U.size, h * d * .011); gl.drawArrays(gl.POINTS, 0, 90); }
  }
  function tick(now) {
    const dt = clamp((now - (last || now)) / 1000, 0, .05); last = now; clock += dt;
    if (trip) { trip.t += dt; const k = clamp(trip.t / trip.T); bot.s = trip.from + trip.dir * trip.d * ease(k); place(); if (k >= 1) trip = null; }
    wide += ((trip ? 1 : 0) - wide) * .035; if (!held) { drag *= .985; tilt *= .985; }
    scan(dt * 7.5); draw();
  }
  canvas.addEventListener('pointerdown', (e) => { held = [e.clientX, e.clientY, drag, tilt]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!held) return; drag = held[2] - (e.clientX - held[0]) * .006; tilt = clamp(held[3] + (e.clientY - held[1]) * .004, -.25, .8); if (opt.still) draw(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { held = null; });
  if (opt.still) all();
  return { go, tick, draw, count: N, get busy() { return !!trip; } };
};
