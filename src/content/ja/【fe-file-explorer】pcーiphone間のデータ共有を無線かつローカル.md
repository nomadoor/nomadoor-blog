---
title: "【FE File Explorer】PCーiPhone間のデータ共有を無線かつローカルで済ませたいならこれ一択"
date: 2020-10-13
updated: 2026-04-30
lang: ja
slug: "【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル"
tags:
  - "iphone"
  - "kaizen"
  - "クラウド"
  - "troubleshooting"
thumbnail: "/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/a11b4bb3ba448d1fa402ac3dc62cc91f-1.jpg"
---

PC とスマホの間でデータを受け渡す方法はいくつかあります。

USB を使った有線接続、Bluetooth、Google Drive などのクラウドを介した共有。選択肢はいろいろありますが、個人的には **無線かつクラウドを使わない** 方法を探していました。

iPhone 同士なら AirDrop がありますが、Windows 相手には使えません。そこで見つけたのが **FE File Explorer** です。

## FE File Explorer とは？

![FE File Explorer](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/FE-1-1024x403.jpg)

**[FE File Explorer](https://apps.apple.com/jp/app/fe-file-explorer-file-manager/id510282524)**

Android と iOS の両方に対応しているファイルマネージャーアプリです。  
同じネットワーク内にある PC や NAS のファイルにアクセスできます。有料の Pro 版では複数のデバイスやクラウドストレージも扱えますが、今回は無料版で進めます。

## PC 側の設定

まず、スマホから PC のフォルダを見られるように、Windows 側で共有フォルダを作ります。

![デフォルトではネットワークフォルダは存在しない](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/9833f13ef52172ac68c0374828cdf20b.jpg)

エクスプローラーの **ネットワークタブ** を開いてもフォルダが何も表示されない場合、iPhone 側からアクセスする先がありません。

そのため、先に Windows でネットワーク共有フォルダを作成します。

![アクセス許可をする → 特定のユーザー](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/8cfef1099ae4a342bbf914c4c424bd31.jpg)

- 共有したいフォルダを右クリック
- **アクセスを許可する** → **特定のユーザー** を選択

共有設定のウィンドウが出てくるので、共有したいユーザーを選んで **共有** をクリックします。ネットワーク内に他のユーザーがいない場合は自分だけが表示されるので、そのまま共有すれば OK です。

## iPhone 側の設定

下のリンクから **[FE File Explorer](https://apps.apple.com/jp/app/fe-file-explorer-file-manager/id510282524)** をインストールします。

![右上の + をタップし、Windows を選択](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/fecdb43a9f67a8475043551f51e92167.jpg)

- アプリを開き、右上の + をタップ
- Windows を選択

![自分のパソコンを選んでログインする](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/dc55da7c44072cdd61802153d4af8aed.jpg)

- 同じ LAN 内に PC があれば下部に表示されるので、自分の PC 名をタップ
- **登録ユーザー** をタップ
- PC にログインするときと同じ **ユーザー名** (Microsoft アカウント) と **パスワード** を入力
- ログインをタップ

![無事共有されたフォルダが表示された](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/c434e826565d5ffa3a4efbcd53d6476b.jpg)

ホーム画面に戻ると、接続した PC が表示されています。それをタップして、先ほど共有したフォルダが表示されていれば成功です。

## PC から iPhone にデータを送る

先ほど共有したフォルダにデータや画像をコピーします。  
そのあと FE File Explorer を再読み込みすれば、共有フォルダ内のデータが iPhone 側にも表示されます。

## iPhone から PC にデータを送る

![写真一覧が表示される](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/7076dca87ea044d698a83737fd4a2650.jpg)

ホーム画面の **フォトライブラリ** をタップすると、写真の一覧が表示されます。

![共有したい写真を選択してコピーアイコンをタップ](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/92e2fa19ae620f6644e2fd5226af256d.jpg)

- 右上の選択を押し、共有したい写真を選択
- 左下の **コピーアイコン** をタップ

![フォルダを選択して保存](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/d2ea4a006768c215b377f0e09c1afe98.jpg)

- **接続されているパソコン** → **共有しているフォルダ** の順に選択
- 右下の **保存** をタップして完了

## フォトライブラリに画像が表示されない方へ

![](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/fc15322dcc4b4d4853a73b67764a6198.jpg)

最初にフォトライブラリを使うとき、他のアプリと同じように **"写真"** へのアクセス許可を求められます。

ここで権限がうまく付与されていないと、フォトライブラリに写真が表示されないことがあります。

![設定で FE File Explorer を選択](/assets/images/【fe-file-explorer】pcーiphone間のデータ共有を無線かつローカル/029c0df654365705694155ea3dedf696.jpg)

iPhone の **設定** で **FE File Explorer** を選択します。

**写真** をタップした先で **すべての写真** をタップすると、フォトライブラリですべての写真が表示されるようになります。

## まとめ

GoogleDriveのようなクラウドを使えば済む話ですが、クラウドサービスの中には、勝手に中身を確認して消す、というようなことをしているようなものもあります。

同じ ネットワーク内でしか使えませんが、完全にローカルで完結する無線の画像転送手段として、活用できる場面は結構あるものです。
