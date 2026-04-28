# OPS.md

## 0. 位置づけ

このファイルは、このサイトの実装仕様書である。

* `AGENTS.md` は最上位の原則を定義する
* `OPS.md` はその原則を、実装・運用可能な形に落とす
* `design.md` は見た目のルールとデザインシステムを定義する
* `content-pipeline.md` は WordPress からのデータ変換手順を定義する

以後、構造・URL・メタデータ・ビルド方法・メディア埋め込み記法に関する判断は、このファイルを基準にする。

---

## 1. 実装方針

### 1.1 基本構成

* 静的サイトとして構築する
* SSG は Eleventy (11ty) を使う
* テンプレートは Nunjucks を使う
* クライアント側は素の HTML / CSS / JavaScript で構成する
* JavaScript は ESM で書く
* UI は最小限とし、クライアント側 JS は拡張として扱う

### 1.2 このサイトの前提

* ブログ的な記事公開サイトである
* 構造はフラットに保つ
* 階層カテゴリは持たない
* 一覧は更新日順を基本とする
* タグは軽いフィルタのために使う
* 記事カードは最小表示に留める

---

## 2. ディレクトリ方針

このプロジェクトでは、`/doc` を仕様の単一参照点として扱う。

想定構成:

```text
root/
  AGENTS.md
  package.json
  .eleventy.js

  doc/
    ops.md
    DESIGN.md
    content-pipeline.md

  src/
    _data/
    content/
      ja/
      en/
    layouts/
    includes/
    assets/
      css/
      js/
      images/
      logo/

  _site/
```

### 2.1 ルール

* 実装コードは `src/` に置く
* 仕様・運用文書は `doc/` に置く
* 出力先は `_site/` とする
* テンプレート・スタイル・スクリプトの責務は分離する

---

## 3. URL / 言語構造

### 3.1 URL ルール

URL は言語プレフィックス付きのフラット構造とする。

```text
/{lang}/
/{lang}/{slug}/
```

例:

```text
/ja/
/ja/example-post/
/en/
/en/example-post/
```

### 3.2 ルール

* `lang` は URL に必ず含める
* 初期運用は `ja` を主とする
* 将来的に `en` を追加できる構造にする
* `slug` は ASCII の kebab-case を基本とする
* `slug` は恒久IDとして扱う
* `slug` は安易に変更しない

### 3.3 ルート `/`

`/` の扱いは次のどちらかとする。

1. `/ja/` へリダイレクト
2. 保存済み言語設定またはブラウザ言語から `/ja/` または `/en/` に振り分け

初期段階では単純さを優先し、`/ja/` へのリダイレクトでよい。

---

## 4. コンテンツモデル

### 4.1 ファイル形式

* 記事は Markdown で管理する
* 各記事は 1 ファイル 1 ページとする
* 画像や動画は本文中で参照する

### 4.2 front matter

最低限の front matter は以下とする。

```yaml
---
title: "記事タイトル"
date: 2026-04-21
lang: ja
slug: example-post
tags:
  - comfyui
  - workflow
thumbnail: /assets/images/example-post/cover.webp
---
```

### 4.3 front matter ルール

* `title` は必須
* `date` は必須
* `lang` は必須
* `slug` は必須
* `tags` は任意だが、使う場合は配列にする
* `thumbnail` は任意
* `description` は必要になったときのみ追加可能だが、カード表示には使わない

### 4.4 メタデータの役割

* `date`: 一覧ソートの基準
* `tags`: フィルタ用
* `thumbnail`: カード表示用画像
* `slug`: URL / 記事識別子
* `lang`: 言語切り替え時の対応付け用

---

## 5. 一覧ページの仕様

### 5.1 トップページ構成

トップページは以下の順序で構成する。

1. ヘッダー
2. イントロ文（サイト説明・自己紹介）
3. ページ一覧

### 5.2 一覧の並び順

* デフォルトは更新日降順
* 手動 pin / pinned セクションは設けない
* 特別扱いの一覧セクションは持たない

### 5.3 カード表示

カードに表示する要素は最小限とする。

表示要素:

* サムネイル画像
* タイトル
* タグ（軽いフィルタ導線として表示）

表示しないが保持するメタデータ:

* date
* slug
* lang
* その他必要な front matter

### 5.4 カードの data 属性

クライアント側で扱うため、カードには必要な data 属性を付与する。

例:

```html
<article
  class="page-card"
  data-date="2026-04-21"
  data-tags="comfyui,workflow"
  data-slug="example-post"
  data-lang="ja"
>
```

---

## 6. ページネーションと infinite scroll

### 6.1 方針

* 内部実装はページネーション前提とする
* UI 上は infinite scroll として扱う
* JavaScript が無効でも次ページへ到達できる構造を維持する

### 6.2 1ページ件数

* 初期値は 12 件または 16 件を基本とする
* 実測で問題がなければ 20 件まで許容
* 初期表示は軽さを優先する

### 6.3 実装

* Eleventy 側でページネーション済みページを生成する
* フロント側で `IntersectionObserver` を使って次ページを読み込む
* 読み込んだカードを既存一覧に追加する

### 6.4 劣化時の成立条件

* JS 無効時は通常のページ送りで閲覧可能であること
* infinite scroll は拡張機能であり、必須機能ではない

---

## 7. タグフィルタ

### 7.1 方針

* タグは軽い絞り込み機能として扱う
* タグは階層化しない
* タグ専用のカテゴリページは作らない
* タグはカード上に表示する

### 7.2 実装

* 各カードの `data-tags` を参照してフィルタする
* タグクリックで表示中カードを絞り込む
* 初期段階では複雑な AND / OR 検索は持たない
* テキスト検索は初期実装では必須ではない

---

## 8. 記事ページの仕様

### 8.1 構成

記事ページは以下の順序を基本とする。

1. ヘッダー
2. タイトル
3. 本文
4. 関連ページ（必要であれば）

### 8.2 最小ルール

* 本文の可読性を最優先する
* トップページのカード的な見た目を記事本文に持ち込まない
* タグ・日付・言語切り替えなどの補助UIは本文の邪魔をしない位置に置く

### 8.3 関連ページ

* 将来的に導入する場合は、同タグの記事を数件表示する
* 初期段階では省略可能

---

## 9. テーマ切り替え

### 9.1 モード

テーマは 3 モードとする。

```text
system / light / dark
```

### 9.2 実装

* `html` 要素に `data-theme` を付与する
* CSS 変数でテーマ差分を切り替える

例:

```html
<html data-theme="dark">
```

### 9.3 永続化

* ユーザー選択は `localStorage` に保存する
* 保存値がない場合は `system` とする

---

## 10. 言語切り替え

### 10.1 方針

* ヘッダーに言語切り替え UI を置く
* 同一 `slug` の別言語ページへ遷移する
* 対応ページが存在しない言語は選択肢を出さない、または未対応として扱う

### 10.2 ルール

* `ja/example-post` と `en/example-post` は同じページIDとして扱う
* 同一 slug は言語間で揃える
* 翻訳途中の扱いは `content-pipeline.md` 側で定義する

---

## 11. JavaScript の責務

JavaScript の責務は以下に限定する。

* infinite scroll
* タグフィルタ
* テーマ切り替え
* 言語切り替えの補助
* 必要最小限の UI 状態管理

JavaScript で持たないもの:

* 本文生成
* 記事一覧の基礎データ生成
* 複雑なアプリ状態
* フレームワーク依存のコンポーネント管理

---

## 12. ビルド / 開発コマンド

`Comfy-with-ComfyUI` と同様に、`package.json` scripts を入口とする。

### 12.1 scripts

基本形:

```json
{
  "scripts": {
    "dev": "eleventy --serve --port=8080 --input=src --output=_site",
    "dev:watch": "eleventy --watch --input=src --output=_site",
    "build": "eleventy --input=src --output=_site"
  }
}
```

### 12.2 使い分け

* `npm run dev`: 通常のローカル開発
* `npm run dev:watch`: 監視ビルドのみ確認したいとき
* `npm run build`: 本番ビルド

### 12.3 出力先

* ビルド出力は `_site/` とする

---

## 13. Gyazo / 画像 / 動画の扱い

### 13.1 方針

* 画像と動画は、ローカルアセットと外部メディアを併用してよい
* 特に動画は Gyazo 併用を許可する
* Gyazo 記法は `Comfy-with-ComfyUI` の実装に合わせる
* 新規に独自メディア記法は増やさない

### 13.2 通常画像

通常の Markdown 画像は通常の画像として扱う。

```md
![alt text](/assets/images/example.webp)
```

### 13.3 Gyazo 記法（Markdown 直後属性）

`Comfy-with-ComfyUI` 側では、画像トークンの直後に `{gyazo=...}` を置く記法を受け付けている。

例:

```md
![説明](https://gyazo.com/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx) {gyazo=image}
![説明](https://gyazo.com/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx) {gyazo=loop}
![説明](https://gyazo.com/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx) {gyazo=player}
```

意味:

* `image`: 画像として表示
* `loop`: ループ動画として表示
* `player`: 動画プレイヤーとして表示

### 13.4 Gyazo 記法（shortcode / mediaRow）

`Comfy-with-ComfyUI` 側では `mediaRow` shortcode 内でも Gyazo を扱っている。

利用例:

```njk
{% mediaRow img="https://gyazo.com/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx {gyazo=loop}", alt="説明", align="left", width=33 %}
本文や補足
{% endmediaRow %}
```

### 13.5 実装上の前提

* Gyazo URL は renderer 側で正規化する
* `loop` / `player` は `.mp4` を前提に解決する
* Gyazo 埋め込みの寸法は renderer / CSS 側で安定化する
* 通常画像と Gyazo では扱いを分ける

### 13.6 このプロジェクトでの採用ルール

* WordPress から移行した記事中の動画は、必要に応じて Gyazo に逃がしてよい
* 記事本文はローカル画像と Gyazo が混在しても成立すること
* カード用サムネイルはできるだけローカル静的アセットで持つ
* 長尺動画・重いメディアは build 出力に抱え込みすぎない

---

## 14. Cloudflare Pages 前提のアセット方針

### 14.1 基本

* HTML / CSS / JS / 小さな画像は `_site` に含める
* 大きな動画や Gyazo 向きのメディアは外部配置を許可する

### 14.2 ルール

* 画像URLは後から差し替えやすい構造にする
* 本文内の埋め込みはローカル・外部どちらでも壊れないこと
* 動画を大量に直接抱え込む前提にはしない

---

## 15. CSS / レイアウト実装ルール

### 15.1 CSS

* CSS 変数ベースで設計する
* テーマ差分は変数で吸収する
* コンポーネント固有値をハードコードしすぎない

### 15.2 レイアウト

* 一覧はカードグリッド
* 記事ページは単一カラムを基本とする
* レスポンシブ対応は design.md のトークンに従う

### 15.3 アニメーション

* 並び替えやフィルタ時の軽いアニメーションのみ許可
* 読む体験を邪魔する過剰演出は入れない
* `prefers-reduced-motion` に配慮する

---

## 16. 実装変更時の運用

### 16.1 変更の順序

仕様変更は以下の順序で行う。

1. `doc/` を更新
2. 実装を更新
3. 必要なら ADR を追加

### 16.2 ADR が必要なもの

以下は ADR 対象とする。

* URL 構造変更
* 言語構造変更
* コンテンツモデル変更
* ページ種別の追加
* メディア埋め込み記法の変更
* ビルド / デプロイ方式の大きな変更

---

## 17. 非対応 / 初期スコープ外

現時点では以下をスコープ外とする。

* 階層カテゴリ
* 複雑な全文検索
* SPA 化
* クライアント主導のルーティング
* フレームワーク導入
* 過剰な一覧比較UI
* 独自メディア記法の増殖

---

## 18. このファイルで特に重要な項目

このファイルの中で、実装の骨になるのは以下である。

* URL / 言語構造
* front matter
* 一覧仕様
* ページネーションと infinite scroll
* Gyazo / 画像 / 動画の扱い
* scripts / build 入口

ここが曖昧なまま実装を始めないこと。
