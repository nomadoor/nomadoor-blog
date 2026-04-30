---
title: "Logicool Gaming SoftwareでF13~F24キーを登録する方法"
date: 2021-07-02
updated: 2026-04-30
lang: ja
slug: "logicool-gaming-softwareでf13f24キーを登録する方法"
tags:
  - "ahk"
  - "lgs"
  - "kaizen"
thumbnail: "/assets/images/logicool-gaming-softwareでf13f24キーを登録する方法/a11b4bb3ba448d1fa402ac3dc62cc91f.png"
---

マウスに `F13` キーを登録する方法です。

[G HUB・Logicool Gaming Softwareから脱却しませんか？](/ja/g-hub・logicool-gaming-softwareから脱却しませんか？/) の前準備として、 **AutoHotKey** （以下 AHK）で扱いやすい `F13~F24` をマウスに割り当てます。

ただ、Logicool Gaming Software（以下 LGS）では、AHKでリマップしたキーをそのまま登録できません。

この記事では、その原因と回避方法をまとめます。

## リマップしただけではうまくいかない

LGSでのキー設定は、通常こうです。

- 設定したいボタンをクリック
- **編集** をクリック
- **キーストローク** を選択
- 空欄をクリック
- 設定したいキーボードのキーを押す

ですが、 `F13~F24` キーがついているキーボードはほとんどありません。

そこで、AHKを利用して **適当なキーをF13にリマップ** する方法を試します。

試しに、 `F1` キーを `F13` キーにリマップしてみます。

```ahk
F1::F13
```

この状態でLGSのキーストローク設定を開き、 `F1` キーを押せば `F13` キーが設定されそうです。

しかし、実際に設定されるのは **F1** キーです。

## AHKをすっ飛ばしてしまうLGS

![AHKの入力変換の流れ](/assets/images/logicool-gaming-softwareでf13f24キーを登録する方法/f31d6c0185f5ab8ac2977c389238e544-1024x351.jpg)

AHKの入力変換は、ざっくり言うと以下の流れです。

- キーボードから入力
- AHK が受け取って変換
- 変換後のキーをソフトに流す

ところが、LGSはAHKで変換される前の入力を拾ってしまいます。

そのため、単純にリマップしただけでは `F13` キーを登録できません。

## 【対策】遅延をいれて変換後のキー入力だけを読み取らせる

アイデア元様: [Logitech Gaming Software F13-F24 enabler (Unused keys to trigger AHK actions)](https://www.autohotkey.com/boards/viewtopic.php?f=19&t=40286&sid=5a8ca33cedc2f1a3984798dab5ccc250)

まず、遅延を入れたAHKファイルを作ります。

```ahk
F1::
    Sleep, 2000
    Send, {F13}
Return
```

`F1` を押してから2秒後に `F13` を入力する内容です。

![F1をF13として登録する](/assets/images/logicool-gaming-softwareでf13f24キーを登録する方法/F1toF13.jpg)

通常はキーストロークの空欄を **クリックしてからキーを入力** しますが、今回は順番を逆にします。

- `F1` キーを押す
- すぐにキーストロークの空欄をクリック
- 2秒待つ
- AHKから `F13` が入力される
- LGSが `F13` を読み取る

空欄をクリックした後は、キーボードを触っていません。

そのため、2秒後にAHKから送られてくる **F13** が最初のキー入力として読み取られます。

## 【おまけ】g600使いの方向け 設定自動化

たくさん設定したいボタンがある場合は、上のAHKファイルの `{F13}` の部分を `F14`、`F15` と変えていけば対応できます。

ただ、G600はサイドボタンだけでも12個あります。

手作業だと面倒なので、自動化ファイルも置いておきます。

[G600向けの設定自動化ファイル](https://scrapbox.io/road2noma/LogicoolGamingSoftware(%E4%BB%A5%E4%B8%8BLGS)%22%E3%80%80%E3%81%8B%E3%81%A4%E3%80%80%22G600%22%E3%80%80%E3%81%8B%E3%81%A4%E3%80%80%22%E3%82%AA%E3%83%B3%E3%83%9C%E3%83%BC%E3%83%89%E3%83%A1%E3%83%A2%E3%83%AA%22%E3%81%A7%E3%81%AE%E3%81%BF%E4%BD%BF%E3%81%88%E3%82%8B%E8%A8%AD%E5%AE%9A%E8%87%AA%E5%8B%95%E5%8C%96%E3%83%95%E3%82%A1%E3%82%A4%E3%83%AB)

## まとめ

LGSで `F13~F24` を登録できれば、あとはAHK側で自由に操作を割り当てられます。

少し特殊な手順ですが、一度登録してしまえばかなり扱いやすくなります。
