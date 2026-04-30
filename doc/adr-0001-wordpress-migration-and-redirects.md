# ADR 0001: WordPress記事移行とリダイレクト方針

## Status

Accepted

Claudeレビューは実行環境の都合で省略した。移行前にCodex側でXML棚卸し、1記事テスト移行、ビルド確認を行い、問題がなければ全記事移行へ進む。

## Context

このサイトは、WordPressの記事を静的サイトへ移行する。

既存サイトの読者・検索エンジン・外部リンクを壊さないため、記事本文の変換だけでなく、旧URLから新URLへのリダイレクトを移行作業の必須成果物に含める。

現行の静的サイトでは、日本語記事のURLは次の形で生成される。

```text
/ja/{slug}/
```

Eleventy側の設定は `src/content/ja/ja.json` の `permalink` で管理している。

```text
{{ lang }}/{{ slug }}/index.html
```

現在の `_redirects` にはルートから日本語トップへの転送だけがある。

```text
/ /ja/ 302
```

## Decision

WordPress移行後の記事URLは、原則として次の形に統一する。

```text
/ja/{wordpress_post_name}/
```

`wordpress_post_name` は WordPress XML の `wp:post_name` を使用する。

ただし、実ファイル名は作業性のために短いASCII名へ寄せてもよい。公開URLは front matter の `slug` で決まるため、ファイル名をURLの識別子として扱わない。

```yaml
---
title: "記事タイトル"
date: 2020-11-13
lang: ja
slug: "wordpress-post-name"
---
```

旧URLから新URLへのリダイレクトは `src/_redirects` に集約する。

```text
/old-wordpress-path/ /ja/wordpress-post-name/ 301
```

Netlify互換の `_redirects` を一次成果物とし、別のホスティングへ移る場合も同じ対応表から生成する。

## Migration Inputs

入力として扱うもの:

- `wordpress/WordPress.2026-04-22.xml`
- 既存の `scripts/wp_xml_to_markdown.py`
- 変換結果の目視レビュー
- 必要に応じて旧サイトのURL一覧

Git管理から外すもの:

- WordPress XML本体
- WordPress由来の未整理アップロード一式
- 変換途中の一時ファイル

Git管理するもの:

- 移行スクリプト
- 変換後のMarkdown記事
- 最終的に使う画像
- リダイレクト定義
- 移行判断を説明するドキュメント

## URL Mapping Rules

### Canonical URL

新URLは常に次の形にする。

```text
/ja/{slug}/
```

`slug` は `wp:post_name` を基本とする。

次の変換は行わない。

- タイトルからのslug再生成
- 日本語タイトルへの置換
- 意味ベースの翻訳
- 既存slugの不用意な短縮

### Old WordPress URL

WordPress側の旧URLは、XMLから取得できる `link` を最優先する。

`link` が欠ける、またはドメイン差し替えが必要な場合は、`wp:post_name` から次の候補を作る。

```text
/{wp:post_name}/
```

過去に日付付きURLを使っていた可能性がある場合は、公開日から候補を追加する。

```text
/YYYY/MM/DD/{wp:post_name}/
/YYYY/MM/{wp:post_name}/
```

どの旧URLが実在したか不明な場合、機械的に大量の推測リダイレクトを追加しない。旧サイトURL一覧またはXMLの `link` で確認できるものを優先する。

### Redirect Status

記事URL移行は恒久移転として扱い、原則 `301` を使う。

ルートの `/ -> /ja/` はサイト構成上の入口転送なので、現状どおり `302` のままでよい。

## Content Conversion Rules

既存の `doc/content-pipeline.md` を基本方針とする。

最初から完全自動化しない。次の順番で進める。

1. XMLから記事一覧とURL対応表を抽出する。
2. 代表記事を数本選んでMarkdown化する。
3. HTML、画像、外部リンク、Gyazo記法、見出し構造を目視確認する。
4. 問題が出た変換だけスクリプトへ反映する。
5. 全記事変換を実行する。
6. ビルド結果とリダイレクト表を検証する。

今回のXMLでは、公開記事48本を検出した。`__trashed` の1本は公開URLとして扱わず、47本をMarkdown管理対象にする。

既存の `obs-bluetooth.md` とテスト移行済みの `tile.md` は、同じ slug の記事として尊重し、一括移行では上書きしない。

## Image Policy

本文で使う最終画像だけを `src/assets/images/{slug}/` に置く。

Gitに入れないもの:

- WordPress XML内の元アップロード全量
- 変換サンプル用の重複画像
- 動画
- 巨大GIF
- 未加工の作業ファイル

静止画像はローカル管理でよい。動画や重いメディアは Gyazo など外部参照を検討する。

## Redirect Verification

移行実装時は、次を検証する。

- `_site/_redirects` に `src/_redirects` がコピーされること
- 各記事の新URLが `/ja/{slug}/` で生成されること
- `src/_redirects` に旧URLから新URLへの対応があること
- 重複する旧URL定義がないこと
- 新URL側の記事が実際に存在すること
- 旧URLが新URL自身を指す自己リダイレクトになっていないこと

必要なら `scripts/` に検証スクリプトを追加する。

現在は次のスクリプトで実行する。

```text
python3 scripts/wp_migrate_all.py wordpress/WordPress.2026-04-22.xml
npm run validate:redirects
npm run build
```

## Proposed Artifacts

移行作業では、次の成果物を作る。

```text
src/content/ja/*.md
src/assets/images/{slug}/...
src/_redirects
doc/adr-0001-wordpress-migration-and-redirects.md
```

必要に応じて追加するもの:

```text
scripts/wp_migrate_all.py
scripts/validate_redirects.py
wordpress/reports/
```

ただし `wordpress/reports/` に個人情報や元HTML本文を含める場合は Git に入れない。

## Review Checklist

実装前後に次を確認する。

- 旧URLから新URLへの対応方針に抜けがないか
- `wp:post_name` を canonical slug とする判断に問題がないか
- `_redirects` の `301` / `302` の使い分けが妥当か
- XML由来の個人情報や下書き情報を Git に入れない方針になっているか
- 画像管理方針が GitHub の通常運用として現実的か
- 変換スクリプトを拡張する前に、記事一覧・URL一覧を棚卸しする順番が妥当か
- 移行後の検証項目が、リンク切れと自己リダイレクトを検出できるか

## Open Questions

- WordPress旧サイトのURL構造は `/{slug}/` だけだったか。
- 日付付きURLやカテゴリ付きURLが過去に存在したか。
- 旧ドメインからのドメイン単位リダイレクトが別レイヤーで必要か。
- 画像ファイル名はWordPress由来のまま残すか、記事ごとに整理するか。
- 全記事を一度に移行するか、まず公開候補だけを移行するか。

## Consequences

この方針では、URLの安定性を優先するため slug は積極的に美化しない。

リダイレクト表は手間が増えるが、移行後のリンク切れを抑えやすい。

WordPress XML本体を Git に入れないため、再現性はスクリプトと最終成果物で担保する。元データが必要な検証はローカルの `wordpress/` 配下で行う。
