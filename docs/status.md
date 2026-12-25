# 状況（要約されても、ここから続けられるように書く）

- 上限：週 95%・5時間枠 95%（12/26 00:14 開始時：週14%・5時間枠41%、枠の戻りは 01:30）。GitHub への公開は許可ずみ（人の頼み 12/26）。途中で人に聞かず 1.0.0 まで通す。返事は日本語。遅い計算は分けて同時に走らせる（1分以内）。
- python は使えない（ストアの空の入れ物）。書き換えは scratchpad の `edit.mjs <表.mjs>`（`export default [{f,a,b}]`、a は1か所だけに当たること）。
- 心臓部：`src/core/`（species 団員21・table 舞台3・towns 町と親分・sim 公演の物理・run 巡業・player 手さばき・bot 人のまね）。済み。
- 立体：`src/gfx/`（beasts 形・faces 表情・toon 塗り・rig 動き・stage 舞台と客席 Crowd・fx 粒と光・view まとめ）。`View` の使い方：`await v.load(on)` → `v.setTent(id, TENTS)` → 毎コマ `v.frame(dt, show, { mode:'build'|'play', frac, sel, drag:{uid|slot,x,y}, hot:pad, slot, queueOn })`、出来事は `v.event(e, show)`、`v.setQueue(ids)`、`v.pick(px,py,h)`、`v.project(x,y,h)`、`v.portraits()`。
- 測り：scratchpad の pow.mjs（`node pow.mjs まっすぐな人 16 run 1`）。同じ物を tools/bot.mjs に入れる。

## 画面の決めごと（UI）

- 上の真ん中＝電光板 `#dmd`（200×34 の点）。下に団員の顔のランプ（全員光ると大団円）。左上＝町の看板・残りの玉・券。右上＝遊び方・図鑑・設定。
- 組む時（build）：右の赤じゅうたんに応募の列（前の5匹を雇える・後ろ3匹は次）。つまんで置く／押して選んで置き場所を押す。左下＝選んだ団員のカード（稽古・向き・ひかえへ・帰す）。下の真ん中＝丸い赤い「開演」。右クリックでひかえへ。
- 遊ぶ時（play）：マウス＝光、左クリック・右クリック＝左右のフリッパー（←→・A D でも）。スマホは下の左右を押すとフリッパー、上をなぞると光。コントローラーは左の棒が光、LB・RB。
- 開演を押す → ブランコがゆれる → 押すと玉が落ちる。玉を落とすと、また組める。

## 次にやること（済んだら消す）

- 済み（12/26 01:30 ごろ）：画面を全部つないで遊べる（題名→したく→組む→公演→結果→町えらび→まとめ・図鑑・遊び方・設定）。`npm test`・`tools/check.mjs`（本物のマウスで通し）は通る。釣り合いは1回目が済み（かけだし：まっすぐ 14/14・はじめて 11/14、人気者：6/14・2/14・上手 12/14）。
- 測る道具（scratchpad）：`abl.mjs` 団員1匹の値打ち（ONLY=… で絞る）、`runs.mjs 回数 格 舞台 [1=全員]` 通しの勝率、`tent.mjs` 舞台の比、`stuck.mjs 舞台` 玉が止まる所、`snap.mjs フォルダ 幅x高さ 場面,場面 待ちms port` 写真、`grid.mjs 出力 列 幅 画像…` 並べる、`fps.mjs` 1秒の枚数。
1. 写真：1366×657・812×375・375×812・1024×768・1920×1080 を見て直す（場面は main.js の scene）
2. 音の大きさ（tools/sound.mjs）・でたらめ押し（tools/monkey.mjs）・初めての人の目で1区切り遊ぶ
3. tools/bot.mjs を新しい中身に（--mono の単調さ）、docs/plan.md の2つの表、test/effects
4. README・版 1.0.0 → 公開（stm28355-ux/flipper-follies、Pages）→ 成績表・ふり返り・顔の一覧・手順書・記憶
