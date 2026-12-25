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

1. 画面：index.html・style.css・src/ui/（main・dmd・sounds・input・build・sheets・title・book）
2. 立体の写真を見て直す（動物を並べた写真、試合中の写真）
3. 釣り合い（団員ごとの有り無し・舞台ごと・格ごと）・効き目のテスト・単調さ・写真・でたらめ押し・下請けの確かめ1回
4. 公開（Pages）→ 成績表・ふり返り・手順書・記憶
