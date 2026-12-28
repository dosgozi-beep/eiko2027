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

// ---- レース：羊飼いダビデと走る ----
// ダビデが群れについて走り、しし・くまを石投げで追いはらいます（サムエル記上17章）
const cv = $('cv'), cx = cv.getContext('2d'); let R = null, raf = 0, stopped = false;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = '#46304f';
const pic = (l, bare) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sheep(l, { bare: 1, data: DATA }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" ')); return im; };
// レースのキャンバスは外の画像ファイルを読めないため、先に埋めこみ用へ変換しておきます
const DATA = {};
for (const f of new Set([...ART.sheep, ...Object.values(ART.hat), ...Object.values(ART.wear)].filter(Boolean))) fetch(f).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { const d = new FileReader(); d.onload = () => DATA[f] = d.result; d.readAsDataURL(b); }).catch(() => {});

// ダビデと動物の絵（内蔵）。右向き・足もとが下
const svgPic = (w, h, s) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`); im.onload = () => R && !R.on && paint(); return im; };
const SKIN = '#f7c79c', limb = (d, w = 9) => `<path d="${d}" fill="none" stroke-width="${w + 6}"/><path d="${d}" fill="none" stroke="${SKIN}" stroke-width="${w}"/>`;
const STAFF = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}q4-15 14-10q8 6-1 13" fill="none" stroke-width="9"/><path d="M${x1} ${y1}L${x2} ${y2}q4-15 14-10q8 6-1 13" fill="none" stroke="#b9793e" stroke-width="4"/>`;
function david(legs, back, front) {
  return svgPic(140, 150, `${back}${limb(legs[0])}${limb(legs[1])}
    <path d="M52 78q18-9 36 0l9 42q-27 9-54 0Z" fill="#fff6df"/><path d="M60 76l-6 46 13 2 4-49ZM82 76l5 45" fill="#ef7b4d"/><path d="M48 101q22 7 45 0" fill="none" stroke-width="8"/><path d="M48 101q22 7 45 0" fill="none" stroke="#8a5a34" stroke-width="3.5"/>
    <circle cx="70" cy="48" r="28" fill="${SKIN}"/><path d="M41 53q-9-9-1-18q-2-13 11-14q6-12 19-7q13-5 19 6q13 1 10 14q4 5 0 9q-10 1-15-8q-12 9-31 5q-4 6-12 13Z" fill="#8c4f2b"/><path d="M42 37q28 9 56-2" fill="none" stroke-width="9"/><path d="M42 37q28 9 56-2" fill="none" stroke="#e8492f" stroke-width="4.5"/>
    <circle cx="74" cy="52" r="3.4" fill="${INK}" stroke="none"/><circle cx="91" cy="51" r="3.4" fill="${INK}" stroke="none"/><path d="M77 61q6 7 12-1Z" fill="#fff" stroke-width="2.6"/><circle cx="67" cy="60" r="4.5" fill="#f79a86" stroke="none" opacity=".75"/>${front}`);
}
const L0 = ['M62 116L58 138L66 139', 'M80 116L84 138L92 139'], L1 = ['M62 116L46 130L42 138', 'M80 116L96 126L102 135'], L2 = ['M62 116L70 132L62 139', 'M80 116L74 130L84 138'];
const HARP = '<path d="M96 104q22 6 30-6q-12-10-8-32q-10 3-20-2q6 22-2 40Z" fill="#ffd23f"/><path d="M103 98V70M110 99V73M117 98V78" stroke-width="2"/>';
const DV = {
  run: [david(L1, limb('M56 84L40 98'), limb('M86 84L103 92') + STAFF(100, 112, 111, 58)), david(L2, limb('M56 84L46 102'), limb('M86 84L103 88') + STAFF(98, 110, 111, 54))],
  start: david(L0, limb('M56 84L44 100'), limb('M86 84L106 66') + STAFF(102, 92, 112, 26)),
  sling: david(L1, limb('M56 84L36 70') + '<path d="M36 70Q14 58 20 38" fill="none"/><circle cx="20" cy="36" r="5.5" fill="#cfd3dc"/>', limb('M86 84L112 78')),
  harp: david(L0, limb('M58 86L98 98'), HARP + limb('M86 86L108 84')),
  hug: david(L0, limb('M56 84L34 66'), limb('M86 84L108 66'))
};
const LEGS4 = c => ['M34 70V90', 'M48 72V92', 'M80 72V92', 'M94 70V90'].map(d => `<path d="${d}" fill="none" stroke-width="15"/><path d="${d}" fill="none" stroke="${c}" stroke-width="8.5"/>`).join('');
const BEAST = {   // 左向き
  L: svgPic(130, 100, `<path d="M104 50q22 0 17-24" fill="none" stroke-width="9"/><path d="M104 50q22 0 17-24" fill="none" stroke="#f3b64c" stroke-width="4"/><circle cx="120" cy="22" r="7" fill="#b9652b"/>${LEGS4('#f3b64c')}<ellipse cx="68" cy="57" rx="42" ry="22" fill="#f3b64c"/><path d="M38 8q9-7 15 3q12 0 12 12q10 6 3 16q5 12-7 16q-3 12-15 9q-9 8-18 0q-12 2-14-10q-11-6-5-16q-7-11 5-17q0-13 12-12q5-8 12-1Z" fill="#b9652b"/><circle cx="37" cy="38" r="19" fill="#ffd27a"/><circle cx="29" cy="35" r="3" fill="${INK}" stroke="none"/><circle cx="43" cy="35" r="3" fill="${INK}" stroke="none"/><path d="M23 28l9 3M49 28l-9 3" stroke-width="3"/><path d="M27 45q9-6 18 0l-2 6l-4-4l-5 0l-4 4Z" fill="#fff" stroke-width="2.6"/>`),
  B: svgPic(130, 100, `${LEGS4('#8a5c3b')}<ellipse cx="70" cy="55" rx="43" ry="26" fill="#8a5c3b"/><circle cx="22" cy="17" r="9" fill="#8a5c3b"/><circle cx="54" cy="17" r="9" fill="#8a5c3b"/><circle cx="38" cy="37" r="25" fill="#8a5c3b"/><ellipse cx="35" cy="46" rx="12" ry="9" fill="#e6bf93"/><circle cx="27" cy="32" r="3" fill="${INK}" stroke="none"/><circle cx="46" cy="32" r="3" fill="${INK}" stroke="none"/><path d="M20 25l9 3M53 25l-9 3" stroke-width="3"/><path d="M31 42h7l-3 3Z" fill="${INK}"/><path d="M29 50q6 4 12 0" fill="none" stroke-width="2.6"/>`)
};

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
const GOAL = 5200, TOP = 138, LANE = 58, COURSE = [...'fssfhLfshfsBfs'];
const say = (t, s = 1.4) => { R.say = t; R.sayT = s; };
const pop = (x, y, t, c = '#fff') => R.pops.push({ x, y, t, c, a: 1 });
function puff(x, y, n, c = '#fff', v = 60) { if (!calm) for (let i = 0; i < n; i++) R.fx.push({ x, y, vx: (Math.random() - .7) * v * 2, vy: -Math.random() * v, r: 3 + Math.random() * 5, c, a: 1, g: 60 }); }
function setup() {
  cancelAnimationFrame(raf);
  const names = [['モコ', { lv: 2, hat: 'home' }], ['メル', { lv: 1, hat: 'tell' }], ['ムー', { lv: 3, hat: 'song' }]];
  const mk = (name, look, me, lane) => ({ name, me, lane, x: 0, y: 0, vy: 0, v: 0, boost: 0, trip: 0, sq: 0, im: pic(look), done: 0, skill: .72 + Math.random() * .22,
    things: me ? COURSE.map((t, i) => ({ x: 520 + i * 325 + Math.random() * 30, t, off: 0 })) : Array.from({ length: 13 }, (_, i) => ({ x: 520 + i * 350 + Math.random() * 130, t: i % 5 === 3 ? 'h' : 'f', off: 0 })) });
  R = { t: 0, on: false, last: 0, n: 3, fx: [], pops: [], shots: [], stones: 0, got: 0, saved: 0, pose: 'start', poseT: 0, say: '', sayT: 0, shake: 0, want: 0, conf: [], sheep: [mk(names[0][0], names[0][1], 0, 0), mk(names[1][0], names[1][1], 0, 1), mk(names[2][0], names[2][1], 0, 2), mk('', { ...clean(S.me.look), item: '', lv: Math.max(1, levelOf(expOf(myM()))) }, true, 3)] };
  R.sheep.forEach(s => s.im.onload = () => { if (R && !R.on) paint(); }); paint();
}
const ground = s => TOP + s.lane * LANE + 46;
const jump = s => { if (s.y >= 0 && !s.trip) { s.vy = -420; s.sq = -.9; s.y = -.01; if (s.me) { SND.jump(); puff(s.x - 10, ground(s), 5, '#e9ffd2'); } return true; } };
const pose = (p, t) => { R.pose = p; R.poseT = t; };
function hitThing(s, o) {
  if (o.t === 'h') { o.off = 1; s.boost = 1.4; if (s.me) { SND.harp(); pose('harp', 1.4); pop(s.x, ground(s) - 84, '♪ はやい！', '#ffd23f'); for (let i = 0; i < 5; i++) R.fx.push({ x: s.x - 60 + i * 24, y: ground(s) - 40 - i * 9, vx: 60, vy: -40 - i * 8, r: 0, n: '♪♫'[i % 2], c: '#fff', a: 1.4, g: -10 }); } }
  else if (o.t === 's') { if (s.y < -13) { o.off = 1; R.stones++; R.got++; SND.stone(); pop(o.x, ground(s) - 78, `石 ${R.got}/5`); puff(o.x, ground(s) - 48, 6, '#fff6c9', 50); } }
  else if (o.t === 'f' && s.y > -22) { o.off = 1; s.trip = .75; s.boost = 0; if (s.me) { SND.trip(); R.shake = .3; puff(s.x + 14, ground(s), 9, '#e6cfae'); pop(s.x, ground(s) - 80, 'わっ！'); } }
  else if ((o.t === 'L' || o.t === 'B') && !o.hit) { o.off = 1; o.hit = 2; s.trip = 1.15; s.boost = 0; SND.trip(); R.shake = .5; puff(s.x + 20, ground(s) - 20, 12, '#e6cfae'); pop(s.x, ground(s) - 84, 'メェ〜！'); say('だいじょうぶか！'); }
}
function tick(ms) {
  const dt = Math.min(.04, (ms - (R.last || ms)) / 1000); R.last = ms; R.t += dt;
  const me = R.sheep[3], racing = R.t > 3, n = Math.ceil(3 - R.t);
  if (R.t < 3 && n !== R.n || R.t === dt) { R.n = n; SND.count(); } if (racing && !R.go) { R.go = 1; SND.go(); say('さあ、行こう！'); }
  if (racing) for (const s of R.sheep) {
    if (s.done) { s.x += Math.max(0, Math.min(160, (GOAL + 46 + s.lane * 9 - s.x) * 4)) * dt; continue; }
    const near = s.me ? 0 : Math.max(-28, Math.min(28, (me.x - s.x) * .12)), goal = s.trip > 0 ? 60 : s.boost > 0 ? 335 : 228 + near;
    s.v += (goal - s.v) * Math.min(1, dt * 5); s.x += s.v * dt; s.boost -= dt; s.trip = Math.max(0, s.trip - dt);
    const air = s.y < 0; s.vy += 1700 * dt; s.y = Math.min(0, s.y + s.vy * dt);
    if (s.y === 0) { s.vy = 0; if (air) { s.sq = 1; puff(s.x, ground(s), s.me ? 7 : 3, '#f3ffe2', 45); if (s.me) SND.land(); } }
    s.sq -= s.sq * Math.min(1, dt * 11);
    if (s.me && R.want > 0) { R.want -= dt; if (jump(s)) R.want = 0; }                // 少し早く押しても、着地してすぐ跳びます
    if (!calm && s.y === 0 && Math.random() < (s.boost > 0 ? 22 : 5) * dt) puff(s.x - 26, ground(s), 1, s.boost > 0 ? '#ffe98a' : '#e4f7c8', 30);
    for (const o of s.things) {
      const d = o.x - s.x;
      if (!s.me && o.t === 'f' && !o.ai && d < 62 && d > 0) { o.ai = 1; if (Math.random() < s.skill) jump(s); }
      if ((o.t === 'L' || o.t === 'B') && !o.off) {
        if (d < 430 && !o.roar) { o.roar = 1; say(R.stones ? (o.t === 'L' ? 'ライオンだ！' : 'くまだ！') : '石がない！'); pose('sling', .9); }
        if (d < 300 && R.stones && !o.shot) { o.shot = 1; R.stones--; SND.sling(); pose('sling', .8); R.shots.push({ o, k: 0 }); }
      }
      if (!o.off && Math.abs(d) < (o.t === 's' ? 26 : 20)) hitThing(s, o);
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
  const end = me.done, dx = end ? Math.max(w * .6, gx + 70) : w * .57 + Math.sin(T * .9) * 14, moving = R.on && T > 3 && !end, p = end ? DV.hug : !moving ? DV.start : R.poseT > 0 ? DV[R.pose] : DV.run[Math.floor(T * 7) % 2], bob = moving ? Math.abs(Math.sin(T * 11)) * 5 : end && !calm ? Math.abs(Math.sin(T * 7)) * 7 : 0, ds = .62, dy = TOP + 9;
  const hx = Math.min(dx, w - 44);
  cx.fillStyle = INK + '30'; cx.beginPath(); cx.ellipse(hx, dy - 2, 20, 4, 0, 0, 7); cx.fill(); if (has(p)) cx.drawImage(p, hx - 70 * ds, dy - 141 * ds - bob, 140 * ds, 150 * ds);
  // 羊・さく・動物
  R.sheep.forEach((s, i) => {
    const y = ground(s);
    for (const o of s.things) {
      const x = o.x - cam + (o.run || 0); if (x < -70 || x > w + 70) continue;
      if (o.t === 'f') { cx.save(); cx.translate(x, y); if (o.off) cx.rotate(1.2); cx.lineWidth = 2.5; cx.strokeStyle = INK; for (const [a, b, c, d, f] of [[-10, -28, 6, 30, '#a86b35'], [5, -28, 6, 30, '#a86b35'], [-16, -23, 32, 7, '#fff'], [-16, -12, 32, 7, '#fff']]) { cx.fillStyle = f; rr(a, b, c, d, 2); cx.fill(); cx.stroke(); } cx.restore(); }
      else if (o.t === 'h' && !o.off) { const b = Math.sin(T * 5 + o.x) * 3; cx.fillStyle = '#fff8c8aa'; cx.beginPath(); cx.arc(x, y - 22 + b, 20, 0, 7); cx.fill(); cx.save(); cx.translate(x - 111 * .75, y - 86 * .75 - 22 + b); cx.scale(.75, .75); cx.fillStyle = '#ffd23f'; cx.strokeStyle = INK; cx.lineWidth = 3.4; const q = new Path2D('M96 104q22 6 30-6q-12-10-8-32q-10 3-20-2q6 22-2 40Z'); cx.fill(q); cx.stroke(q); cx.lineWidth = 2; cx.stroke(new Path2D('M103 98V70M110 99V73M117 98V78')); cx.restore(); }
      else if (o.t === 's' && !o.off) { const b = Math.sin(T * 5 + o.x) * 3; cx.fillStyle = '#ffffff99'; cx.beginPath(); cx.arc(x, y - 58 + b, 15, 0, 7); cx.fill(); cx.fillStyle = '#c9cedb'; cx.strokeStyle = INK; cx.lineWidth = 2.6; cx.beginPath(); cx.ellipse(x, y - 58 + b, 10, 8, -.2, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.beginPath(); cx.ellipse(x - 3, y - 61 + b, 3.4, 2, -.4, 0, 7); cx.fill(); }
      else if (o.t === 'L' || o.t === 'B') { const im = BEAST[o.t], fl = o.hit === 1, b = fl ? Math.abs(Math.sin(T * 20)) * 8 : Math.abs(Math.sin(T * 6)) * 3; cx.fillStyle = INK + '30'; cx.beginPath(); cx.ellipse(x, y, 30, 5, 0, 0, 7); cx.fill(); if (has(im) && o.hit !== 2 || o.hit === 2 && has(im)) { cx.save(); cx.translate(x, y - b); if (fl) cx.scale(-1, 1); cx.drawImage(im, -46, -66, 92, 71); cx.restore(); } }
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
  const me = R.sheep[3], pos = 1 + R.sheep.filter(s => !s.me && s.done && s.done < me.done).length, t = Math.round((me.done - 3) * 10) / 10, best = store.get('best2', 0), rec = !best || t < best;
  if (rec) store.set('best2', t); R.on = false; paint(); const bt = Math.min(t, best || t).toFixed(1);
  $('raceMsg').textContent = `${pos}位！ ${t.toFixed(1)}秒${rec ? '（自己ベスト）' : `（ベスト ${bt}秒）`}　石 ${R.got}/5${R.got === 5 ? '、ぜんぶ集めた！' : ''}`; $('go').textContent = 'もう1回'; $('go').disabled = false; stopped = true;
}
$('go').onclick = () => { if (!mute) try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} setup(); stopped = false; R.on = true; $('go').disabled = true; $('raceMsg').textContent = ''; cv.focus({ preventScroll: true }); cv.scrollIntoView({ block: 'center' }); raf = requestAnimationFrame(tick); };
const tapJump = () => { if (R?.on && R.t > 3 && !jump(R.sheep[3])) R.want = .13; };
cv.onpointerdown = e => { e.preventDefault(); tapJump(); };
cv.onkeydown = e => { if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) tapJump(); } };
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
