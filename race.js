// ---- 羊のレース：羊飼いダビデと走る ----  みんなのサイトと運営ページの両方で使います
// myLook = 自分の羊の見た目を返す関数
function makeRace(myLook) {
const $ = id => document.getElementById(id);
// ダビデが群れについて走り、しし・くまを石投げで追いはらいます（サムエル記上17章）
const cv = $('cv'), cx = cv.getContext('2d'); let R = null, raf = 0, stopped = false;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = '#46304f';
const pic = (l, bare) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sheep(l, { bare: 1, data: DATA }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" ')); return im; };
// レースのキャンバスは外の画像ファイルを読めないため、先に埋めこみ用へ変換しておきます
const DATA = {};
for (const f of new Set([...ART.sheep, ...Object.values(ART.hat), ...Object.values(ART.wear)].filter(Boolean))) fetch(f).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const d = new FileReader(); d.onload = () => DATA[f] = d.result; d.readAsDataURL(b); }).catch(() => {});

// ダビデと動物の絵（Geminiで作成）。ダビデは右向き、動物は左向き。レースを開いたときに読みこみます
const art = {}, img = n => art[n] ||= Object.assign(new Image(), { onload: () => R && !R.on && paint(), src: `assets/${n}.webp` });
const DV = { run: ['david_run1', 'david_run2'], start: 'david_start', sling: 'david_sling', harp: 'david_harp', hug: 'david_hug' }, BEAST = { L: 'beast_lion', B: 'beast_bear' };

// レースのあとの、ダビデのことば（口語訳。bible.com の口語訳で確認）  w: いつ選ぶか  win=1位 beast=動物が出た trip=ころんだ any=いつでも
const WORDS = [
  ['ししのつめ、くまのつめからわたしを救い出された主は、またわたしを、このペリシテびとの手から救い出されるでしょう。', 'サムエル記上17:37', 'beast'],
  ['主はわたしの牧者であって、わたしには乏しいことがない。', '詩篇23:1', 'any'],
  ['主はわたしを緑の牧場に伏させ、いこいのみぎわに伴われる。', '詩篇23:2', 'any'],
  ['主はわたしの魂をいきかえらせ、み名のためにわたしを正しい道に導かれる。', '詩篇23:3', 'trip'],
  ['たといわたしは死の陰の谷を歩むとも、わざわいを恐れません。あなたがわたしと共におられるからです。', '詩篇23:4', 'beast'],
  ['主はわたしの光、わたしの救だ、わたしはだれを恐れよう。', '詩篇27:1', 'beast'],
  ['わたしは常に主をわたしの前に置く。主がわたしの右にいますゆえ、わたしは動かされることはない。', '詩篇16:8', 'trip'],
  ['わが力なる主よ、わたしはあなたを愛します。', '詩篇18:1', 'win'],
  ['わがたましいよ、主をほめよ。そのすべてのめぐみを心にとめよ。', '詩篇103:2', 'win']
];
const word = document.createElement('div'); word.id = 'davidWord'; word.hidden = true; word.setAttribute('role', 'status'); $('go').parentNode.after(word);
document.head.insertAdjacentHTML('beforeend', '<style>#davidWord{display:flex;gap:14px;align-items:center;background:#fff8e2;border:3px solid #46304f;border-radius:20px;padding:14px}#davidWord[hidden]{display:none}#davidWord span{flex:none;width:92px;height:92px;border-radius:50%;border:3px solid #46304f;background:#bfe6ff url(assets/david_face.webp) 50% 4px/82px auto no-repeat}#davidWord p{margin:0;color:#46304f;font-weight:800;line-height:1.75;font-size:16px;text-wrap:pretty}#davidWord p+p{font-size:13px;margin-top:4px;opacity:.8}@media (prefers-reduced-motion:no-preference){#davidWord{animation:dw .5s cubic-bezier(.2,1.5,.4,1)}@keyframes dw{from{transform:scale(.85);opacity:0}}}</style>');
function speak(pos) {
  const on = { any: 1, beast: 1, win: pos === 1, trip: R.fell }, last = store.get('word', ''), L = WORDS.filter(w => on[w[2]] && w[1] !== last);
  // 1位・ころんだ時のことばは、少し選ばれやすくします
  const pool = L.flatMap(w => w[2] === 'win' || w[2] === 'trip' ? [w, w] : [w]), [t, src] = pool[Math.floor(Math.random() * pool.length)];
  store.set('word', src); word.innerHTML = `<span role="img" aria-label="ダビデ"></span><div><p>「${t}」</p><p>ダビデのことば　${src}（口語訳）</p></div>`; word.hidden = false; word.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
}

// 効果音（ファイルなし。たてごと風の音をその場で作ります）
let ac = null, mute = store.get('mute', 0);
function note(f, at = 0, d = .3, v = .12, type = 'triangle', to = 0) {
  if (mute || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .03);
}
const SND = {
  jump: () => note(330, 0, .16, .09, 'sine', 620), land: () => note(120, 0, .09, .1, 'sine', 70), trip: () => note(210, 0, .28, .1, 'square', 90),
  stone: () => { note(880, 0, .12, .08); note(1320, .05, .16, .07); }, harp: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * .06, .5, .1)),
  sling: () => note(300, 0, .22, .06, 'sawtooth', 1200), hit: () => { note(160, 0, .2, .16, 'square', 60); note(990, .04, .2, .07); },
  count: () => note(440, 0, .15, .1), go: () => note(880, 0, .4, .12), goal: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * .1, .6, .12))
};
const muteT = () => { $('mute').textContent = mute ? '音 なし' : '音 あり'; $('mute').setAttribute('aria-pressed', !mute); };
$('mute').onclick = () => { mute = mute ? 0 : 1; store.set('mute', mute); muteT(); if (!mute) { ac ||= new (window.AudioContext || window.webkitAudioContext)(); SND.stone(); } }; muteT();

// コース。f=さく h=たてごと s=なめらかな石 L=しし B=くま
const GOAL = 5200, TOP = 138, LANE = 58, COURSE = [...'fssfhLfshfsBfs'], VY = -500, GR = 1500;
const say = (t, s = 1.4) => { R.say = t; R.sayT = s; };
const pop = (x, y, t, c = '#fff') => R.pops.push({ x, y, t, c, a: 1 });
function puff(x, y, n, c = '#fff', v = 60) { if (!calm) for (let i = 0; i < n; i++) R.fx.push({ x, y, vx: (Math.random() - .7) * v * 2, vy: -Math.random() * v, r: 3 + Math.random() * 5, c, a: 1, g: 60 }); }
function setup() {
  cancelAnimationFrame(raf);
  const names = [['モコ', { lv: 2, hat: 'home' }], ['メル', { lv: 1, hat: 'tell' }], ['ムー', { lv: 3, hat: 'song' }]];
  const mk = (name, look, me, lane) => ({ name, me, lane, x: 0, y: 0, vy: 0, v: 0, boost: 0, trip: 0, sq: 0, im: pic(look), done: 0, skill: .8 + Math.random() * .18,
    things: COURSE.map((t, i) => ({ x: 560 + i * 325 + Math.random() * 30 + (me ? 0 : lane * 34 - 60), t, off: 0 })) });   // 4ひきとも同じならび
  R = { t: 0, on: false, last: 0, n: 3, fx: [], pops: [], shots: [], stones: 0, got: 0, saved: 0, fell: 0, pose: 'start', poseT: 0, say: '', sayT: 0, shake: 0, want: 0, conf: [], sheep: [mk(names[0][0], names[0][1], 0, 0), mk(names[1][0], names[1][1], 0, 1), mk(names[2][0], names[2][1], 0, 2), mk('', myLook(), true, 3)] };
  R.sheep.forEach(s => s.im.onload = () => { if (R && !R.on) paint(); }); paint();
}
const ground = s => TOP + s.lane * LANE + 46;
const jump = s => { if (s.y >= 0 && !s.trip) { s.vy = VY; s.sq = -.9; s.y = -.01; if (s.me) { SND.jump(); puff(s.x - 10, ground(s), 5, '#e9ffd2'); } return true; } };
const pose = (p, t) => { R.pose = p; R.poseT = t; };
function hitThing(s, o) {
  if (o.t === 'h') { o.off = 1; s.boost = 1.4; if (s.me) { SND.harp(); pose('harp', 1.4); pop(s.x, ground(s) - 84, '♪ はやい！', '#ffd23f'); for (let i = 0; i < 5; i++) R.fx.push({ x: s.x - 60 + i * 24, y: ground(s) - 40 - i * 9, vx: 60, vy: -40 - i * 8, r: 0, n: '♪♫'[i % 2], c: '#fff', a: 1.4, g: -10 }); } }
  else if (o.t === 's') { if (s.y < -10) { o.off = 1; if (!s.me) return; R.stones++; R.got++; SND.stone(); pop(o.x, ground(s) - 78, `石 ${R.got}/5`); puff(o.x, ground(s) - 48, 6, '#fff6c9', 50); } }
  else if (o.t === 'f' && s.y > -12) { o.off = 1; s.trip = .5; s.boost = 0; if (s.me) { R.fell++; SND.trip(); R.shake = .3; puff(s.x + 14, ground(s), 9, '#e6cfae'); pop(s.x, ground(s) - 80, 'わっ！'); } }
  else if ((o.t === 'L' || o.t === 'B') && !o.hit && s.y > -26) { o.off = 1; o.hit = 2; s.trip = .8; s.boost = 0; puff(s.x + 20, ground(s) - 20, 12, '#e6cfae'); pop(s.x, ground(s) - 84, 'メェ〜！'); if (s.me) { R.fell++; SND.trip(); R.shake = .4; say('だいじょうぶか！'); } }
}
function tick(ms) {
  const dt = Math.min(.04, (ms - (R.last || ms)) / 1000); R.last = ms; R.t += dt;
  const me = R.sheep[3], racing = R.t > 3, n = Math.ceil(3 - R.t);
  if (R.t < 3 && n !== R.n || R.t === dt) { R.n = n; SND.count(); } if (racing && !R.go) { R.go = 1; SND.go(); say('さあ、行こう！'); }
  if (racing) for (const s of R.sheep) {
    if (s.done) { s.x += Math.max(0, Math.min(160, (GOAL + 46 + s.lane * 9 - s.x) * 4)) * dt; continue; }
    const near = s.me ? 0 : Math.max(-28, Math.min(28, (me.x - s.x) * .12)), goal = s.trip > 0 ? 60 : s.boost > 0 ? 335 : 228 + near;
    s.v += (goal - s.v) * Math.min(1, dt * 5); s.x += s.v * dt; s.boost -= dt; s.trip = Math.max(0, s.trip - dt);
    const air = s.y < 0; s.vy += GR * dt; s.y = Math.min(0, s.y + s.vy * dt);
    if (s.y === 0) { s.vy = 0; if (air) { s.sq = 1; puff(s.x, ground(s), s.me ? 7 : 3, '#f3ffe2', 45); if (s.me) SND.land(); } }
    s.sq -= s.sq * Math.min(1, dt * 11);
    if (s.me && R.want > 0) { R.want -= dt; if (jump(s)) R.want = 0; }                // 少し早く押しても、着地してすぐ跳びます
    if (!calm && s.y === 0 && Math.random() < (s.boost > 0 ? 22 : 5) * dt) puff(s.x - 26, ground(s), 1, s.boost > 0 ? '#ffe98a' : '#e4f7c8', 30);
    for (const o of s.things) {
      const d = o.x - s.x;
      if (!s.me && !o.off && o.t !== 'h' && !o.ai && d < (o.t === 's' ? 40 : 84) && d > 0) { o.ai = 1; if (Math.random() < s.skill) jump(s); }
      if (s.me && (o.t === 'L' || o.t === 'B') && !o.off) {
        if (d < 430 && !o.roar) { o.roar = 1; say(R.stones ? (o.t === 'L' ? 'ライオンだ！' : 'くまだ！') : '跳んで、よけて！'); pose('sling', .9); }
        if (d < 300 && R.stones && !o.shot) { o.shot = 1; R.stones--; SND.sling(); pose('sling', .8); R.shots.push({ o, k: 0 }); }
      }
      if (!o.off && Math.abs(d) < (o.t === 's' ? 32 : o.t === 'f' ? 13 : o.t === 'h' ? 24 : 18)) hitThing(s, o);
    }
    if (s.x >= GOAL) { s.done = R.t + (GOAL - s.x) / s.v; if (s.me) { SND.goal(); say('よくがんばった！', 9); if (!calm) for (let i = 0; i < 90; i++) R.conf.push({ x: Math.random(), y: -Math.random() * 1.1, v: .35 + Math.random() * .4, s: 5 + Math.random() * 6, r: Math.random() * 6, c: ['#ff6f91', '#ffd23f', '#6ec6ff', '#7ed957', '#b78bff', '#fff'][i % 6] }); } }
  }
  for (const h of R.shots) { h.k += dt * 2.6; if (h.k >= 1 && !h.end) { h.end = 1; h.o.off = 1; h.o.hit = 1; R.saved++; SND.hit(); R.shake = .18; me.boost = Math.max(me.boost, .9); pop(h.o.x, ground(me) - 90, '命中！', '#ffd23f'); puff(h.o.x, ground(me) - 34, 12, '#ffe98a', 90); } }
  R.shots = R.shots.filter(h => !h.end);
  for (const o of me.things) if (o.hit === 1) o.run = (o.run || 0) + 520 * dt;
  for (const f of R.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; f.a -= dt * 2; } R.fx = R.fx.filter(f => f.a > 0);
  for (const p of R.pops) { p.y -= 34 * dt; p.a -= dt * 1.1; } R.pops = R.pops.filter(p => p.a > 0);
  for (const c of R.conf) { c.y += c.v * dt; c.r += dt * 5; }
  R.sayT -= dt; R.poseT -= dt; R.shake = Math.max(0, R.shake - dt);
  paint(); if (me.done && R.t > me.done + 2) return finish();
  raf = requestAnimationFrame(tick);
}
const rr = (x, y, w, h, r) => { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); };
const txt = (t, x, y, px, c = '#fff', f = '800 {}px "M PLUS Rounded 1c",sans-serif', lw = 5) => { cx.font = f.replace('{}', px); cx.lineJoin = 'round'; cx.lineWidth = lw; cx.strokeStyle = INK; cx.fillStyle = c; cx.strokeText(t, x, y); cx.fillText(t, x, y); };
const POP = '{}px "Mochiy Pop One",sans-serif', has = i => i.complete && i.naturalWidth;
function paint() {
  const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1; if (!w || !R) return;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const me = R.sheep[3], T = R.t, sk = calm ? 0 : R.shake * 14; cx.setTransform(r, 0, 0, r, (Math.sin(T * 90) * sk) * r, (Math.cos(T * 70) * sk * .6) * r);
  const cam = me.x - w * .28, wrap = (v, m) => (v % m + m) % m;
  // 空・太陽・雲・山・丘
  let g = cx.createLinearGradient(0, 0, 0, TOP); g.addColorStop(0, '#7ccdf5'); g.addColorStop(1, '#e8f8ff'); cx.fillStyle = g; cx.fillRect(-10, -10, w + 20, TOP + 20);
  cx.fillStyle = '#fff3b0'; cx.beginPath(); cx.arc(w * .84, 52, 20, 0, 7); cx.fill();
  cx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const x = wrap(i * 230 - cam * .1 - T * 5, 920) - 100, y = 46 + i % 2 * 15; cx.beginPath(); cx.arc(x, y, 12, 0, 7); cx.arc(x + 17, y - 7, 16, 0, 7); cx.arc(x + 35, y, 12, 0, 7); cx.fill(); }
  cx.fillStyle = '#a9c9dd'; for (let i = 0; i < 6; i++) { const x = wrap(i * 210 - cam * .16, 1260) - 210; cx.beginPath(); cx.moveTo(x, TOP); cx.lineTo(x + 80, 72 + i % 3 * 12); cx.lineTo(x + 175, TOP); cx.fill(); }
  cx.fillStyle = '#a8dd80'; for (let i = 0; i < 6; i++) { const x = wrap(i * 260 - cam * .36, 1560) - 260; cx.beginPath(); cx.ellipse(x, TOP + 4, 180, 36, 0, 0, 7); cx.fill(); }
  cx.fillStyle = '#5f9f45'; for (let i = 0; i < 7; i++) { const x = wrap(i * 190 - cam * .55, 1330) - 60; cx.fillStyle = '#8a6239'; cx.fillRect(x - 3, TOP - 16, 6, 18); cx.fillStyle = '#6fb04e'; cx.beginPath(); cx.arc(x, TOP - 26, 14, 0, 7); cx.arc(x - 10, TOP - 18, 10, 0, 7); cx.arc(x + 11, TOP - 18, 10, 0, 7); cx.fill(); }
  // 草原
  for (let i = 0; i < 4; i++) { cx.fillStyle = i % 2 ? '#7cc955' : '#8bd663'; cx.fillRect(-10, TOP + i * LANE, w + 20, LANE + 1); }
  cx.fillStyle = '#7cc955'; cx.fillRect(-10, TOP + 4 * LANE, w + 20, h);
  for (let i = 0; i < 26; i++) { const x = wrap(i * 83 - cam, 2158) - 40, y = TOP + (i * 37 % 232) + 6; if (x > w + 10) continue; if (i % 3) { cx.strokeStyle = '#5da83c'; cx.lineWidth = 2; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 3, y - 7); cx.moveTo(x + 3, y); cx.lineTo(x + 4, y - 9); cx.stroke(); } else { cx.fillStyle = i % 2 ? '#fff' : '#ffb3cb'; for (let k = 0; k < 5; k++) { cx.beginPath(); cx.arc(x + Math.cos(k * 1.26) * 3.2, y + Math.sin(k * 1.26) * 3.2, 2.3, 0, 7); cx.fill(); } cx.fillStyle = '#ffd23f'; cx.beginPath(); cx.arc(x, y, 1.9, 0, 7); cx.fill(); } }
  const gx = GOAL - cam; if (gx < w + 60) for (let y = 0; y < 15; y++) for (let k = 0; k < 2; k++) { cx.fillStyle = (y + k) % 2 ? INK : '#fff'; cx.fillRect(gx + 18 + k * 13, TOP + 2 + y * 15.4, 13, 15.5); }
  // ダビデ。走っているあいだは丘の上をついてきて、ゴールでは羊を迎えます
  const end = me.done, dx = end ? Math.max(w * .6, gx + 70) : w * .57 + Math.sin(T * .9) * 14, moving = R.on && T > 3 && !end, p = end ? DV.hug : !moving ? DV.start : R.poseT > 0 ? DV[R.pose] : DV.run[Math.floor(T * 7) % 2], bob = moving ? Math.abs(Math.sin(T * 7 * Math.PI / 2)) * 5 : end && !calm ? Math.abs(Math.sin(T * 7)) * 7 : 0, ds = .36, dy = TOP + 9, dp = img(p);
  const hx = Math.min(dx, w - 44);
  cx.fillStyle = INK + '30'; cx.beginPath(); cx.ellipse(hx, dy - 2, 20, 4, 0, 0, 7); cx.fill(); if (has(dp)) cx.drawImage(dp, hx - 160 * ds, dy - 296 * ds - bob, 320 * ds, 300 * ds);
  // 羊・さく・動物
  R.sheep.forEach((s, i) => {
    const y = ground(s);
    for (const o of s.things) {
      const x = o.x - cam + (o.run || 0); if (x < -70 || x > w + 70) continue;
      if (o.t === 'f') { cx.save(); cx.translate(x, y); if (o.off) cx.rotate(1.2); cx.lineWidth = 2.5; cx.strokeStyle = INK; for (const [a, b, c, d, f] of [[-10, -28, 6, 30, '#a86b35'], [5, -28, 6, 30, '#a86b35'], [-16, -23, 32, 7, '#fff'], [-16, -12, 32, 7, '#fff']]) { cx.fillStyle = f; rr(a, b, c, d, 2); cx.fill(); cx.stroke(); } cx.restore(); }
      else if (o.t === 'h' && !o.off) { const b = Math.sin(T * 5 + o.x) * 3; cx.fillStyle = '#fff8c8aa'; cx.beginPath(); cx.arc(x, y - 22 + b, 20, 0, 7); cx.fill(); cx.save(); cx.translate(x - 111 * .75, y - 86 * .75 - 22 + b); cx.scale(.75, .75); cx.fillStyle = '#ffd23f'; cx.strokeStyle = INK; cx.lineWidth = 3.4; const q = new Path2D('M96 104q22 6 30-6q-12-10-8-32q-10 3-20-2q6 22-2 40Z'); cx.fill(q); cx.stroke(q); cx.lineWidth = 2; cx.stroke(new Path2D('M103 98V70M110 99V73M117 98V78')); cx.restore(); }
      else if (o.t === 's' && !o.off) { const b = Math.sin(T * 5 + o.x) * 3; cx.fillStyle = '#ffffff99'; cx.beginPath(); cx.arc(x, y - 58 + b, 15, 0, 7); cx.fill(); cx.fillStyle = '#c9cedb'; cx.strokeStyle = INK; cx.lineWidth = 2.6; cx.beginPath(); cx.ellipse(x, y - 58 + b, 10, 8, -.2, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(x - 3, y - 61 + b, 3.4, 2, -.4, 0, 7); cx.fill(); }
      else if (o.t === 'L' || o.t === 'B') { const im = img(BEAST[o.t]), bh = 68 * (im.naturalHeight / im.naturalWidth || .8), fl = o.hit === 1, b = fl ? Math.abs(Math.sin(T * 20)) * 8 : Math.abs(Math.sin(T * 6)) * 3; cx.fillStyle = INK + '30'; cx.beginPath(); cx.ellipse(x, y, 25, 5, 0, 0, 7); cx.fill(); if (has(im)) { cx.save(); cx.translate(x, y - b); if (fl) cx.scale(-1, 1); cx.drawImage(im, -34, 3 - bh, 68, bh); cx.restore(); } }
    }
    const x = s.x - cam, run = R.on && T > 3 && s.y === 0 && !(s.done && s.v < 5) ? Math.abs(Math.sin(s.x / 26)) * 7 : 0, q = calm ? 0 : s.sq, m = Math.max(.45, 1 + s.y / 110);
    if (s.boost > 0 && !calm) { cx.strokeStyle = '#ffffffcc'; cx.lineWidth = 3; cx.lineCap = 'round'; for (let k = 0; k < 5; k++) { const z = wrap(k * 37 - T * 420, 150); cx.beginPath(); cx.moveTo(x - 40 - z * .6, y - 10 - k * 11); cx.lineTo(x - 66 - z * .6, y - 10 - k * 11); cx.stroke(); } }
    cx.fillStyle = INK + '33'; cx.beginPath(); cx.ellipse(x, y, 25 * m, 5 * m, 0, 0, 7); cx.fill();
    cx.save(); cx.translate(x, y + s.y - run); cx.rotate(s.trip ? .35 : s.y < 0 ? Math.max(-.22, Math.min(.18, s.vy / 1900)) : Math.sin(s.x / 26) * .07); cx.scale(1 + q * .2, 1 - q * .2);
    if (has(s.im)) cx.drawImage(s.im, -43, -77, 86, 86); cx.restore();
    cx.textAlign = 'right'; cx.font = '800 13px "M PLUS Rounded 1c",sans-serif'; cx.lineWidth = 4; cx.lineJoin = 'round'; cx.strokeStyle = '#fff'; cx.fillStyle = s.me ? '#c5321a' : INK; const nm = s.me ? 'わたし' : s.name; cx.strokeText(nm, x - 37, y - 16); cx.fillText(nm, x - 37, y - 16);
  });
  for (const f of R.fx) { cx.globalAlpha = Math.min(1, f.a); if (f.n) { cx.textAlign = 'center'; txt(f.n, f.x - cam, f.y, 22, '#ffd23f', POP, 4); } else { cx.fillStyle = f.c; cx.beginPath(); cx.arc(f.x - cam, f.y, f.r * (1.5 - f.a * .5), 0, 7); cx.fill(); } } cx.globalAlpha = 1;
  for (const z of R.shots) { const sx = hx + 30, sy = dy - 78, ex = z.o.x - cam, ey = ground(me) - 34, k = z.k, x = sx + (ex - sx) * k, y = sy + (ey - sy) * k - Math.sin(k * Math.PI) * 34; cx.strokeStyle = '#ffffffb0'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(x - (ex - sx) * .12, y - (ey - sy) * .12 + 3); cx.lineTo(x, y); cx.stroke(); cx.fillStyle = '#c9cedb'; cx.strokeStyle = INK; cx.lineWidth = 2.6; cx.beginPath(); cx.arc(x, y, 7, 0, 7); cx.fill(); cx.stroke(); }
  cx.textAlign = 'center'; for (const z of R.pops) { cx.globalAlpha = Math.min(1, z.a * 1.6); txt(z.t, z.x - cam, z.y, 19, z.c, POP); } cx.globalAlpha = 1;
  // ふきだし
  if (R.sayT > 0 && R.say) { cx.font = '800 14px "M PLUS Rounded 1c",sans-serif'; const tw = cx.measureText(R.say).width + 22, bx = Math.max(8, Math.min(w - tw - 8, hx - tw - 26)), by = 58; cx.fillStyle = '#fff'; cx.strokeStyle = INK; cx.lineWidth = 2.6; rr(bx, by, tw, 28, 13); cx.fill(); cx.stroke(); cx.beginPath(); cx.moveTo(bx + tw - 3, by + 9); cx.lineTo(bx + tw + 11, by + 15); cx.lineTo(bx + tw - 3, by + 20); cx.fill(); cx.stroke(); cx.fillRect(bx + tw - 6, by + 10, 4, 9); cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(R.say, bx + tw / 2, by + 19); }
  // 進みぐあい・順位・石
  cx.fillStyle = '#fff'; rr(14, 11, w - 28, 10, 5); cx.fill(); cx.strokeStyle = INK; cx.lineWidth = 2; cx.stroke(); R.sheep.forEach(s => { cx.fillStyle = s.me ? '#e8492f' : '#b9a9c0'; cx.beginPath(); cx.arc(20 + (w - 40) * Math.min(1, s.x / GOAL), 16, s.me ? 9 : 6, 0, 7); cx.fill(); cx.stroke(); });
  if (R.on && T > 3) { const pos = end ? 1 + R.sheep.filter(s => !s.me && s.done && s.done < me.done).length : 1 + R.sheep.filter(s => !s.me && s.x > me.x).length; cx.textAlign = 'left'; txt(pos + '位', 14, 50, 24, pos === 1 ? '#ffd23f' : '#fff', POP, 6); for (let i = 0; i < 5; i++) { cx.fillStyle = i < R.got ? '#c9cedb' : '#ffffff70'; cx.strokeStyle = INK; cx.lineWidth = 2.2; cx.beginPath(); cx.ellipse(76 + i * 18, 41, 7, 5.6, 0, 0, 7); cx.fill(); cx.stroke(); } }
  for (const c of R.conf) { if (c.y < 0 || c.y > 1.1) continue; cx.save(); cx.translate(c.x * w + Math.sin(c.r) * 9, c.y * h); cx.rotate(c.r); cx.fillStyle = c.c; cx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s * .6); cx.restore(); }
  const big = !R.on ? (me.done ? '' : 'スタートを押してね') : T < 3 ? String(3 - Math.floor(T)) : T < 3.7 ? 'メェ〜！' : end && T < end + 1.6 ? 'ゴール！' : '';
  if (big) { const k = !R.on || calm ? 1 : T < 3 ? 1.5 - Math.min(.5, (T % 1) * 2.4) : 1 + Math.sin(T * 14) * .05; cx.save(); cx.translate(R.on ? w / 2 : w * .66, R.on ? h * .56 : h * .5); cx.scale(k, k); cx.textAlign = 'center'; txt(big, 0, 0, R.on ? 56 : 19, '#ffd23f', POP, R.on ? 11 : 8); cx.restore(); }
}
function finish() {
  const me = R.sheep[3], pos = 1 + R.sheep.filter(s => !s.me && s.done && s.done < me.done).length; speak(pos); const t = Math.round((me.done - 3) * 10) / 10, best = store.get('best2', 0), rec = !best || t < best;
  if (rec) store.set('best2', t); R.on = false; paint(); const bt = Math.min(t, best || t).toFixed(1);
  $('raceMsg').textContent = `${pos}位！ ${t.toFixed(1)}秒${rec ? '（自己ベスト）' : `（ベスト ${bt}秒）`}　石 ${R.got}/5${R.got === 5 ? '、ぜんぶ集めた！' : ''}`; $('go').textContent = 'もう1回'; $('go').disabled = false; stopped = true;
}
$('go').onclick = () => { if (!mute) try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} setup(); stopped = false; R.on = true; $('go').disabled = true; $('raceMsg').textContent = ''; word.hidden = true; cv.focus({ preventScroll: true }); cv.scrollIntoView({ block: 'center' }); raf = requestAnimationFrame(tick); };
const tapJump = () => { if (R?.on && R.t > 3 && !jump(R.sheep[3])) R.want = .22; };
cv.onpointerdown = e => { e.preventDefault(); tapJump(); };
cv.onkeydown = e => { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) tapJump(); } };
addEventListener('resize', () => R && !R.on && paint());
return { open() { [...DV.run, DV.start, DV.sling, DV.harp, DV.hug, BEAST.L, BEAST.B, 'david_face'].forEach(img); word.hidden = true; setup(); $('go').disabled = false; }, stop() { if (R?.on) { cancelAnimationFrame(raf); R.on = false; } } };
}
