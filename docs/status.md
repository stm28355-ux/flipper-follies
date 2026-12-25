# 状況（要約されても、ここから続けられるように書く）

- 心臓部：`src/core/`（species 団員21・table 舞台3・towns 町と親分・sim 公演の物理・run 巡業・player 手さばき・bot 人のまね）。済み。
- 立体：`src/gfx/`（beasts 形・faces 表情・toon 塗り・rig 動き・stage 舞台と客席 Crowd・fx 粒と光・view まとめ）。`View` の使い方：`await v.load(on)` → `v.setTent(id, TENTS)` → 毎コマ `v.frame(dt, show, { mode:'build'|'play', frac, sel, drag:{uid|slot,x,y}, hot:pad, slot, queueOn })`、出来事は `v.event(e, show)`、`v.setQueue(ids)`、`v.pick(px,py,h)`、`v.project(x,y,h)`、`v.portraits()`。

## 画面の決めごと（UI）

- 上の真ん中＝電光板 `#dmd`（200×34 の点）。下に団員の顔のランプ（全員光ると大団円）。左上＝町の看板・残りの玉・券。右上＝遊び方・図鑑・設定。
- 組む時（build）：右の赤じゅうたんに応募の列（前の5匹を雇える・後ろ3匹は次）。つまんで置く／押して選んで置き場所を押す。左下＝選んだ団員のカード（稽古・向き・ひかえへ・帰す）。下の真ん中＝丸い赤い「開演」。右クリックでひかえへ。
- 遊ぶ時（play）：マウス＝光、左クリック・右クリック＝左右のフリッパー（←→・A D でも）。スマホは下の左右を押すとフリッパー、上をなぞると光。コントローラーは左の棒が光、LB・RB。
- 開演を押す → ブランコがゆれる → 押すと玉が落ちる。玉を落とすと、また組める。

## 今

1.0.0 を公開（2026-12-26）。残っていることは docs/retrospective.md の終わり。

- 12/26 人の感想：点 2・また遊びたい いいえ。直さず、方針だけ立てた（`docs/fix-plan.md`）。どこまで直すかは人の答え待ち。
