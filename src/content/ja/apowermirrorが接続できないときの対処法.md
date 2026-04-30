---
title: "ApowerMirrorが接続できないときの対処法"
date: 2020-06-24
updated: 2026-04-30
lang: ja
slug: "apowermirrorが接続できないときの対処法"
tags:
  - "airplay"
  - "apowermirror"
  - "troubleshooting"
thumbnail: "/assets/images/apowermirrorが接続できないときの対処法/a11b4bb3ba448d1fa402ac3dc62cc91f-1.jpg"
---

## 症状

!["Apowersoft[PC名\]"に接続できません。](/assets/images/apowermirrorが接続できないときの対処法/airplay.jpg)

iPad や iPhone から画面ミラーリングで Apowersoft[PC 名] を選択しても、 **"AirPlay ～に接続できません。"** と表示されます。

## 原因と対処法

セキュリティソフトのファイアウォールが、ApowerMirror の通信をブロックしている可能性があります。

今回は **ESET** で ApowerMirror をファイアウォールの監視から除外します。

他のセキュリティソフトでも、考え方は同じです。

- ApowerMirror の通信を許可する
- ApowerMirror の実行ファイルを除外対象にする
- 「ファイアウォール 除外」などで各ソフトの設定方法を確認する

### 1. 詳細設定画面の表示

![設定 → 詳細設定](/assets/images/apowermirrorが接続できないときの対処法/eset-settei.jpg)

1. タスクバーの ESET アイコンをクリック
2. 設定画面を開く
3. **設定 → 詳細設定** をクリック

### 2. フィルタリングモードの設定

![フィルタリングモードをルール付き自動モードに変更](/assets/images/apowermirrorが接続できないときの対処法/1a68a681391883c5e508930ba0da16d0.jpg)

1. 左の欄から **ネットワーク保護 → ファイアウォール** を選択
2. **基本 → フィルタリングモード** を開く
3. **「ルール付き自動モード」** に変更

### 3. ルールの設定

ルール付き自動モードでは、外向きの通信は許可されますが、内向きの通信は基本的にブロックされます。

iPad から PC へ送られる映像もブロックされるため、ApowerMirror を許可するルールを追加します。

![詳細 → ルール → 追加](/assets/images/apowermirrorが接続できないときの対処法/d08a269fc44f802d5d0b2d0911f806f6-1.jpg)

1. **ファイアウォール** から **詳細** を選択
2. ルール右の **編集** をクリック
3. **追加** を選択
4. 次の内容を入力

![一般タブとローカルタブの内容をこのように変更してください](/assets/images/apowermirrorが接続できないときの対処法/c62a5225d679773b53869cd019bef4b4.jpg)

**一般タブ**

- 名前: Apowersoft
- 有効: ON
- 方向: 内向き
- アクション: 許可
- プロトコル: TCP および UDP
- プロファイル: 任意のプロファイル

**ローカルタブ**

- ポート: なし
- IP: なし
- ゾーン: なし
- アプリケーション: `C:\Program Files (x86)\Apowersoft\ApowerMirror\ApowerMirror.exe`

アプリケーションのパスは、ApowerMirror をインストールした場所によって変わります。自分の PC で `ApowerMirror.exe` がある場所を指定してください。

入力が終わったら、ルールの編集、ファイアウォールルール、詳細設定画面をすべて **OK** で閉じます。

## まとめ

ApowerMirror に限らず、セキュリティソフトのファイアウォールが原因で通信系のソフトがうまく動かないことはあります。

接続先は見えているのに接続できない、同じネットワーク内なのに画面が映らない、という場合はファイアウォールの除外設定を確認してみてください。
