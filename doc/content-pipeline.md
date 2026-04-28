# content-pipeline.md

## 0. 目的

WordPressのデータを、このサイトのMarkdown構造へ変換する。

このドキュメントは、
「どの情報をどう変換して、どの形式に正規化するか」
を定義する。

---

## 1. 全体フロー

```
WordPress Export (XML / HTML)
    ↓
Parse / Extract
    ↓
Normalize
    ↓
Markdown + front matter
    ↓
src/content/{lang}/
```

---

## 2. 入力データ

想定入力:

* WordPress Export XML
* または HTML（コピー / スクレイプ）

含まれる情報:

* title
* slug
* date
* content (HTML)
* tags / categories
* images / embeds

---

## 3. 出力形式

### 3.1 ファイル構造

```
src/content/ja/{slug}.md
```

---

### 3.2 front matter

```yaml
---
title: "記事タイトル"
date: 2024-05-01
lang: ja
slug: example-post
tags:
  - comfyui
  - ai
thumbnail: /assets/images/example-post/cover.webp
---
```

---

### 3.3 本文

* Markdown形式
* HTMLは可能な限りMarkdownへ変換
* 特殊な埋め込みは例外として残す

---

## 4. slug のルール（重要）

### 基本

* WordPressのslugをそのまま使う

### 例

```
wordpress:
  /my-post/

→

/ja/my-post/
```

### 禁止

* slugの翻訳
* slugの自動変更
* 日本語slugへの変換

👉 slugはIDとして扱う

---

## 5. 日付

* WordPressの公開日を使用
* 更新日は使わない（初期）

```yaml
date: 2024-05-01
```

---

## 6. タグ

### 方針

* WordPressのタグをそのまま使用
* カテゴリはタグに統合してよい

### 例

```yaml
tags:
  - comfyui
  - workflow
```

---

## 7. 画像処理

### 7.1 方針

```
静止画像 → ローカル
動画 / 重いメディア → Gyazo
```

---

### 7.2 ローカル画像

#### WordPress

```html
<img src="https://example.com/wp-content/uploads/xxx.png">
```

#### 変換

```md
![alt text](/assets/images/{slug}/xxx.webp)
```

---

### 7.3 画像配置

```
src/assets/images/{slug}/xxx.webp
```

---

### 7.4 変換ルール

* PNG / JPG → 可能なら WebP
* ファイル名は整理する
* altはあれば保持、なければ空でよい

---

## 8. 動画 / GIF → Gyazo

### 方針

* WordPressの動画・GIFはGyazoへ移行可能
* 記法は Comfy-with-ComfyUI に合わせる

---

### 8.1 変換例

#### WordPress

```html
<video src="...">
```

#### 変換

```md
![video](https://gyazo.com/xxxx) {gyazo=player}
```

または

```md
![gif](https://gyazo.com/xxxx) {gyazo=loop}
```

---

### 8.2 モード

```
image  → 静止画像
loop   → ループ動画
player → 再生UIあり
```

---

## 9. HTML → Markdown変換

### 方針

* 基本はMarkdownへ変換
* 崩れるものはHTMLのまま残す

---

### 9.1 対応

| HTML   | Markdown |
| ------ | -------- |
| h1-h3  | # ## ### |
| p      | 空行       |
| strong | **       |
| em     | *        |
| ul/ol  | - / 1.   |
| img    | ![]()    |

---

### 9.2 そのまま残すもの

* iframe
* 複雑なレイアウト
* Gyazo前提の埋め込み

---

## 10. サムネイル

### 方針

* 記事ごとに1枚
* 未設定でもOK

---

### 10.1 取得

* 最初の画像を使う
* または手動設定

---

## 11. 多言語対応

### 初期状態

```
ja のみ
```

---

### 将来

```
/ja/post/
/en/post/
```

---

### ルール

* slugは共通
* langだけ変える

---

## 12. 出力例

```md
---
title: "ComfyUI の使い方"
date: 2024-03-10
lang: ja
slug: comfyui-guide
tags:
  - comfyui
  - tutorial
thumbnail: /assets/images/comfyui-guide/cover.webp
---

ComfyUIの基本的な使い方について説明する。

![example](/assets/images/comfyui-guide/example.webp)

![video](https://gyazo.com/xxxx) {gyazo=loop}
```

---

## 13. 実装の進め方

1. WordPressデータを1記事分取り出す
2. 手動でMarkdown化してみる
3. 問題点を洗い出す
4. 変換ルールを修正する
5. Codexにまとめて変換させる

---

## 14. 重要な注意点

* 最初から完全自動を狙わない
* 1記事で検証してから拡張する
* slugとURLは絶対に壊さない
* 画像パスは後で変更可能にする
