// 設定。公開前にここだけ書きかえます
const CONFIG = {
  title: '栄光期間 2027',
  start: '2027-01-01', days: 15,
  units: { b: ['B読', '章'], p: ['賛美', '曲'], d: ['明け方', '回'] },
  talentUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSdCwNNRnHBNsj7uuQmYqwX48vS8iIP1po0nYqHxNKkAuYLX4g/viewform',   // かくし芸大会の応募フォームURL（空なら「準備中」）
  raceAt: 10,             // B読の合計がこの章数になると、羊のレースが遊べます
  gameAt: 20,             // B読の合計がこの章数になると、便法ゲームが遊べます
  gameUrl: 'https://dosgozi-beep.github.io/benpo/',
  labAt: 30,              // B読の合計がこの章数になると、羊研究所が開きます
  labUrl: 'https://claude.ai/artifact/BKY17ASfoD7dnZ3EgtLpVS',
  sbUrl: 'https://wjdijotgwapifglefysv.supabase.co',
  sbKey: 'sb_publishable_qmRCXZsavKmxkcCxCpcZmw_nFJSRemp'   // 公開してよい鍵。表は直接読めず、決めた関数だけが使えます
};
// 公開版（GitHub Pages）だけが本番につながり、ほかの場所では見本モードになります
const DEMO = !CONFIG.sbUrl || !/github\.io$/.test(location.hostname);
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const DAYS = Array.from({ length: CONFIG.days }, (_, i) => { const [y, m, d] = CONFIG.start.split('-').map(Number); return iso(new Date(y, m - 1, d + i)); });
const store = { get(k, v) { try { return JSON.parse(localStorage.getItem('eiko27_' + k)) ?? v; } catch { return v; } }, set(k, v) { try { v === null ? localStorage.removeItem('eiko27_' + k) : localStorage.setItem('eiko27_' + k, JSON.stringify(v)); } catch {} } };
// 「今日」は日本時間で決めます。見本モードでは期間の6日目として動きます
let trialDay = null;   // お試し中だけ、サーバーが決めた日で動きます
const today = () => trialDay ? trialDay : DEMO ? DAYS[5] : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());

const ERR = { code: '合言葉がちがいます。', pin: 'この名前は登録ずみで、暗証番号がちがいます。はじめての人は、別の名前にしてください。番号を忘れた人は、運営に声をかけてください。', lock: '何回もまちがえたため、10分ほどお休み中です。', name: '名前は1〜12文字にしてください。', auth: 'もう一度ログインしてください。', day: 'この日はまだ入力できません。', full: '1日に書ける自由枠は5つまでです。', text: '自由枠は1〜300文字で書いてください。' };

async function rpc(fn, args, keepalive = false) {
  let r;
  try { r = await fetch(`${CONFIG.sbUrl}/rest/v1/rpc/${fn}`, { method: 'POST', keepalive, headers: { 'Content-Type': 'application/json', apikey: CONFIG.sbKey, ...(CONFIG.sbKey.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + CONFIG.sbKey }) }, body: JSON.stringify(args) }); }
  catch { throw new Error('通信できませんでした。電波のよいところで、もう一度お試しください。'); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error('保存できませんでした。少し待って、もう一度お試しください。');
  if (j.error) { const e = new Error(ERR[j.error] || 'うまくいきませんでした。'); e.code = j.error; throw e; }
  return j;
}
const live = {
  tok: () => store.get('token', null),
  async check(code) { try { await rpc('kikan_login', { p_code: code, p_name: '', p_pin: '', p_new: false }); } catch (e) { if (e.code !== 'name') throw e; } },   // 名前が空なので登録はされず、合言葉だけ確かめます
  // はじめての名前なら登録。もうある名前なら、暗証番号が合えばつづきから入れます
  async login(code, name, pin) {
    const go = p_new => rpc('kikan_login', { p_code: code, p_name: name, p_pin: pin, p_new }); let j;
    try { j = await go(true); } catch (e) { if (e.code !== 'taken') throw e; j = await go(false); }
    store.set('token', j.token);
  },
  state() { return rpc('kikan_state', { p_token: this.tok() }); },
  saveLog(day, l) { return rpc('kikan_save_log', { p_token: this.tok(), p_day: day, p_b: l.b, p_p: l.p, p_d: l.d }, true); },
  addEp(e) { return rpc('kikan_add_ep', { p_token: this.tok(), p_day: e.day, p_text: e.text, p_slot: e.slot, p_theme: e.theme, p_public: e.public }); },
  more(skip) { return rpc('kikan_more', { p_token: this.tok(), p_skip: skip }); },
  delEp(id) { return rpc('kikan_del_ep', { p_token: this.tok(), p_id: id }); },
  setMe(look, hidden) { return rpc('kikan_set_me', { p_token: this.tok(), p_look: look, p_hidden: hidden }); }
};

// 見本モード：この端末の中だけで動きます
const demo = {
  tok: () => 'demo',
  db() {
    const d = store.get('demo3', null) || this.mem; if (d) return this.mem = d;
    const names = ['モコ', 'ユズ', 'レモン', 'そら', 'ムギ', 'ココ', 'ナギ', 'みかん', 'ポポ', 'アオ', 'きなこ', 'はる'];
    const th = THEMES.map(t => t.id);
    const members = names.map((name, i) => ({ id: 'm' + i, name, look: { hat: th[i], item: th[(i * 5 + 2) % 12], bg: th[(i * 7 + 4) % 12] }, eps: [10, 6, 3, 7, 1, 4, 2, 0, 5, 3, 1, 2][i], b: 62 - i * 5 + i % 3 * 3, p: 20 + (i * 17) % 41, d: 5 - (i * 2) % 6, days: 5 - i % 3, hidden: i === 6 }));
    const ep = (i, day, text, slot, theme) => ({ id: 'e' + i, member: 'm' + i, name: names[i], day: DAYS[day], text, slot, theme, public: true });
    const eps = [
      ep(1, 4, '毎日、寝る前に家族の皿洗いを手伝います！', 'item', 'help'),
      ep(3, 4, '毎朝、散歩しながら賛美します！', 'bg', 'trip'),
      ep(0, 3, 'しばらく会えていない友だちに、1日1人連絡します！', 'item', 'tell'),
      ep(5, 2, '毎日、母に電話して話します！', 'hat', 'home')];
    this.mem = { me: { id: 'me', name: 'あなた', hidden: false, look: { hat: 'thank', item: 'word', bg: '' } }, members, eps: [{ id: 'x1', member: 'me', name: 'あなた', day: DAYS[1], text: '毎日、心に残った御言葉をノートに書きます！', slot: 'item', theme: 'word', public: true }, { id: 'x2', member: 'me', name: 'あなた', day: DAYS[3], text: '1日1回、だれかに感謝を伝えます！', slot: 'hat', theme: 'thank', public: true }, ...eps], logs: { [DAYS[0]]: { b: 5, p: 4, d: 1 }, [DAYS[1]]: { b: 8, p: 3, d: 1 }, [DAYS[2]]: { b: 4, p: 6, d: 0 }, [DAYS[3]]: { b: 10, p: 5, d: 1 }, [DAYS[4]]: { b: 6, p: 4, d: 1 } } };
    return this.mem;
  },
  put() { store.set('demo3', this.mem); },
  async state() {
    const d = this.db(), l = Object.values(d.logs), sum = k => l.reduce((a, x) => a + x[k], 0), mine = d.eps.filter(e => e.member === 'me');
    const me = { ...d.me, eps: mine.length, b: sum('b'), p: sum('p'), d: sum('d'), days: l.filter(x => x.b || x.p || x.d).length };
    return { me: d.me, logs: d.logs, members: [me, ...d.members].map(m => m.hidden && m.id !== 'me' ? { ...m, name: null, look: {} } : m), eps: d.eps.slice().sort((a, b) => b.day.localeCompare(a.day)) };
  },
  async saveLog(day, l) { this.db().logs[day] = l; this.put(); },
  async addEp(e) { this.db().eps.unshift({ ...e, id: 'x' + Date.now(), member: 'me', name: 'あなた' }); this.put(); },
  async more() { return { eps: [] }; },
  async delEp(id) { const d = this.db(); d.eps = d.eps.filter(e => e.id !== id || e.member !== 'me'); this.put(); },
  async setMe(look, hidden) { Object.assign(this.db().me, { look, hidden }); this.put(); },
  reset() { store.set('demo3', null); this.mem = null; }
};
const api = DEMO ? demo : live;
