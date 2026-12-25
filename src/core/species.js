// 団員の表。値（v）・演技できる回数（s）・ねだん（cost）はここに1回だけ書く。画面・用語集・テストもこの表から作る。
// kind：hane はねる／nage なげる／kugu くぐる／fuya ふやす／sasa ささえる
export const KINDS = {
  hane: { name: 'はねる', color: '#ff5a4e', note: '玉をはじき返す' },
  nage: { name: 'なげる', color: '#3aa0ff', note: '玉をつかんで、矢印の向きへ投げる' },
  kugu: { name: 'くぐる', color: '#ffb52e', note: '玉が通りぬけると、玉がすごくなる' },
  fuya: { name: 'ふやす', color: '#3ecb6c', note: '玉やコインをふやす' },
  sasa: { name: 'ささえる', color: '#c46bff', note: 'となりの団員を助ける' },
};
// from：はじめての巡業で、何番目の町から応募に来るか
export const SPECIES = {
  kuma: { name: 'どんぐま', animal: 'くま', kind: 'hane', v: 120, s: 5, cost: 3, r: 0.64, from: 0, short: '太鼓で玉をドンとはじく' },
  kan: { name: 'カンカン', animal: 'カンガルー', kind: 'hane', v: 130, s: 4, cost: 4, r: 0.62, from: 0, short: '玉をまっすぐ上へなぐり上げる' },
  pen: { name: 'ペンすけ', animal: 'ペンギン', kind: 'hane', v: 220, s: 6, cost: 4, r: 0.6, from: 0, short: '左右にすべって、広い所を受けもつ' },
  kirin: { name: 'のっぽ', animal: 'きりん', kind: 'hane', v: 260, s: 7, cost: 4, r: 0.32, bar: 1.2, dir: true, from: 1, short: '長い首で玉をはじく坂になる' },
  kaba: { name: 'どすこ', animal: 'かば', kind: 'hane', v: 420, s: 3, cost: 5, r: 0.96, from: 1, short: '体が大きくて、当てやすい' },
  zou: { name: 'パオ', animal: 'ぞう', kind: 'nage', v: 110, s: 3, cost: 4, r: 0.68, dir: true, throw: 15, hold: 0.3, from: 0, short: '鼻で吸いこみ、矢印の向きへ吹きとばす' },
  ashika: { name: 'オウオウ', animal: 'あしか', kind: 'nage', v: 100, s: 2, cost: 5, r: 0.64, dir: true, throw: 13, hold: 0.3, juggle: 3, from: 2, short: '鼻の上で3回はずませてから投げる' },
  saru: { name: 'ブランコ', animal: 'さる', kind: 'nage', v: 100, s: 3, cost: 6, r: 0.62, hold: 0.25, from: 3, short: 'まだ当てていない団員へ、玉を届ける' },
  neko: { name: 'ドカン', animal: 'ねこ', kind: 'nage', v: 300, s: 1, cost: 6, r: 0.7, dir: true, throw: 24, hold: 0.7, pierce: 0.75, from: 4, short: '大砲で撃ち出す。玉は団員をつきぬけて全員に当たる' },
  lion: { name: 'レオン', animal: 'ライオン', kind: 'kugu', v: 80, s: 4, cost: 5, r: 0.75, pass: true, fire: 4, from: 1, short: '火の輪。くぐった玉は、次の4回が2倍' },
  fuku: { name: 'ホロ', animal: 'ふくろう', kind: 'kugu', v: 120, s: 1, cost: 5, r: 0.75, pass: true, plus: 1, from: 3, short: '星の輪。くぐると、つなぎがもう1つふえる' },
  kuja: { name: 'フィナ', animal: 'くじゃく', kind: 'hane', v: 90, s: 2, cost: 6, r: 0.64, byMult: true, from: 4, short: 'つなぎが多いほど点が高い。最後に当てたい' },
  risu: { name: 'ポップ', animal: 'りす', kind: 'fuya', v: 50, s: 3, cost: 6, r: 0.6, pop: 4, from: 1, short: 'ポップコーンがはじけて、まわりにも当たる' },
  usagi: { name: 'ふえた', animal: 'うさぎ', kind: 'fuya', v: 80, s: 1, cost: 8, r: 0.64, kid: 1, from: 3, short: '帽子から、ちびころが1匹とび出す' },
  buta: { name: 'チャリン', animal: 'ぶた', kind: 'fuya', v: 40, s: 2, cost: 3, r: 0.62, coin: 1, from: 0, short: '当てるとコインが出る。1つの町で3枚まで' },
  tanu: { name: 'ポンポコ', animal: 'たぬき', kind: 'sasa', v: 60, s: 2, cost: 5, r: 0.64, shock: true, from: 2, short: '腹つづみで、となりの全員に芸をさせる' },
  nezu: { name: 'チュチュ', animal: 'ねずみ', kind: 'sasa', v: 50, s: 5, cost: 4, r: 0.5, aura: 0.5, from: 2, short: '楽隊。となりの団員の点が1.5倍' },
  alpa: { name: 'もこべん', animal: 'アルパカ', kind: 'sasa', v: 50, s: 5, cost: 5, r: 0.62, feed: 2, from: 4, short: 'お弁当。となりの団員が2回多く演技できる' },
  hamu: { name: 'クルル', animal: 'ハムスター', kind: 'hane', v: 90, s: 5, cost: 4, r: 0.6, grow: 0.02, from: 2, short: '当てるたびに芸が育つ。育った分は次の町でも残る' },
  kame: { name: 'マネリン', animal: 'カメレオン', kind: 'hane', v: 60, s: 5, cost: 5, r: 0.62, copy: 1.5, from: 5, short: 'ひとつ前の団員の点を、1.5倍でまねる' },
  nama: { name: 'ねぼすけ', animal: 'なまけもの', kind: 'hane', v: 0, s: 3, cost: 5, r: 0.64, third: 2400, from: 5, short: '3回目で起きて、すごい芸をする' },
};
export const IDS = Object.keys(SPECIES);
export const STAR_MAX = 5;
export const STAR_MUL = [0, 1, 1.8, 3, 5, 8];
export const TRAIN = [0, 4, 8, 14, 24]; // ★n から ★n+1 へ
export const NEAR = 2.45; // 「となり」の近さ
