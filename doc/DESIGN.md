# Design — nomadoor-blog

実装されているデザインの記録。コードが正とする。

---

## 1. ビジュアルテーマ

「綴じノート」をモチーフにした静的ブログ。

`.bound-paper` クラスで表現される「紙の束」が視覚的なコアで、左辺が薄く右辺が丸い非対称の border-radius（左 7px、右 30px）と、CSS内のSVGマスクで描かれたリング綴じ装飾がサイトの個性になっている。

背景はくすんだクールグレー (`#c9cac5`)、ペーパー面は純白 (`#fff`)。コーラル系のアクセントカラー (`#f96a5b`) がリンク・見出し左バー・リスト記号などに一貫して使われ、温かみを加える。

---

## 2. カラーパレット

CSS カスタムプロパティによって定義。`data-theme` 属性で切り替える。

### ライトテーマ（デフォルト）

| 変数               | 値                       | 用途                        |
| ------------------ | ------------------------ | --------------------------- |
| `--bg`             | `#c9cac5`                | ページ背景                  |
| `--paper`          | `#fff`                   | カード・ペーパー面           |
| `--text`           | `#090909`                | 本文・見出し                |
| `--muted`          | `#8d8d8d`                | 補助テキスト                |
| `--line`           | `#EBEBEB`                | 境界線                      |
| `--accent`         | `#f96a5b`                | リンク強調・装飾            |
| `--caret`          | `#f96a5b`                | 検索入力のソフトキャレット   |
| `--focus`          | `#246bfe`                | キーボードフォーカスリング   |
| `--logo`           | `#050505`                | ロゴ                        |
| `--control-bg`     | `rgba(255,255,255,0.82)` | ヘッダー検索・コントロール背景 |
| `--control-text`   | `#111`                   | コントロール内テキスト       |
| `--control-icon`   | `#b7b7b7`                | 検索アイコン                |
| `--menu-hover`     | `#f5f5f5`                | メニューホバー背景           |
| `--caption`        | `#c9c9c9`                | キャプション・画像説明文     |
| `--soft-text`      | `rgba(0,0,0,0.42)`       | 空状態など薄いテキスト      |
| `--nav-muted`      | `#c6c6c6`                | 記事前後ナビ                |
| `--toc-muted`      | `#9a9a9a`                | 目次の非アクティブリンク    |
| `--media-dark`     | `#111`                   | 動画フレーム背景             |
| `--avatar-bg`      | `#ffd511`                | アバター背景色               |

### ダークテーマ

| 変数               | 値          | 用途                   |
| ------------------ | ----------- | ---------------------- |
| `--bg`             | `#20221f`   | ページ背景（暗緑灰）   |
| `--paper`          | `#292a27`   | カード・ペーパー面     |
| `--text`           | `#e2ded4`   | 本文・見出し（暖白）   |
| `--muted`          | `#a19d94`   | 補助テキスト           |
| `--line`           | `#3d3e39`   | 境界線                 |
| `--caret`          | `#ff8a7f`   | ソフトキャレット       |
| `--focus`          | `#9cbcff`   | フォーカスリング       |
| `--logo`           | `#e6e1d7`   | ロゴ                   |
| `--avatar-bg`      | `#d8b80f`   | アバター背景色         |
| （その他は上表に準じてダーク調整） | | |

### テーマ切り替えの仕様

- 初期値：`system`（JSでlocalStorageを確認、未設定なら `system`）
- `data-theme="system"` 時は CSS `prefers-color-scheme` に委ねる
- `localStorage` キー：`nomadoor-theme`

---

## 3. タイポグラフィ

### フォントスタック

```
"Plus Jakarta Sans", "Zen Kaku Gothic New", "Hiragino Sans", "Yu Gothic", "Meiryo", system-ui, sans-serif
```

Google Fonts で `Plus Jakarta Sans`（400/500/600/700）と `Zen Kaku Gothic New`（400/500/700）を読み込む。

コード：`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

### ベース設定

| 項目          | 値     |
| ------------- | ------ |
| ベースサイズ  | 15px   |
| ベースウェイト | 500    |
| 行の高さ      | 1.65   |

### 記事本文

| 項目          | 値     |
| ------------- | ------ |
| サイズ        | 1rem（15px） |
| ウェイト      | 500    |
| 行の高さ      | 1.72   |
| 最大幅        | `--article-text-width: 620px` |

### 見出し（prose内）

| 要素 | サイズ      | ウェイト | 色              | 備考                             |
| ---- | ----------- | -------- | --------------- | -------------------------------- |
| h1   | clamp(21px, 2.1vw, 27px) | 700 | `--text` | 記事タイトル、max-width 19em     |
| h2   | 21px        | 700      | `--text`        | 左に `--accent` バー（3px）      |
| h3   | 16px        | 700      | `--accent`      |                                  |
| h4   | 15px        | 700      | `--text`        |                                  |

---

## 4. レイアウト

### シェル幅

```
--shell: 840px
width: min(var(--shell), calc(100% - 2rem))
```

### 記事ページ

- グリッド：`article` エリア + `related` エリアの縦並び
- 記事本文幅：`--article-text-width: 620px`（中央寄せ）
- 目次レール：`position: fixed`、シェル右外（`calc(50% + (var(--shell) / 2) + 34px)`）、幅 190px
- 目次は 1100px 以下で非表示

### ホームページ

- カードグリッド：デフォルト 4カラム
  - 860px 以下：3カラム
  - 640px 以下：2カラム
  - 420px 以下：1カラム
- カード間隔：`--home-card-gap: 11px`

### ペーパーパディング

```
--paper-pad-x: 55px（640px以下は 1.35rem）
--paper-pad-y: clamp(2.25rem, 5vw, 4.4rem)（640px以下は 2rem）
```

### ヘッダー高さ

```
--header-height: 78px（640px以下は 64px）
```

---

## 5. コンポーネント

### ヘッダー（`.site-header`）

- `position: sticky; top: 0; z-index: 50`
- 背景：`--bg`（透過なし）
- 構成：ロゴ（左）、検索ボックス + テーマトグル + 言語メニュー（右）

### バウンドペーパー（`.bound-paper`）

サイトの視覚的コア。

```css
border-radius: 7px 30px 30px 7px;  /* --paper-radius-left / right */
border: 2px solid var(--line);
background: var(--paper);
```

`.bound-paper__rings` は CSS 内蔵のSVGマスクを縦にリピートして、ノート綴じのリング穴を表現する（幅 48px、ピッチ `--ring-pitch: 92px`）。

### カード（`.page-card`）

- サムネイル：`aspect-ratio: 16 / 9.6`、`border-radius: 9px`
- タイトル：13px / weight 700
- サムネイルなしの場合は `.page-card__thumb-fallback`（空の面）

### 検索（ヘッダー / 記事一覧）

- ヘッダー検索：インクリメンタル、JSONインデックス遅延ロード（`/search/index-ja.json`）、検索履歴 localStorage 保存（キー：`nomadoor-search-history:ja`）
- 一覧検索：クライアントサイドでカード DOM をフィルタリング、URL パラメータ（`?q=`）と同期

#### ソフトキャレット

検索入力欄では CSS の caret を非表示にし、Canvas API で文字幅を測定して独自の `<span class="search-caret">` を絶対位置配置する。点滅は CSS `animation` で制御。

### 言語メニュー（`.language-menu`）

- `aria-haspopup` / `aria-expanded` 対応
- キーボード：Escape で閉じる、Arrow Up/Down でフォーカス移動

### テーマトグル（`.theme-toggle`）

- 月アイコン（ダーク時）/ 太陽アイコン（ライト時）の2アイコン構成
- 現在のテーマで不要なアイコンは `display: none`

### 目次（`.toc-rail`）

- JS で `.article__body h2, h3` を走査してDOMに生成
- スクロール追従（rAFスロットリング）
- クリック時：スムーズスクロール + ロック（1400ms）で競合防止
- `scrollend` イベントでロック即時解除

### 外部リンク処理

JS が全 `a[href]` を走査し、外部URLに `target=_blank` / `rel=noopener noreferrer` を付与。`.article__body` 内の外部リンクにはさらに外部リンクアイコン SVG を末尾挿入。

### プリフェッチ

- hover（40ms delay）/ focus（40ms）/ touchstart（0ms）/ IntersectionObserver（160ms、rootMargin 180px）でトリガー
- `<link rel="prefetch" as="document">` を動的挿入
- 最大 10ページまで

---

## 6. アニメーション・トランジション

### ページ遷移

View Transitions API を使用。

```css
@view-transition { navigation: auto; }
```

フェードイン/アウト（duration 180ms、`cubic-bezier(0.4, 0, 0.2, 1)`）。`prefers-reduced-motion` 時は無効化。

### 言語メニュー

`opacity` + `visibility` + `translateY(-5px)` → `translateY(0)` の CSS トランジション。

---

## 7. Gyazo 画像レンダリング

Markdown-it カスタムレンダラー。`{gyazo=モード}` 記法で3モードに切り替わる。

| モード   | 出力          | 属性                                    |
| -------- | ------------- | --------------------------------------- |
| `image`  | `<figure>` + `<img>` | `loading="lazy" decoding="async"` |
| `loop`   | `<figure>` + `<video>` | `muted loop autoplay playsinline` |
| `player` | `<figure>` + `<video>` | `controls playsinline preload="metadata"` |

Gyazo URL から ID を抽出し、`https://i.gyazo.com/{id}.png` / `.mp4` に変換。

`{% mediaRow %}` ショートコードで画像と本文を横並びにする `media-inline` レイアウトも利用可能（`align: left|right`、`width` %指定）。

---

## 8. レスポンシブブレークポイント

| 幅         | 主な変化                                          |
| ---------- | ------------------------------------------------- |
| 1100px以下 | 目次レール非表示                                  |
| 860px以下  | カードグリッド 4→3カラム                          |
| 640px以下  | カードグリッド 3→2カラム、ペーパーパディング縮小、ヘッダー高さ縮小 |
| 420px以下  | カードグリッド 2→1カラム、記事前後ナビ縦積み      |

---

## 9. アクセシビリティ

- Skip link（`.skip-link`）でメインコンテンツへジャンプ
- `prefers-reduced-motion` 対応（View Transitions 無効化）
- `aria-label` / `aria-current` / `aria-expanded` / `aria-haspopup` / `role="menu"` を各コンポーネントで使用
- フォーカスリング：`outline: 3px solid var(--focus); outline-offset: 3px`

---

## 10. 関連記事スコアリング（`.eleventy.js`）

ビルド時に各記事の関連記事を最大4件算出する。

| 要素           | 重み                                              |
| -------------- | ------------------------------------------------- |
| タグ一致       | `14 × log((記事数+1)/(タグ出現数+1)) + 1`（IDF重み付け） |
| リンク先一致   | 10点/件                                           |
| テキスト語句一致 | 0.65点/語、最大8点                               |
| 2-hopリンク    | `sqrt(fromCurrent × toCandidate) × 1.7`、最大10点 |

スコアが0の場合は新着順にフォールバック。
