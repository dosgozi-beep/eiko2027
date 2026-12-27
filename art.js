// 羊の見た目と、エピソード→着せ替えの判定。AIは使わず、この中のことば表だけで決めます。

// Geminiの画像ができたら、ここにファイル名を書くと自動で差し替わります（空のままなら内蔵イラスト）
const ART = {
  hero: 'assets/hero.webp',
  banner: 'assets/banner.webp',   // かくし芸大会バナー
  sheep: [0, 1, 2, 3, 4].map(i => `assets/sheep${i}.webp`),   // 成長5段階（透過）
  wear: { song: 'assets/wear_song.webp', word: 'assets/wear_word.webp', home: 'assets/wear_home.webp' },   // 着けたとき専用の絵
  hat: {}, item: {}, bg: {}       // 下でファイル名を入れます
};
for (const t of ['pray', 'word', 'song', 'tell', 'help', 'home', 'work', 'dare', 'thank', 'food', 'trip', 'star']) { ART.hat[t] = `assets/hat_${t}.webp`; ART.item[t] = `assets/item_${t}.webp`; }
for (const t of ['none', ...Object.keys(ART.hat)]) ART.bg[t] = `assets/bg_${t}.webp`;   // none = はじまりの牧場

// 12テーマ。words に単語を足すほど、当たりやすくなります
const THEMES = [
  { id: 'pray', name: '祈り', hat: 'ほしのナイトキャップ', item: 'ランタン', bg: '夜明けの丘',
    words: ['祈り','祈っ','祈る','祈祷','お祈り','明け方','早朝','徹夜','切に求め','とりなし','黙想','静まっ','対話','朝早く','夜明け'] },
  { id: 'word', name: 'みことば', hat: 'まるメガネ', item: 'ひらいた本', bg: '本の森',
    words: ['聖書','b読','bible','バイブル','御言葉','みことば','み言葉','箴言','詩篇','通読','説教','礼拝','暗唱','創世記','福音書','悟っ','悟り','気づき','読ん','読書','学んだ'] },
  { id: 'song', name: '賛美・音楽', hat: 'ヘッドホン', item: 'たてごと', bg: '虹のステージ',
    words: ['賛美','ミュージカル','コンサート','ライブ','リズム','映画','絵を描','イラスト','歌っ','歌う','歌を','うた','ピアノ','ギター','ドラム','楽器','演奏','作曲','作詞','合唱','聖歌隊','音楽','ダンス','踊っ','踊り','かくし芸','けん玉','けんだま','手品','漫才','一発芸','練習します'] },
  { id: 'tell', name: '伝道・友だち', hat: 'たんけん帽', item: 'メガホン', bg: 'にぎやかな町',
    words: ['伝道','証し','あかし','伝え','誘っ','招い','友達','友だち','友人','同僚','先輩','後輩','知り合い','新しい人','出会','話しかけ','連絡','再会','紹介'] },
  { id: 'help', name: '奉仕・手助け', hat: 'さんかく巾', item: 'ほうき', bg: '教会の庭',
    words: ['奉仕','雪かき','雪掻き','みんなで','席をゆず','ゆずっ','手伝','助け','掃除','片付け','かたづけ','準備','受付','送迎','案内','ボランティア','譲っ','拾っ','ゴミ','ごみ','親切','席を','設営','配信','教会学校'] },
  { id: 'home', name: '家族・愛', hat: 'ぐるぐるマフラー', item: 'ハートのクッション', bg: 'だんろの部屋',
    words: ['家族','両親','お母さん','お父さん','母に','父に','母と','父と','母が','父が','子ども','子供','息子','娘','祖父','祖母','おばあ','おじい','兄弟','姉','弟','妹','夫','妻','実家','帰省','仲直り','愛し','抱きしめ','赤ちゃん'] },
  { id: 'work', name: '仕事・勉強', hat: '学士帽', item: 'えんぴつ', bg: 'ひらめき教室',
    words: ['仕事','残業','研修','会社','職場','上司','部下','会議','営業','契約','プレゼン','勉強','受験','試験','テスト','合格','学校','大学','授業','宿題','レポート','資格','転職','就職','内定','面接','アルバイト','バイト'] },
  { id: 'dare', name: '挑戦・健康', hat: '王かん', item: 'たて', bg: '雲の上のお城',
    words: ['挑戦','チャレンジ','初めて','はじめて','乗り越え','克服','勝利','勝っ','勇気','あきらめ','諦め','やめられ','続け','継続','習慣','断食','早起き','運動','ランニング','ジョギング','走っ','走り','走る','ダイエット','腕立て','腹筋','スクワット','筋トレ','ストレッチ','散歩','癒','治っ','回復','元気に','健康','病気','風邪','悔い改め'] },
  { id: 'thank', name: '感謝・よろこび', hat: '花かんむり', item: 'はなたば', bg: '花ばたけ',
    words: ['感謝','ありがと','有難','有り難','嬉し','うれし','いい日','良い日','よかっ','良かっ','新しい服','買っ','喜び','喜ん','よろこ','楽しかっ','幸せ','しあわせ','恵み','恵まれ','祝福','泣い','涙','笑っ','笑顔','感動','おめでと','誕生日','贈り物','プレゼント','褒め'] },
  { id: 'food', name: '食べもの', hat: 'コック帽', item: 'おにぎり', bg: 'ピクニック',
    words: ['料理','ごはん','ご飯','ランチ','夕食','朝食','昼食','お弁当','弁当','おにぎり','お餅','おもち','お雑煮','おせち','鍋','カレー','ラーメン','パンを','ケーキ','お菓子','クッキー','食べ','食事','差し入れ','おいし','美味し','コーヒー','お茶'] },
  { id: 'trip', name: '自然・おでかけ', hat: 'むぎわら帽', item: 'カメラ', bg: '海とそら',
    words: ['自然','初日の出','花見','旅を','空が','夕日','夕焼け','朝日','日の出','星が','星空','月が','満月','富士山','山に','山へ','登山','海に','海へ','公園','旅行','ドライブ','雪が','雪を','虹が','鳥が','猫','犬','動物','花が','写真','景色','万物','電車','温泉'] },
  { id: 'star', name: 'ふしぎ', hat: 'おほしさま', item: 'たからばこ', bg: '星ぞら',
    words: ['奇跡','不思議','ふしぎ','偶然','たまたま','ちょうど','タイミング','夢を見','夢で','しるし','見つか','見つけ','守られ','導か','導き','備え','間に合','事故','奇遇','主管'] }
];
const T = Object.fromEntries(THEMES.map(t => [t.id, t]));
const SLOTS = ['item', 'hat', 'bg'];
const SLOT_NAME = { item: 'もちもの', hat: 'かぶりもの', bg: 'けしき' };

const norm = s => (s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };

// 文章 → テーマの順位。長い単語ほど強く数えます
function judge(text) {
  const s = norm(text), out = [];
  for (const t of THEMES) {
    let score = 0; const hit = [];
    for (const w of t.words) if (s.includes(norm(w))) { score += w.length > 2 ? 3 : 2; hit.push(w); }
    if (score) out.push({ id: t.id, score, hit });
  }
  return out.sort((a, b) => b.score - a.score);
}

// もらえるパーツを1つ決める。have = すでに持っている 'slot:theme' の集まり
function gift(text, chosen, have) {
  const rank = judge(text);
  const order = [...new Set([chosen, ...rank.map(r => r.id)].filter(Boolean))];
  if (!order.length) order.push('star');                       // どの単語にも当たらない → ふしぎ
  const start = have.size % 3;
  const slots = [0, 1, 2].map(i => SLOTS[(start + i) % 3]);    // もちもの→かぶりもの→けしき の順にまわす
  for (const th of order) for (const sl of slots) if (!have.has(sl + ':' + th)) return { slot: sl, theme: th, from: order[0] };
  const rest = THEMES.flatMap(t => slots.map(sl => ({ slot: sl, theme: t.id }))).filter(g => !have.has(g.slot + ':' + g.theme));
  if (rest.length) return { ...rest[hash(text) % rest.length], from: order[0] };
  return { slot: slots[0], theme: order[0], from: order[0] };
}

const LEVELS = [   // need は「けいけん」の数（計算は下の expOf）
  { need: 0, name: 'あかちゃん羊' }, { need: 20, name: 'こひつじ' }, { need: 120, name: 'もこもこ羊' },
  { need: 270, name: 'りっぱな羊' }, { need: 480, name: 'かがやく羊' }
];
// 羊の育ち具合。量より「続けた日」とエピソードが大きく効きます
const expOf = m => 20 * (+m.days || 0) + 10 * (+m.d || 0) + 15 * Math.min(20, +m.eps || 0) + Math.min(60, +m.b || 0) + Math.min(60, +m.p || 0);
const levelOf = n => LEVELS.reduce((a, l, i) => n >= l.need ? i : a, 0);

// ---------- 内蔵イラスト ----------
const I = '#46304f', st = `stroke="${I}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const HAT = {   // 頭のてっぺん(0,0)が基準
  pray: `<path d="M-24 6C-20-24 6-40 34-20L26-10C18-18 20-4 24 6Z" fill="#5a63c8" ${st}/><rect x="-28" y="0" width="56" height="12" rx="6" fill="#fff" ${st}/><circle cx="36" cy="-16" r="8" fill="#ffd23f" ${st}/>`,
  word: `<g fill="#fff8" ${st} transform="translate(4 30)"><circle cx="-11" cy="0" r="11"/><circle cx="15" cy="0" r="11"/><path d="M0 0h4M-22-2l-8-4" fill="none"/></g>`,
  song: `<path d="M-28 24C-32-18 32-18 28 24" fill="none" stroke="${I}" stroke-width="9"/><path d="M-28 24C-32-18 32-18 28 24" fill="none" stroke="#ff6b57" stroke-width="4"/><rect x="-36" y="14" width="14" height="24" rx="7" fill="#ff6b57" ${st}/><rect x="22" y="14" width="14" height="24" rx="7" fill="#ff6b57" ${st}/>`,
  tell: `<path d="M-22 4C-20-28 20-28 22 4Z" fill="#c99a55" ${st}/><ellipse cy="5" rx="36" ry="8" fill="#dcb271" ${st}/><path d="M-21-2h42" stroke="#7a4a2a" stroke-width="6"/>`,
  help: `<path d="M-30 12C-22-24 22-24 30 12C10 2-10 2-30 12Z" fill="#fff" ${st}/><g fill="#ff8fa8"><circle cx="-12" cy="-4" r="3.5"/><circle cx="4" cy="-10" r="3.5"/><circle cx="16" cy="0" r="3.5"/></g>`,
  home: `<g transform="translate(-6 50)"><path d="M-6 6l-6 30 14 2 6-28Z" fill="#e2554a" ${st}/><rect x="-26" y="-6" width="52" height="16" rx="8" fill="#ff6b57" ${st}/><path d="M-12-5v14M2-5v14M14-5v14" stroke="#fff" stroke-width="4"/></g>`,
  work: `<path d="M-18-4v14c10 8 26 8 36 0V-4Z" fill="#3d4a7a" ${st}/><path d="M0-22L40-6 0 8-40-6Z" fill="#53639f" ${st}/><path d="M30-8v20" fill="none" ${st}/><circle cx="30" cy="14" r="5" fill="#ffd23f" ${st}/>`,
  dare: `<path d="M-24 8L-28-20-12-8 0-28 12-8 28-20 24 8Z" fill="#ffd23f" ${st}/><g fill="#ff6b57"><circle cy="-3" r="4"/><circle cx="-14" cy="0" r="3"/><circle cx="14" cy="0" r="3"/></g>`,
  thank: `<g ${st}>${[[-26, 8, '#ff8fa8'], [-14, -4, '#ffd23f'], [0, -9, '#ff6b57'], [14, -4, '#fff'], [26, 8, '#b98bea']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><circle cx="${x}" cy="${y}" r="2.5" fill="#ffb02e" stroke="none"/>`).join('')}</g>`,
  food: `<path d="M-20 6V-8C-40-12-30-38-12-30C-6-44 16-42 16-30C36-34 38-10 20-8V6Z" fill="#fff" ${st}/><path d="M-20 0h40" stroke="#d9d0e2" stroke-width="3"/>`,
  trip: `<path d="M-20 4C-18-24 18-24 20 4Z" fill="#ffe08a" ${st}/><ellipse cy="6" rx="42" ry="9" fill="#ffd76a" ${st}/><path d="M-20-1h40" stroke="#4aa8e0" stroke-width="7"/>`,
  star: `<path d="M0 8V-8" ${st}/><path d="M0-42l7 13 14 2-10 10 2 14L0-10l-13 7 2-14-10-10 14-2Z" fill="#ffd23f" ${st}/>`
};
const ITEM = {  // 足もと(0,0)が基準
  pray: `<path d="M-8-40a8 10 0 0 1 16 0" fill="none" ${st}/><rect x="-13" y="-38" width="26" height="34" rx="6" fill="#ffe9a0" ${st}/><path d="M0-10c-8-6-4-14 0-20 4 6 8 14 0 20Z" fill="#ff9d3b"/><rect x="-16" y="-6" width="32" height="7" rx="3" fill="#7a4a2a" ${st}/>`,
  word: `<path d="M0-6C-8-14-22-14-28-10V-34C-20-38-8-36 0-28 8-36 20-38 28-34V-10C22-14 8-14 0-6Z" fill="#fff" ${st}/><path d="M0-28V-6M-21-26l13 3M-21-19l13 3M21-26l-13 3M21-19l-13 3" fill="none" stroke="${I}" stroke-width="2"/>`,
  song: `<path d="M-16 0C-24-24-20-44-6-48-2-34 14-34 20-44 24-22 14-8 6 0Z" fill="#ffcf5c" ${st}/><path d="M-8-4c-6-14-6-24-2-32 6 6 14 6 20 2 0 14-4 22-10 30Z" fill="#fff" ${st}/><path d="M-6-33l1 28M1-30L0-5M8-32L3-7" stroke="${I}" stroke-width="1.8"/>`,
  tell: `<path d="M-18-26L16-44V-4L-18-16Z" fill="#ff6b57" ${st}/><rect x="-26" y="-28" width="10" height="14" rx="3" fill="#fff" ${st}/><path d="M-10-14v12h9v-9" fill="#ffd23f" ${st}/><path d="M24-34l8-5M25-24h9M24-14l8 5" ${st}/>`,
  help: `<path d="M12-56L-4-22" stroke="${I}" stroke-width="9" stroke-linecap="round"/><path d="M12-56L-4-22" stroke="#c98d4d" stroke-width="4" stroke-linecap="round"/><path d="M-14-26L4-18 6 0H-28Z" fill="#ffd76a" ${st}/><path d="M-10-20L-18-1M-3-17L-6-1" stroke="${I}" stroke-width="2"/>`,
  home: `<path d="M0-2C-30-18-26-44-10-42-4-41 0-34 0-34S4-41 10-42C26-44 30-18 0-2Z" fill="#ff8fa8" ${st}/><path d="M-14-32c-4 3-4 8-2 11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  work: `<g transform="rotate(18)"><path d="M-7-14V-52H7V-14L0 0Z" fill="#ffd23f" ${st}/><path d="M-7-14L0 0 7-14Z" fill="#ffe7c7" ${st}/><rect x="-7" y="-58" width="14" height="10" rx="3" fill="#ff8fa8" ${st}/></g>`,
  dare: `<path d="M0-48L24-40C24-18 14-6 0 0-14-6-24-18-24-40Z" fill="#4aa8e0" ${st}/><path d="M0-40V-8M-16-28H16" stroke="#fff" stroke-width="7"/>`,
  thank: `<path d="M-14-26L0 0 14-26Z" fill="#fff" ${st}/><g ${st}><circle cx="-12" cy="-32" r="9" fill="#ff8fa8"/><circle cx="12" cy="-32" r="9" fill="#ffd23f"/><circle cy="-42" r="10" fill="#ff6b57"/><circle cy="-28" r="8" fill="#fff"/></g>`,
  food: `<path d="M0-42C12-42 30-10 24-4 18 1-18 1-24-4-30-10-12-42 0-42Z" fill="#fff" ${st}/><rect x="-10" y="-18" width="20" height="18" fill="#3b3350" ${st}/>`,
  trip: `<rect x="-26" y="-34" width="52" height="34" rx="7" fill="#7b6bd6" ${st}/><rect x="-14" y="-41" width="20" height="9" rx="3" fill="#7b6bd6" ${st}/><circle cy="-17" r="12" fill="#fff" ${st}/><circle cy="-17" r="6" fill="#4aa8e0"/><circle cx="18" cy="-27" r="3" fill="#ffd23f"/>`,
  star: `<path d="M-26-22C-26-44 26-44 26-22Z" fill="#c98d4d" ${st}/><rect x="-26" y="-22" width="52" height="22" rx="3" fill="#a86b35" ${st}/><path d="M-20-22c4-8 36-8 40 0Z" fill="#ffe27a"/><rect x="-6" y="-26" width="12" height="13" rx="3" fill="#ffd23f" ${st}/>`
};
const hill = (a, b) => `<path d="M0 150C70 118 150 128 220 146V230H0Z" fill="${a}"/><path d="M0 176C80 156 150 164 220 180V230H0Z" fill="${b}"/>`;
const cloud = (x, y, s, o = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><circle r="13"/><circle cx="16" cy="-5" r="16"/><circle cx="34" cy="0" r="12"/><rect x="-10" y="0" width="54" height="12" rx="6"/></g>`;
const dots = (n, f) => Array.from({ length: n }, (_, i) => f((i * 61 + 17) % 220, (i * 37 + 11) % 100, i)).join('');
const BG = {
  none: ['#8fdcff', '#dff6ff', cloud(20, 40, 1) + cloud(140, 60, .7) + hill('#a5e07c', '#83cf5c')],
  pray: ['#6f78d8', '#ffc9a3', `<circle cx="110" cy="136" r="34" fill="#fff0b8"/>` + dots(12, (x, y) => `<circle cx="${x}" cy="${y * .7}" r="1.8" fill="#fff"/>`) + hill('#7fae83', '#5f9670')],
  word: ['#bfeccb', '#f3ffe6', [10, 48, 176, 206].map((x, i) => `<g transform="translate(${x} ${40 + i % 2 * 14})"><rect x="-13" width="26" height="130" fill="#b98355"/>${['#ff8fa8', '#4aa8e0', '#ffd23f', '#7b6bd6'].map((c, j) => `<rect x="-19" y="${j * 22}" width="38" height="18" rx="3" fill="${c}"/>`).join('')}</g>`).join('') + hill('#a5e07c', '#83cf5c')],
  song: ['#ffd9ec', '#fff6d8', ['#ff6b57', '#ffb02e', '#ffe45c', '#7ccf5a', '#4aa8e0', '#9b7be0'].map((c, i) => `<circle cx="110" cy="165" r="${128 - i * 10}" fill="none" stroke="${c}" stroke-width="10"/>`).join('') + hill('#ffc2d6', '#ff9fbd')],
  tell: ['#a9e4ff', '#fff3da', [[4, 74, '#ff8f7a'], [44, 50, '#ffd76a'], [90, 80, '#8fd0f5'], [132, 44, '#ffa9c0'], [176, 68, '#b9a5f0']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="38" height="120" fill="${c}"/><path d="M${x - 4} ${y}l23-20 23 20Z" fill="#fff"/>` + [0, 1, 2].map(j => `<rect x="${x + 8}" y="${y + 12 + j * 24}" width="8" height="12" rx="2" fill="#fff"/><rect x="${x + 22}" y="${y + 12 + j * 24}" width="8" height="12" rx="2" fill="#fff"/>`).join('')).join('') + `<path d="M0 166H220V230H0Z" fill="#e9dcc8"/>`],
  help: ['#a9e4ff', '#e9fbff', cloud(20, 44, .9) + `<rect x="66" y="78" width="88" height="90" fill="#fffdf7"/><path d="M58 80L110 38 162 80Z" fill="#ff8f7a"/><path d="M110 8v28M101 17h18" stroke="#46304f" stroke-width="5"/><path d="M98 168v-34a12 12 0 0 1 24 0v34Z" fill="#c98d4d"/><circle cx="110" cy="96" r="10" fill="#8fd0f5"/>` + hill('#a5e07c', '#83cf5c')],
  home: ['#ffdcae', '#ffc78f', `<rect x="64" y="60" width="92" height="110" fill="#c9705a"/><rect x="56" y="50" width="108" height="14" rx="4" fill="#8f4a3c"/><path d="M80 170v-54a30 30 0 0 1 60 0v54Z" fill="#46304f"/><path d="M110 168c-26-8-20-34 0-54 20 20 26 46 0 54Z" fill="#ff9d3b"/><path d="M110 168c-12-6-8-20 0-30 8 10 12 24 0 30Z" fill="#ffe45c"/><path d="M0 166H220V230H0Z" fill="#d99a63"/><ellipse cx="110" cy="198" rx="96" ry="20" fill="#ff8f7a"/>`],
  work: ['#ffe9b8', '#fff7e2', `<rect x="26" y="30" width="168" height="92" rx="6" fill="#3f7d62" stroke="#c98d4d" stroke-width="7"/><g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M50 60h36M50 78h52M50 96h28"/><circle cx="150" cy="70" r="16"/><path d="M144 88v10h12V88M150 40v6M124 70h-6M182 70h-6"/></g><path d="M0 160H220V230H0Z" fill="#e0ae76"/>`],
  dare: ['#7cc7ff', '#e8f7ff', `<g fill="#fff"><rect x="70" y="60" width="80" height="80"/><rect x="54" y="44" width="24" height="96"/><rect x="142" y="44" width="24" height="96"/></g><path d="M50 46L66 16 82 46ZM138 46l16-30 16 30ZM86 62L110 28l24 34Z" fill="#ff6b57"/><path d="M98 140v-26a12 12 0 0 1 24 0v26Z" fill="#ffd23f"/>` + cloud(0, 150, 2) + cloud(80, 146, 2.2) + cloud(160, 154, 1.8) + `<path d="M0 166H220V230H0Z" fill="#fff"/>`],
  thank: ['#bdeaff', '#fff4fa', cloud(130, 40, .9) + hill('#a5e07c', '#83cf5c') + dots(26, (x, y, i) => `<g transform="translate(${x} ${146 + y * .8})"><circle r="6" fill="${['#ff8fa8', '#ffd23f', '#fff', '#b98bea'][i % 4]}"/><circle r="2.2" fill="#ff9d3b"/></g>`)],
  food: ['#a9e4ff', '#eafaff', cloud(24, 46, 1) + `<rect x="168" y="70" width="14" height="90" fill="#b98355"/><circle cx="175" cy="62" r="38" fill="#7ccf5a"/>` + hill('#a5e07c', '#83cf5c') + `<path d="M20 186L200 186 220 226H0Z" fill="#fff"/><path d="M62 186L50 226M110 186v40M158 186l12 40M10 206H210" stroke="#ff8f7a" stroke-width="9"/>`],
  trip: ['#6fcbff', '#e0f8ff', `<circle cx="172" cy="44" r="22" fill="#ffe45c"/>` + cloud(24, 50, 1) + `<path d="M0 120H220V230H0Z" fill="#3fa9dc"/><path d="M0 134q14-9 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0" fill="none" stroke="#fff" stroke-width="4"/><path d="M0 168C80 150 150 156 220 170V230H0Z" fill="#ffe3a6"/>`],
  star: ['#2d2a68', '#7a5fb8', dots(34, (x, y, i) => `<circle cx="${x}" cy="${y * 1.3}" r="${1.2 + i % 3}" fill="${i % 4 ? '#fff' : '#ffe45c'}"/>`) + `<path d="M190 24L120 70" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><circle cx="192" cy="23" r="6" fill="#ffe45c"/>` + hill('#5a63a8', '#474f8f')]
};

const img = (src, x, y, w, h) => `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"/>`;
// 羊の絵の寸法（元画像のpx）。w,h=大きさ hx=頭の中心 hw=頭の毛のはば k=表示倍率
const GEO = [
  { w: 167, h: 158, hx: 108, top: 0, hw: 84, k: 0.62 },
  { w: 202, h: 195, hx: 138, top: 0, hw: 90, k: 0.58 },
  { w: 258, h: 234, hx: 170, top: 0, hw: 126, k: 0.54 },
  { w: 280, h: 281, hx: 187, top: 0, hw: 132, k: 0.53 },
  { w: 306, h: 311, hx: 204, top: 14, hw: 142, k: 0.52 }
];
// かぶりものの位置。頭のはばを1としたとき w=はば r=縦横比 x=中心のずれ y=頭のてっぺんからの位置
const FIT = {
  pray: { w: 1.35, r: 1.299, x: 0.08, y: -0.5 },
  word: { w: 0.76, r: 1.843, x: 0.1, y: 0.4 },
  song: { w: 1.6, r: 1.4, x: 0.03, y: -0.13 },
  tell: { w: 1.45, r: 1.587, x: 0, y: -0.48 },
  help: { w: 1.35, r: 1.264, x: 0.03, y: -0.3 },
  home: { w: 1.02, r: 1.172, x: 0.04, y: 0.9 },
  work: { w: 1.45, r: 1.527, x: 0, y: -0.52 },
  dare: { w: 0.95, r: 1.476, x: 0, y: -0.42 },
  thank: { w: 1.25, r: 1.776, x: 0, y: -0.14 },
  food: { w: 1.1, r: 1.184, x: 0.03, y: -0.52 },
  trip: { w: 1.5, r: 1.699, x: 0, y: -0.46 },
  star: { w: 0.6, r: 1.197, x: -0.33, y: -0.12 }
};
let uid = 0;
// look = {lv:0-4, hat, item, bg}  opt.bare = 背景なし  opt.data = レース用に埋めこんだ画像
function sheep(look = {}, opt = {}) {
  const lv = look.lv || 0, id = 'g' + (++uid), g = GEO[lv], src = f => opt.data ? opt.data[f] : f, G = 202;
  let back = '';
  if (!opt.bare) {
    const b = BG[look.bg] || BG.none;
    const bi = ART.bg[look.bg || 'none'];
    back = bi ? `<image href="${bi}" width="220" height="220" preserveAspectRatio="xMidYMax slice"/>`
      : `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${b[0]}"/><stop offset=".75" stop-color="${b[1]}"/></linearGradient></defs><rect width="220" height="220" fill="url(#${id})"/>${b[2]}`;
  }
  const x = 92 - g.w * g.k / 2, y = G - g.h * g.k, body = src(ART.sheep[lv]), f = FIT[look.hat], hs = f && src(ART.wear[look.hat] || ART.hat[look.hat]), u = g.hw * g.k;
  const hw = f ? f.w * u : 0, hat = hs ? `<image href="${hs}" x="${(x + (g.hx + 0) * g.k + f.x * u - hw / 2).toFixed(1)}" y="${(y + g.top * g.k + f.y * u).toFixed(1)}" width="${hw.toFixed(1)}" height="${(hw / f.r).toFixed(1)}" preserveAspectRatio="none"/>` : '';
  const is = look.item && src(ART.item[look.item]);
  return `<svg viewBox="0 0 220 220" role="img" aria-label="${LEVELS[lv].name}">${back}<ellipse class="sh" cx="92" cy="${G - 2}" rx="${(g.hw * g.k * .95).toFixed(0)}" ry="7" fill="${I}" opacity=".16"/>${body ? `<image href="${body}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(g.w * g.k).toFixed(1)}" height="${(g.h * g.k).toFixed(1)}"/>` : ''}${hat}${is ? img(is, 158, 146, 58, 58) : ''}</svg>`;
}
const partIcon = (slot, th) => slot === 'bg'
  ? sheep({ bg: th, lv: 0 }).replace(/<ellipse class="sh"[\s\S]*<\/svg>/, '</svg>')
  : ART[slot][th] ? `<img src="${ART[slot][th]}" alt="">`
  : `<svg viewBox="-46 -${slot === 'hat' ? 50 : 66} 92 ${slot === 'hat' ? 110 : 76}" aria-hidden="true">${slot === 'hat' ? HAT[th] : ITEM[th]}</svg>`;
