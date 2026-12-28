{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okTheme = v => typeof v === 'string' && Object.hasOwn(T, v) ? v : '';
const clean = l => ({ hat: okTheme(l?.hat), item: okTheme(l?.item), bg: okTheme(l?.bg) });
const lookOf = m => ({ lv: levelOf(expOf(m)), ...clean(m.look) });
const md = d => +d.slice(5, 7) + '/' + +d.slice(8);
const wd = d => { const [y, m, x] = d.split('-').map(Number); return '日月火水木金土'[new Date(y, m - 1, x).getDay()]; };
let S = null, day = null, cur = { b: 0, p: 0, d: 0 }, slotTab = 'item', filter = '', more = {}, busy = false, noMore = false, older = [], at = 0;
const myM = () => S.members.find(m => m.id === S.me.id) || {};
const myEps = () => S.eps.filter(e => e.member === S.me.id);
const have = () => new Set(myEps().map(e => e.slot + ':' + e.theme));
const nowDay = () => { const t = today(); return t < DAYS[0] ? null : t > DAYS.at(-1) ? DAYS.at(-1) : t; };
async function run(msg, fn) {
  if (busy) return false; busy = true; if (msg) msg.textContent = '送信中…';
  try { await fn(); if (msg) msg.textContent = ''; return true; }
  catch (e) { if (e.code === 'auth') openLogin(); if (msg) msg.textContent = e.message; return false; }
  finally { busy = false; }
}
let tT = 0;
function toast(t, pic = '') { $('toast').innerHTML = pic; $('toast').append(t); $('toast').hidden = false; clearTimeout(tT); tT = setTimeout(() => $('toast').hidden = true, 4500); }

// ---- 記録。さわるだけで自動保存します ----
const lim = v => Math.max(0, Math.min(300, Math.floor(+v || 0)));
const zero = { b: 0, p: 0, d: 0 };
let dirty = store.get('unsent', {}), timer = 0, sending = null;      // まだ送れていない記録（日ごと）
const setMsg = (t, c = '') => { $('saveMsg').textContent = t; $('saveMsg').className = c; };
function drawDay() {
  const t = nowDay(), i = DAYS.indexOf(day);
  $('prev').disabled = !day || i <= 0; $('next').disabled = !day || DAYS[i + 1] > t || i >= DAYS.length - 1;
  $('dayT').textContent = !day ? `${md(DAYS[0])}(${wd(DAYS[0])})から記録できます` : `${md(day)}(${wd(day)})`; $('daySub').textContent = !day ? '' : day === today() ? 'きょう' : `${i + 1}日目`;
  for (const k of ['b', 'p']) $('n-' + k).value = cur[k];
  $('dawn').setAttribute('aria-pressed', !!cur.d); $('dawnT').textContent = cur.d ? '参加した！' : '参加したらタップ';
  document.querySelectorAll('#rec button[data-k],#rec input,#dawn').forEach(e => e.disabled = !day);
}
function pick(d) { flush(); day = d; cur = { ...zero, ...(S.logs[d] || {}) }; setMsg(d ? 'さわるだけで自動で保存されます' : ''); drawDay(); }
$('prev').onclick = () => pick(DAYS[DAYS.indexOf(day) - 1]); $('next').onclick = () => pick(DAYS[DAYS.indexOf(day) + 1]);
function changed() {
  if (!S || !day) return; dirty[day] = { b: cur.b, p: cur.p, d: cur.d }; store.set('unsent', dirty); apply(); setMsg('保存しています…'); clearTimeout(timer); timer = setTimeout(flush, 700);
}
// 送る前でも、画面の合計にはすぐ反映します
function apply() {
  Object.assign(S.logs, dirty); const L = Object.values(S.logs), m = myM(); for (const k of ['b', 'p', 'd']) m[k] = L.reduce((a, l) => a + (+l[k] || 0), 0); m.days = L.filter(l => +l.b || +l.p || +l.d).length; drawTop();
}
async function flush() {
  clearTimeout(timer); if (sending || !Object.keys(dirty).length) return sending;
  sending = (async () => {
    try {
      for (const d of Object.keys(dirty)) { const l = dirty[d]; await api.saveLog(d, l); if (dirty[d] === l) delete dirty[d]; store.set('unsent', dirty); }
      if (Object.keys(dirty).length) timer = setTimeout(flush, 100); else { setMsg('記録しました', 'ok'); raceNews(); if (!DEMO && Date.now() - at > 30000) setTimeout(() => load().catch(() => {}), 300); else drawAll(); }
    } catch (e) { if (e.code === 'auth') openLogin(); setMsg(e.code ? e.message : 'まだ保存できていません。電波がもどると、自動で送ります。', 'ng'); if (e.code === 'day') { dirty = {}; store.set('unsent', dirty); } else timer = setTimeout(flush, 8000); }
    finally { sending = null; }
  })(); return sending;
}
$('rec').onclick = e => { const b = e.target.closest('button[data-k]'); if (!b) return; const k = b.dataset.k; cur[k] = lim(cur[k] + +b.dataset.v); $('n-' + k).value = cur[k]; changed(); };
$('rec').oninput = e => { const k = e.target.dataset.n; if (k) { cur[k] = lim(e.target.value); changed(); } };
$('rec').addEventListener('focusin', e => e.target.dataset.n && e.target.select());
$('rec').addEventListener('focusout', e => { if (e.target.dataset.n) e.target.value = cur[e.target.dataset.n]; });
$('dawn').onclick = () => { cur.d = cur.d ? 0 : 1; drawDay(); changed(); };
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush()); addEventListener('online', flush);

// 自由枠
$('epText').value = store.get('draft', ''); $('epText').oninput = () => store.set('draft', $('epText').value);
$('addEp').onclick = () => {
  const text = $('epText').value.trim();
  if (!text) { $('epMsg').textContent = '捧げたい条件を書いてください。'; $('epText').focus(); return; }
  if (!day) { $('epMsg').textContent = `${md(DAYS[0])}から書けます。`; return; }
  return run($('epMsg'), async () => {
    const got = gift(have()), g = got || { slot: 'item', theme: 'star' }, before = levelOf(expOf(myM()));
    await api.addEp({ day, text, slot: g.slot, theme: g.theme, public: $('epPub').checked });
    // ここで本文を消しておくと、この先の通信が失敗しても二重投稿になりません
    $('epText').value = ''; store.set('draft', '');
    if (got) await api.setMe({ ...clean(S.me.look), [g.slot]: g.theme }, S.me.hidden); await load();
    const lv = levelOf(expOf(myM())), up = lv > before ? `「${LEVELS[lv].name}」に成長！` : '';
    if (!got) return toast('届きました！着せ替えは全部そろっています。' + up);
    // くじのように絵がくるくる変わってから、もらったものが出ます
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) for (let n = 0; n < 9; n++) { const r = THEMES[Math.floor(Math.random() * 12)].id; toast('なにが出るかな…', partIcon(SLOTS[n % 3], r)); await new Promise(ok => setTimeout(ok, 70 + n * 14)); }
    toast(`「${T[g.theme][g.slot]}」が当たりました！${up}`, partIcon(g.slot, g.theme));
  });
};

const drawTop = () => {};

// ---- わたしの羊・きせかえ ----
function drawMine() {
  const m = myM(), l = lookOf(m); $('mySheep').innerHTML = sheep(l); $('myT').textContent = `${S.me.name}の羊`; $('myS').textContent = `${LEVELS[l.lv].name}${LEVELS[l.lv + 1] ? '。記録と自由枠で育ちます。' : '。いちばん大きく育ちました！'}`;
}
// 羊のレースは、B読の合計がCONFIG.raceAt章になると遊べます
const raceOpen = () => (+myM().b || 0) >= CONFIG.raceAt;
const lockBar = (id, n) => { const b = +myM().b || 0; $(id + 'Lock').hidden = b >= n; $(id + 'Play').hidden = b < n; $(id + 'N').textContent = `いま ${b}/${n}章。あと${Math.max(0, n - b)}章！`; $(id + 'Bar').style.width = Math.min(100, b / n * 100) + '%'; };
function drawRace() {
  const open = raceOpen(), was = $('raceLock').hidden; lockBar('race', CONFIG.raceAt); lockBar('game', CONFIG.gameAt);
  if (open && !was && !$('v-mine').hidden) { setup(); $('go').disabled = false; } if (!open && R?.on) { cancelAnimationFrame(raf); R.on = false; }
}
// 解禁のお知らせは、それぞれ1回だけ
function raceNews() {
  const b = +myM().b || 0, L = [['race_', CONFIG.raceAt, '羊のレース'], ['game_', CONFIG.gameAt, '便法ゲーム']].filter(([k, n]) => b >= n && !store.get(k + S.me.id, 0)); if (!L.length) return;
  L.forEach(([k]) => store.set(k + S.me.id, 1)); toast(`B読${L.at(-1)[1]}章達成！「わたしの羊」で、${L.map(x => x[2]).join('と')}が解禁されました！`, '<img src="assets/sheep3.webp" alt="">');
}
function drawCloset() {
  const h = have(), now = clean(S.me.look);
  $('slotTabs').innerHTML = SLOTS.map(s => `<button data-s="${s}" aria-pressed="${s === slotTab}">${SLOT_NAME[s]} ${[...h].filter(x => x.startsWith(s + ':')).length}/12</button>`).join('');
  $('closet').innerHTML = `<button data-t="" aria-pressed="${!now[slotTab]}">なし</button>` + [...THEMES].sort((a, b) => h.has(slotTab + ':' + b.id) - h.has(slotTab + ':' + a.id)).map(t => h.has(slotTab + ':' + t.id) ? `<button data-t="${t.id}" aria-pressed="${now[slotTab] === t.id}">${partIcon(slotTab, t.id)}${t[slotTab]}</button>` : `<button disabled aria-label="まだもっていません"><span class="pop" style="font-size:26px">？</span></button>`).join('');
}
$('slotTabs').onclick = e => { const s = e.target.dataset.s; if (s) { slotTab = s; drawCloset(); } };
$('closet').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; run(null, async () => { const l = { ...clean(S.me.look), [slotTab]: b.dataset.t }; await api.setMe(l, S.me.hidden); S.me.look = l; const m = S.members.find(x => x.id === S.me.id); if (m) m.look = l; drawAll(); }); };

// ---- ランキング ----
const cells = v => ['b', 'p', 'd'].map(k => `<div>${CONFIG.units[k][0]}<b class="pop">${v[k].toLocaleString()}</b>${CONFIG.units[k][1]}</div>`).join('');
function drawRank() {
  const M = S.members, tot = { b: 0, p: 0, d: 0 }; M.forEach(m => { for (const k in tot) tot[k] += +m[k]; });
  $('joinCount').textContent = `${M.length}ひきの羊が参加中。1回でも記録した羊は${M.filter(m => +m.days).length}ひき`;
  $('sumAll').innerHTML = cells(tot); const me = M.find(m => m.id === S.me.id) || { b: 0, p: 0, d: 0 };
  $('sumMe').innerHTML = cells({ b: +me.b, p: +me.p, d: +me.d });
  $('ranks').innerHTML = ['b', 'p', 'd'].map(k => {
    const list = M.filter(m => +m[k] > 0).sort((a, b) => b[k] - a[k]), rank = m => 1 + list.filter(x => +x[k] > +m[k]).length;
    const li = m => `<li data-r="${rank(m)}" class="${m.id === S.me.id ? 'me' : ''}"><span class="no pop">${rank(m)}</span>${sheep(lookOf(m))}<span class="nm">${m.id === S.me.id ? 'わたし' : ''}</span><span class="v pop">${+m[k]}<small> ${CONFIG.units[k][1]}</small></span></li>`;
    const top = list.slice(0, more[k] ? 10 : 5), mine = list.find(m => m.id === S.me.id);
    return `<div class="card"><h2>${CONFIG.units[k][0]}ランキング</h2><ol class="rk">${top.map(li).join('') || '<li style="display:block">最初の1ぴきになろう！</li>'}${mine && !top.includes(mine) ? li(mine) : ''}</ol>${list.length > 5 ? `<button class="soft" data-m="${k}">${more[k] ? '5位までにもどす' : 'もっと見る（10位まで）'}</button>` : ''}</div>`;
  }).join('');
}
$('ranks').onclick = e => { const k = e.target.dataset.m; if (k) { more[k] = !more[k]; drawRank(); } };

// ---- エピソード広場 ----
function drawEps() {
  $('epFilter').innerHTML = [['', 'みんなの'], ['me', 'わたしの']].map(([v, n]) => `<button data-f="${v}" aria-pressed="${v === filter}">${n}</button>`).join('');
  $('epsMore').hidden = DEMO || filter === 'me' || noMore || S.eps.filter(e => e.public).length < 40;
  const L = S.eps.filter(e => filter === 'me' ? e.member === S.me.id : e.public);
  $('eps').innerHTML = L.map(e => { const th = okTheme(e.theme) || 'star', sl = SLOTS.includes(e.slot) ? e.slot : 'item'; return `<article class="card ep"><div class="ic">${partIcon(sl, th)}</div><div><b>${e.name ? esc(e.name) : 'ないしょの羊'}</b> <span class="sub">${md(e.day)}${e.public ? '' : '・自分だけ'}</span><p>${esc(e.text)}</p>${e.member === S.me.id ? `<button class="del" data-x="${esc(e.id)}">けす</button>` : ''}</div></article>`; }).join('') || '<p class="card">まだ条件がありません。</p>';
}
const merge = () => { const m = new Map(older.map(e => [e.id, e])); S.eps.forEach(e => m.set(e.id, e)); S.eps = [...m.values()]; };
$('epsMore').onclick = () => run(null, async () => { const j = await api.more(S.pub + older.length); if (j.eps.length < 40) noMore = true; older.push(...j.eps.filter(e => !older.some(o => o.id === e.id))); merge(); drawEps(); });
$('epFilter').onclick = e => { if ('f' in e.target.dataset) { filter = e.target.dataset.f; drawEps(); } };
$('eps').onclick = e => {
  const b = e.target.closest('.del'); if (!b) return;
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '本当にけす？ もらったものも返します'; return; }
  run(null, async () => { await api.delEp(b.dataset.x); older = older.filter(o => o.id !== b.dataset.x); await load(); const h = have(), l = clean(S.me.look); let ch = 0; for (const s of SLOTS) if (l[s] && !h.has(s + ':' + l[s])) { l[s] = ''; ch = 1; } if (ch) { await api.setMe(l, S.me.hidden); await load(); } });
};
$('sub').onclick = e => { const b = e.target.closest('button'); if (!b) return; for (const x of $('sub').children) x.setAttribute('aria-pressed', x === b); $('p-rank').hidden = b.dataset.p !== 'rank'; $('p-eps').hidden = b.dataset.p !== 'eps'; };

// ---- レース ----
const cv = $('cv'), cx = cv.getContext('2d'); let R = null, raf = 0;
const pic = (l, bare) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sheep(l, { bare: 1, data: DATA }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" ')); return im; };
// レースのキャンバスは外の画像ファイルを読めないため、先に埋めこみ用へ変換しておきます
const DATA = {};
for (const f of new Set([...ART.sheep, ...Object.values(ART.hat), ...Object.values(ART.wear)].filter(Boolean))) fetch(f).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const d = new FileReader(); d.onload = () => DATA[f] = d.result; d.readAsDataURL(b); }).catch(() => {});
const GOAL = 5200;
function setup() {
  cancelAnimationFrame(raf);
  const names = [['モコ', { lv: 2, hat: 'home' }], ['メル', { lv: 1, hat: 'tell' }], ['ムー', { lv: 3, hat: 'song' }]];
  const mk = (name, look, me) => ({ name, me, x: 0, y: 0, vy: 0, v: 0, boost: 0, trip: 0, im: pic(look), done: 0, skill: .72 + Math.random() * .22, things: Array.from({ length: 13 }, (_, i) => ({ x: 520 + i * 350 + Math.random() * 130, t: i % 3 === 2 ? 'c' : 'f', off: 0 })) });
  R = { t: 0, on: false, last: 0, sheep: [mk(names[0][0], names[0][1]), mk(names[1][0], names[1][1]), mk(names[2][0], names[2][1]), mk('', { ...clean(S.me.look), item: '', lv: Math.max(1, levelOf(expOf(myM()))) }, true)] };
  R.sheep.forEach(s => s.im.onload = () => { if (R && !R.on) paint(); }); paint();
}
const jump = s => { if (s.y >= 0 && !s.trip) s.vy = -410; };
function tick(ms) {
  const dt = Math.min(.04, (ms - (R.last || ms)) / 1000); R.last = ms; R.t += dt;
  const me = R.sheep[3], racing = R.t > 3;
  if (racing) for (const s of R.sheep) {
    if (s.done) { s.x += 160 * dt; continue; }
    const near = s.me ? 0 : Math.max(-28, Math.min(28, (me.x - s.x) * .12));
    const goal = s.trip > 0 ? 70 : s.boost > 0 ? 330 : 228 + near;
    s.v += (goal - s.v) * Math.min(1, dt * 5); s.x += s.v * dt; s.boost -= dt; s.trip = Math.max(0, s.trip - dt);
    s.vy += 1700 * dt; s.y = Math.min(0, s.y + s.vy * dt); if (s.y === 0) s.vy = 0;
    for (const o of s.things) {
      const d = o.x - s.x;
      if (!s.me && o.t === 'f' && !o.ai && d < 62 && d > 0) { o.ai = 1; if (Math.random() < s.skill) jump(s); }
      if (!o.off && Math.abs(d) < 20) { if (o.t === 'c') { o.off = 1; s.boost = 1.3; } else if (s.y > -24) { o.off = 1; s.trip = .75; s.boost = 0; } }
    }
    if (s.x >= GOAL) s.done = R.t + (GOAL - s.x) / s.v;
  }
  paint();
  if (me.done && R.t > me.done + 1.2) return finish();
  raf = requestAnimationFrame(tick);
}
function paint() {
  const w = cv.clientWidth, h = cv.clientHeight, r = devicePixelRatio || 1; if (!w) return;
  if (cv.width !== Math.round(w * r)) { cv.width = w * r; cv.height = h * r; }
  cx.setTransform(r, 0, 0, r, 0, 0);
  const cam = R.sheep[3].x - w * .28, L = i => 142 + i * 56;
  cx.fillStyle = '#a9e4ff'; cx.fillRect(0, 0, w, h);
  cx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const x = ((i * 230 - cam * .15) % 920 + 920) % 920 - 100; cx.beginPath(); cx.arc(x, 44 + i % 2 * 16, 14, 0, 7); cx.arc(x + 18, 38 + i % 2 * 16, 18, 0, 7); cx.arc(x + 38, 44 + i % 2 * 16, 13, 0, 7); cx.fill(); }
  cx.fillStyle = '#b4e88e'; for (let i = 0; i < 6; i++) { const x = ((i * 260 - cam * .4) % 1560 + 1560) % 1560 - 260; cx.beginPath(); cx.ellipse(x, 104, 170, 40, 0, 0, 7); cx.fill(); }
  for (let i = 0; i < 4; i++) { cx.fillStyle = i % 2 ? '#7cc955' : '#8bd663'; cx.fillRect(0, 96 + i * 56 + (i ? 4 : 0), w, 64); }
  cx.fillStyle = '#7cc955'; cx.fillRect(0, 320, w, 30);
  const gx = GOAL - cam; if (gx < w + 40) for (let y = 0; y < 16; y++) for (let k = 0; k < 2; k++) { cx.fillStyle = (y + k) % 2 ? '#46304f' : '#fff'; cx.fillRect(gx + 20 + k * 12, 98 + y * 15, 12, 15); }
  R.sheep.forEach((s, i) => {
    const y = L(i) + 8;
    for (const o of s.things) { const x = o.x - cam; if (x < -40 || x > w + 40 || (o.off && o.t === 'c')) continue;
      if (o.t === 'f') { cx.save(); cx.translate(x, y); if (o.off) cx.rotate(1.2); cx.fillStyle = '#a86b35'; cx.fillRect(-10, -26, 6, 28); cx.fillRect(6, -26, 6, 28); cx.fillStyle = '#fff'; cx.fillRect(-15, -22, 32, 6); cx.fillRect(-15, -11, 32, 6); cx.restore(); }
      else { cx.fillStyle = '#2f7d32'; cx.fillRect(x - 1.5, y - 10, 3, 12); for (const [a, b] of [[-6, -14], [6, -14], [0, -22]]) { cx.beginPath(); cx.arc(x + a, y + b, 6.5, 0, 7); cx.fill(); } } }
    const x = s.x - cam, run = R.on && R.t > 3 && s.y === 0 ? Math.abs(Math.sin(s.x / 26)) * 7 : 0;
    cx.fillStyle = '#46304f30'; cx.beginPath(); cx.ellipse(x, y, 24, 5, 0, 0, 7); cx.fill();
    cx.save(); cx.translate(x, y + s.y - run); cx.rotate(s.trip ? .35 : Math.sin(s.x / 26) * .07);
    if (s.boost > 0) { cx.fillStyle = '#ffd23f'; for (let k = 0; k < 3; k++) cx.fillRect(-64 - k * 9, -42 + k * 13, 30, 4); }
    if (s.im.complete && s.im.naturalWidth) cx.drawImage(s.im, -42, -73, 84, 84); cx.restore();
    cx.font = '800 13px "M PLUS Rounded 1c",sans-serif'; cx.textAlign = 'right'; cx.lineWidth = 4; cx.strokeStyle = '#fff'; cx.fillStyle = s.me ? '#c5321a' : '#46304f'; const nm = s.me ? 'わたし' : s.name; cx.strokeText(nm, x - 36, y - 16); cx.fillText(nm, x - 36, y - 16);
  });
  cx.fillStyle = '#fff'; cx.fillRect(14, 12, w - 28, 10); R.sheep.forEach(s => { cx.fillStyle = s.me ? '#e8492f' : '#8a7893'; cx.beginPath(); cx.arc(14 + (w - 28) * Math.min(1, s.x / GOAL), 17, s.me ? 9 : 6, 0, 7); cx.fill(); });
  const big = !R.on ? 'スタートを押してね' : R.t < 3 ? String(3 - Math.floor(R.t)) : R.t < 3.7 ? 'メェ〜！' : R.sheep[3].done ? 'ゴール！' : '';
  if (big) { cx.font = `${!R.on ? 24 : 50}px "Mochiy Pop One",sans-serif`; cx.textAlign = 'center'; cx.lineWidth = 10; cx.lineJoin = 'round'; cx.strokeStyle = '#46304f'; cx.fillStyle = '#ffd23f'; cx.strokeText(big, w / 2, 84); cx.fillText(big, w / 2, 84); }
}
function finish() {
  const me = R.sheep[3], pos = 1 + R.sheep.filter(s => !s.me && s.done && s.done < me.done).length, t = Math.round((me.done - 3) * 10) / 10, best = store.get('best', 0), rec = !best || t < best;
  if (rec) store.set('best', t); R.on = false; paint(); const bt = Math.min(t, best || t).toFixed(1);
  $('raceMsg').textContent = `${pos}位！ ${t.toFixed(1)}秒${rec ? '（自己ベスト）' : `（ベスト ${bt}秒）`}`; $('go').textContent = 'もう1回'; $('go').disabled = false; stopped = true;
}
let stopped = false;
$('go').onclick = () => { setup(); stopped = false; R.on = true; $('go').disabled = true; $('raceMsg').textContent = ''; cv.focus({ preventScroll: true }); cv.scrollIntoView({ block: 'center' }); raf = requestAnimationFrame(tick); };
cv.onpointerdown = e => { e.preventDefault(); if (R?.on && R.t > 3) jump(R.sheep[3]); };
cv.onkeydown = e => { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (R?.on && R.t > 3 && !e.repeat) jump(R.sheep[3]); } };
addEventListener('resize', () => R && !R.on && paint());

// ---- 共通 ----
const TABS = [['home', '記録', '<path d="M4 22l2-7L18 3l5 5L11 20Z"/>'], ['all', 'みんな', '<path d="M3 23V14h6v9M10 23V6h6v17M17 23V11h6v12Z"/>'], ['mine', 'わたしの羊', '<path d="M7 18a5 5 0 0 1-1-9 6 6 0 0 1 11-3 5 5 0 0 1 3 9 5 5 0 0 1-5 4H9ZM9 19v4M17 19v4"/>']];
$('nav').innerHTML = TABS.map(([id, n, p]) => `<button data-v="${id}"><svg viewBox="0 0 26 26" fill="#fff" stroke="#46304f" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true">${p}</svg>${n}</button>`).join('');
function tab(v) {
  flush(); TABS.forEach(([id]) => $('v-' + id).hidden = id !== v); document.querySelectorAll('#nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (v === 'mine') { if (S) { setup(); $('go').disabled = false; } } else if (R?.on) { cancelAnimationFrame(raf); R.on = false; }
  scrollTo(0, 0);
}
$('nav').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab(b.dataset.v); if (!DEMO && !busy && S && b.dataset.v !== 'mine' && Date.now() - at > 60000) run(null, load); };
// かくし芸大会：トップのお知らせバナーを押すと、応募フォームへ（URLが決まるまでは準備中の案内）
function drawBanner() {
  const u = /^https:\/\//.test(CONFIG.talentUrl) ? CONFIG.talentUrl : '';
  $('banner').innerHTML = `<img src="${ART.banner}" width="1296" height="432" alt="かくし芸大会 出場者ぼしゅう中"><b><i>お知らせ</i>応募はこちら ▶</b>`;
  const e = $('banner'); if (u) e.href = u; else { e.setAttribute('role', 'button'); e.tabIndex = 0; e.onclick = () => $('talent').showModal(); e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); e.onclick(); } }; }
  $('taX').onclick = () => $('talent').close();
}
function drawAll() { drawMine(); drawRace(); drawCloset(); drawRank(); drawEps(); }
async function load() {
  S = await api.state(); at = Date.now(); if (!DEMO) { const t = S.trial_day || null; if (t !== trialDay) { trialDay = t; day = null; } $('demoNote').hidden = !t; $('demoNote').textContent = 'お試し中です。ここで入れた記録は、1/1の前に消えます'; } S.pub = S.eps.filter(e => e.public).slice(0, 40).length; if (older.length) merge();
  if (Object.keys(dirty).length) { apply(); flush(); }
  if (!day) pick(nowDay()); else if (!dirty[day] && document.activeElement?.dataset?.n === undefined) { cur = { ...zero, ...(S.logs[day] || {}) }; drawDay(); }
  drawAll();
}
// 入り口。合言葉 → 名前と暗証番号 の2画面。一度入れば、同じ端末では次から出ません
const step = n => { $('f1').hidden = n !== 1; $('f2').hidden = n !== 2; $('lerr').textContent = ''; $(n === 1 ? 'lcode' : 'lname').focus(); };
function openLogin() { if (!$('login').open) { $('login').showModal(); step(1); } }
const half = s => s.normalize('NFKC').replace(/\s+/g, '');   // 全角と半角、空白のちがいで別人にならないように
$('see').onchange = e => $('lpin').type = e.target.checked ? 'text' : 'password';
$('login').oncancel = e => e.preventDefault();
$('f1').onsubmit = e => { e.preventDefault(); run($('lerr'), () => api.check($('lcode').value)).then(ok => ok && step(2)); };
$('f2').onsubmit = e => { e.preventDefault(); run($('lerr'), async () => { try { await api.login($('lcode').value, half($('lname').value), $('lpin').value); } finally { $('lpin').value = ''; } await load(); $('login').close(); }); };
$('gameGo').href = CONFIG.gameUrl; $('demoNote').hidden = !DEMO; tab('home'); drawBanner(); drawDay();
if (api.tok()) run($('netMsg'), load); else openLogin();
}
