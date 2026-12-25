// 町のしかけ。どれも「やっかい」と「おいしい」が対になる。
export const TWISTS = {
  none: { name: 'はじまりの町', icon: 'flag', bad: '', good: '', text: 'しかけのない、ふつうの町' },
  balloon: { name: '風船の町', icon: 'balloon', balloon: true, text: '風船がのぼる。割ると点、金の風船はコイン' },
  wind: { name: '風の町', icon: 'wind', wind: 7, text: '横風が玉を流す。風の間は点が1.5倍' },
  dark: { name: 'まっくら町', icon: 'moon', light: 4, dark: true, text: '光の外は見えない。光の中の芸は4倍' },
  snow: { name: '雪の町', icon: 'snow', snow: true, text: '当てるほど玉が雪でふくらみ、点もふえる' },
  fuwa: { name: 'お月さまの町', icon: 'star', g: 0.6, up: 5, text: '玉がふわふわ。光で上へ持ち上げられる' },
  twins: { name: 'ふたごの町', icon: 'twins', twins: true, text: 'ちびころ2匹が、いつもいっしょに出る' },
  pop: { name: 'おかしの町', icon: 'pop', popAll: true, value: 0.8, text: 'だれに当ててもポップコーンが出る。点は0.8倍' },
  king: { name: '王さまの町', icon: 'crown', mult: 2, stamina: -1, text: 'つなぎが3倍から始まる。団員は1回早くつかれる' },
};
export const TWIST_IDS = Object.keys(TWISTS).filter((k) => k !== 'none');
export const BOSSES = {
  crow: { name: 'カラス団', kind: 'crow', every: 7, text: 'カラスが、いちばんかせぐ団員のぼうしをうばう。玉を当てると取り返せる' },
  king: { name: 'わらわない大王', kind: 'yawn', every: 10, need: 4, text: '大王のあくびで、横1列がねむる。つなぎ4より下の拍手は半分' },
};
