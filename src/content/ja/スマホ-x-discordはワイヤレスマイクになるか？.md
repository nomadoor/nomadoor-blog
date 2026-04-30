---
title: "スマホ × Discordはワイヤレスマイクになるか？"
date: 2021-11-30
updated: 2026-04-30
lang: ja
slug: "スマホ-x-discordはワイヤレスマイクになるか？"
tags:
  - "discord"
  - "vb-cable"
  - "gadget"
  - "スマホ"
  - "マイク"
thumbnail: "/assets/images/スマホ-x-discordはワイヤレスマイクになるか？/a11b4bb3ba448d1fa402ac3dc62cc91f.png"
---

ワイヤレスマイクは選択肢があまり多くありません。テレビ局が使っている ULXD1-JB のようなプロ用のものは 10万円クラスですし、アマチュア向けの RODE Wireless GO でも 2万5000円ほどします。

最近のワイヤレスイヤホンにもマイクは付いていますが、Bluetooth 接続のマイクはどうしても **音質がかなり劣化** します。それに、マイクがイヤホンと同じ位置にあるので、相手にマイクを向ける、料理音を録る、といった使い方には向きません。

なんとか低コストでワイヤレスマイクのようなことができないか。そう思っていたときに見つけたのが、 **Discord** を使う方法でした。

> この記事は、にじさんじ所属 Vtuber の **[メリッサ・キンレンカ](https://www.youtube.com/channel/UCwcyyxn6h9ex4sMXGtpQE_g)** さんがやっていたことを参考に検証したものです。引退されてしまいましたが、素敵な配信をありがとうございました！

## 仕組み

![](/assets/images/スマホ-x-discordはワイヤレスマイクになるか？/9ad1d91486a1bac42370597f78e7fa36-1024x358.jpg)

仕組みはシンプルです。

- スマホのマイクに音を入れる
- Discord の通話で PC に送る
- PC 側の Discord 音声を OBS などに流す

スマホを Discord 用のワイヤレスマイクとして使う、という考え方です。

## 準備

### Discordのアカウント作成

スマホと PC に Discord をインストールします。

スマホと PC で通話する必要があるので、 **Discord のアカウントは 2つ必要** です。

### VB-CABLEのインストール

![](/assets/images/スマホ-x-discordはワイヤレスマイクになるか？/VB-CABLE-1024x358.jpg)

Discord から OBS などへ音を流すには、PC 内部で音声を受け渡すための仮想ケーブルが必要です。今回は **VB-CABLE** を使います。

- **[VB-CABLE](https://vb-audio.com/Cable/)** をダウンロード
- セットアップ exe を右クリック
- **管理者権限で実行**
- インストールボタンを押す

### Discordの設定

![出力デバイスをVB-Audio Virtual Cableに](/assets/images/スマホ-x-discordはワイヤレスマイクになるか？/5f36f31acfca6dc302c39f3e8bb9e798.jpg)

PC 側の Discord の出力を VB-CABLE に設定します。

- Discord 左下の歯車アイコンを開く
- **音声・ビデオ** を選ぶ
- 出力デバイスを **CABLE Input (VB-Audio Virtual Cable)** に変更

### OBSの設定

![マイク音声にCABLE Output(VB-Audio Virtual Cable)を追加](/assets/images/スマホ-x-discordはワイヤレスマイクになるか？/4051d0bd99741e51865cd9b436f2733c.jpg)

OBS 側では、VB-CABLE の出力をマイク音声として追加します。

- **ファイル** → **設定** を開く
- **音声** を選ぶ
- グローバル音声デバイスに **CABLE Output (VB-Audio Virtual Cable)** を追加
- **OK** を押す

### 使ってみる

![声に合わせて音声ミキサーが動いていれば成功](/assets/images/スマホ-x-discordはワイヤレスマイクになるか？/DJ7E4DtRGl.gif)

PC からスマホの Discord アカウントに通話をかけて、スマホのマイクに話しかけます。

OBS の音声ミキサーが動いていれば成功です。

## 音質テスト

スマホに **[RODE VideoMicro](https://www.amazon.co.jp/%E3%80%90%E5%9B%BD%E5%86%85%E6%AD%A3%E8%A6%8F%E5%93%81%E3%80%91RODE-%E3%83%AD%E3%83%BC%E3%83%89-VideoMicro-%E8%B6%85%E5%B0%8F%E5%9E%8B%E3%82%B3%E3%83%B3%E3%83%87%E3%83%B3%E3%82%B5%E3%83%BC%E3%83%9E%E3%82%A4%E3%82%AF-VIDEOMICRO/dp/B015R0IQGW)** を取り付け、PC の Discord から流れてきた音を OBS で録音しました。

音源: **[A History of the Earthquake and Fire in San Francisco](https://librivox.org/author/11136?primary_key=11136&search_category=author&search_page=1&search_form=get_results)**

> RODE のマイクを Bluetooth で飛ばす方法が見つからなかったので、Bluetooth 音源はありません。

Discord を通すと高音、特にサ行が強調されるので、PC に直接挿した場合と比べると少し尖った印象になります。ノイズキャンセルを使うと音は少しこもりますが、Discord のノイズキャンセルの強さを考えれば十分きれいです。

ASMR のような用途でなければ、十分使えると思います。高音が気になる場合は、イコライザーで少し抑えてもよさそうです。

## 遅延テスト

無線である以上、 **遅延** はあります。問題は、どの用途まで耐えられるかです。

下の動画の音声をスマホのマイクで拾い、PC に接続したイヤホンで聞きながら目視で測定しました。厳密な測定ではなく、回線状態によっても変わるので、あくまで目安です。

<figure class="article-embed article-embed--youtube"><div class="article-embed__frame"><iframe src="https://www.youtube-nocookie.com/embed/8_ajuDiaXDU" title="YouTube video player" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div></figure>

| 有線 | **0** ms |
| --- | --- |
| Bluetooth(aptXLL) | **30~40** ms |
| Discord | **500~520** ms |
| Discord(ノイキャンあり) | **520~540** ms |

*遅延テスト*

大方の予想通り、かなり遅延があります。

**[日本音響学会](https://acoustics.jp/qanda/answer/122.html)** によると、アナウンサーが原稿を読むときの映像と声の遅延は **185ms** までに抑えているとのこと。これを踏まえると、顔出し配信などで使うと視聴者にはかなり違和感が出そうです。

ラジオ配信など、映像と音がリンクしない用途で使うのがよさそうです。

## まとめ「適材適所」

最近、見た目はおもちゃのようですが意外と使えるワイヤレスマイクも見つけました。素直にそういうものを使うのも一つの手です。

**[謎の激安中華ワイヤレスマイクが意外に使える](/ja/謎の激安中華ワイヤレスマイクが意外に使える/)**

とはいえ、お金をかけずにスマホだけでワイヤレスマイクのように使えるのは面白いところです。遅延を許容できる用途なら、試してみる価値はあります。
