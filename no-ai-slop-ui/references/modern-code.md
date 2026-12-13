# モダンな書き方（CSS・HTML・JS）

AI は古いコードを多く学んでいるので、指定しないと古い書き方・余計な書き方をする。ここに挙げる書き方を既定にする。プロジェクトに対応ブラウザや書き方の決まりがあれば、そちらが先。

対応ブラウザの情報は変わるので、使う前に Baseline（https://web.dev/baseline）か MDN で確かめる。下の「対応」は 2026年12月に調べた時点のもの。Chrome チームの Modern Web Guidance（https://github.com/GoogleChrome/modern-web-guidance）も、機能ごとのモダンな書き方の参考になる。

## CSS

### 色：空白区切りの `rgb()`

```css
/* 古い */
color: rgba(0, 0, 0, 0.5);
/* いま */
color: rgb(0 0 0 / 50%);
```

`hsl()`・`oklch()` も同じ書き方（`oklch(60% 0.12 250 / 80%)`）。色を作り分けるなら `oklch()` と `color-mix()` が扱いやすい。

### ネスト

```css
/* 古い */
.card { padding: 1rem; }
.card:hover { background: var(--surface-2); }
.card .title { font-weight: 600; }

/* いま */
.card {
  padding: 1rem;
  &:hover { background: var(--surface-2); }
  & .title { font-weight: 600; }
}
```

### メディアクエリーの範囲の書き方

```css
/* 古い：600px と 601px の間（600.5px など）で、どちらも当たらない隙間ができる */
@media (max-width: 600px) { … }
@media (min-width: 601px) { … }

/* いま：境目に隙間が無い */
@media (width <= 600px) { … }
@media (width > 600px) { … }
```

コンポーネントの大きさで変えるなら、メディアクエリーより `@container` を使う。

### スクロール連動のアニメーション

```css
/* JS の scroll イベントで進み具合を計算する代わりに */
.progress {
  animation: grow linear both;
  animation-timeline: scroll();
}
.reveal {
  animation: fade-in linear both;
  animation-timeline: view();
  animation-range: entry 0% cover 30%;
}
@keyframes grow { from { scale: 0 1; } to { scale: 1 1; } }
@media (prefers-reduced-motion: reduce) {
  .progress, .reveal { animation: none; }
}
```

対応：Chrome・Edge・Safari 26 以降。Firefox は確かめてから使う。動かないブラウザでも内容が見える形（最後の状態が既定）にしておく。

### 数値を丸める

`transition: 0.31s`・`scale(1.078)`・`letter-spacing: 0.0125em` のような細かい数は、体感に差が無ければ丸める（`0.3s`・`1.1`・`0`）。値は CSS のカスタムプロパティ（`--duration-fast: 0.15s`）にまとめ、同じ意味の値を1つにする。

### そのほか

- 余白・大きさは論理プロパティ（`margin-inline`・`padding-block`・`inset`）
- 見出しの折り返しは `text-wrap: balance`、本文は `text-wrap: pretty`
- 影・角丸・余白は、すべてのコンポーネントに同じ値を付けない。情報の重要度で階層を分ける

## HTML

### モーダルは `<dialog>` と invoker commands

```html
<!-- 古い：div・role="dialog"・aria-modal・JS で開閉とフォーカスの閉じ込め -->

<!-- いま：開閉は HTML の属性だけ -->
<button command="show-modal" commandfor="confirm">削除する</button>

<dialog id="confirm" closedby="any" aria-labelledby="confirm-title">
  <h2 id="confirm-title">この予約を削除しますか</h2>
  <p>削除すると元に戻せません。</p>
  <form method="dialog">
    <button value="cancel">やめる</button>
    <button value="delete">削除する</button>
  </form>
</dialog>
```

- `<dialog>` を `showModal()`（または `command="show-modal"`）で開くと、背景の操作の無効化・フォーカスの扱い・`Esc` で閉じるがブラウザで済む。`role="dialog"`・`aria-modal` を足さない
- `command` / `commandfor`：Chrome・Edge 135、Firefox 144、Safari 26.2 で対応（2025年12月に Baseline）
- `closedby="any"`（外側を押しても閉じる）：Chrome・Edge 134、Firefox 141 で対応。Safari は 2026年12月の時点で正式版に入っていない（27.3 のベータで対応）。Safari で外側を押して閉じる必要があるなら、`'closedBy' in HTMLDialogElement.prototype` が偽のときだけ背景のクリックで閉じる処理を足す。閉じさせたくない（入力中の内容を保護する）ときは `cancel` イベントで防ぐ
- ポップオーバー・メニューは `popover` 属性（`popovertarget`）で作る

### ARIA は最後の手段

「No ARIA is better than Bad ARIA」（ARIA を付けないほうが、間違った ARIA よりよい）。

```html
<!-- 古い：ページにナビが1つなのに名前を付ける → 「Main Navigation ナビゲーション」と重なって読まれる -->
<nav aria-label="Main Navigation">…</nav>
<!-- いま -->
<nav>…</nav>

<!-- 古い -->
<div role="group" aria-labelledby="ship-title" aria-describedby="ship-note">
  <div id="ship-title">配送方法</div>
  <div id="ship-note">土日は届きません</div>
  …
</div>
<!-- いま -->
<fieldset>
  <legend>配送方法</legend>
  <p>土日は届きません</p>
  …
</fieldset>
```

- `aria-label` が要るのは、同じ種類のランドマーク（`nav` が2つ以上など）を見分けるとき、文字の無いボタン（アイコンだけ）のときなど
- `div` に `role="button"` を付けず `<button>`、開閉は `<details>` / `<summary>`
- 付けたら、キーボードとスクリーンリーダー（VoiceOver・NVDA など）で実際に操作して確かめる

## JavaScript

### 現在のブラウザにある機能は存在チェックをしない

```js
// 古い
if (typeof CSS !== "undefined" && CSS.supports("display", "grid")) { … }
if ("ResizeObserver" in window) { const ro = new ResizeObserver(cb); … }

// いま
if (CSS.supports("display", "grid")) { … }   // そもそも grid なら確かめなくてよい
const ro = new ResizeObserver(cb);
```

`CSS`・`ResizeObserver`・`IntersectionObserver`・`fetch`・`Promise`・`URL`・`structuredClone` などは、存在チェックを書かない。存在チェックが要るのは、Baseline になっていない新しい機能だけ。

### Three.js

WebGPU と WebGL を自分で判定して切り替えない。`WebGPURenderer` だけを使えば、WebGPU が使えない環境では内部で WebGL 2 に切り替わる。

### HTML・CSS で済むことを JS で書かない

開閉（`<dialog>`・`popover`・`<details>`）、スクロール連動（`animation-timeline`）、見えたら動かす（`view()`）、スムーズスクロール（`scroll-behavior`）、フォームの検証（`required`・`pattern`・`:user-invalid`）は、まず HTML・CSS で書く。

冗長なコードを減らすことは、読む人（レビュアー）の負担を減らすことでもある。
